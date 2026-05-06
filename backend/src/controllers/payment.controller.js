const { asyncHandler } = require('../middlewares/errorHandler.middleware');
const { supabaseAdmin } = require('../config/supabase');
const { snap, coreApi } = require('../config/midtrans');
const storageService = require('../services/storage.service');
const notificationService = require('../services/notification.service');
const crypto = require('crypto');

const uploadManualPayment = asyncHandler(async (req, res) => {
  const { order_id, amount } = req.body;
  const userId = req.user.id;
  if (!req.file) return res.status(400).json({ success: false, message: 'Payment proof file required' });

  const { data: order } = await supabaseAdmin.from('orders').select('id,status,order_number,user_id').eq('id', order_id).eq('user_id', userId).single();
  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
  if (order.status !== 'pending') return res.status(400).json({ success: false, message: 'Order not in pending status' });

  const proofUrl = await storageService.uploadPaymentProof(req.file, userId, order_id);
  const { data: payment, error } = await supabaseAdmin.from('payments').insert({ order_id, amount: parseFloat(amount), method: 'manual_transfer', proof_url: proofUrl, status: 'pending' }).select().single();
  if (error) throw error;

  await supabaseAdmin.from('order_logs').insert({ order_id, actor_id: userId, actor_role: 'customer', action: 'PAYMENT_UPLOADED', notes: 'Manual payment proof uploaded' });

  const { data: admins } = await supabaseAdmin.from('profiles').select('id').eq('role', 'admin');
  for (const admin of admins || []) {
    await notificationService.create(admin.id, { title: 'Bukti Pembayaran Baru', message: `Pesanan ${order.order_number} menunggu verifikasi`, type: 'info', data: { order_id, payment_id: payment.id } });
  }
  res.status(201).json({ success: true, message: 'Payment proof uploaded', data: payment });
});

const getMidtransToken = asyncHandler(async (req, res) => {
  const { order_id } = req.body;
  const { data: payment } = await supabaseAdmin.from('payments').select('midtrans_snap_token,midtrans_order_id').eq('order_id', order_id).eq('method', 'midtrans').single();
  if (!payment?.midtrans_snap_token) return res.status(404).json({ success: false, message: 'Midtrans token not found' });
  res.json({ success: true, data: { snap_token: payment.midtrans_snap_token, midtrans_order_id: payment.midtrans_order_id } });
});

const midtransNotification = asyncHandler(async (req, res) => {
  const notification = req.body;
  const sigHash = crypto.createHash('sha512').update(notification.order_id + notification.status_code + notification.gross_amount + process.env.MIDTRANS_SERVER_KEY).digest('hex');
  if (sigHash !== notification.signature_key) return res.status(401).json({ success: false, message: 'Invalid signature' });

  const { transaction_status, fraud_status } = notification;
  const { data: payment } = await supabaseAdmin.from('payments').select('*,orders(id,user_id,order_number,status)').eq('midtrans_order_id', notification.order_id).single();
  if (!payment) return res.status(404).json({ success: false, message: 'Payment not found' });

  let newPaymentStatus = payment.status;
  let newOrderStatus = payment.orders.status;

  if ((transaction_status === 'capture' && fraud_status === 'accept') || transaction_status === 'settlement') {
    newPaymentStatus = 'verified'; newOrderStatus = 'processing';
  } else if (['cancel', 'deny', 'expire'].includes(transaction_status)) {
    newPaymentStatus = 'expired';
  }

  await supabaseAdmin.from('payments').update({ status: newPaymentStatus, midtrans_transaction_id: notification.transaction_id, midtrans_payment_type: notification.payment_type, verified_at: newPaymentStatus === 'verified' ? new Date().toISOString() : null }).eq('id', payment.id);

  if (newOrderStatus !== payment.orders.status) {
    await supabaseAdmin.from('orders').update({ status: newOrderStatus }).eq('id', payment.orders.id);
    await supabaseAdmin.from('order_logs').insert({ order_id: payment.orders.id, actor_role: 'system', action: 'MIDTRANS_NOTIFICATION', old_status: payment.orders.status, new_status: newOrderStatus, notes: `Midtrans: ${transaction_status}` });
    if (newPaymentStatus === 'verified') {
      await notificationService.create(payment.orders.user_id, { title: 'Pembayaran Dikonfirmasi! ✅', message: `Pembayaran pesanan ${payment.orders.order_number} berhasil`, type: 'success', data: { order_id: payment.orders.id } });
    }
  }
  res.json({ success: true });
});

const verifyPayment = asyncHandler(async (req, res) => {
  const { action, notes } = req.body;
  const { data: payment } = await supabaseAdmin.from('payments').select('*,orders(id,user_id,order_number,status)').eq('id', req.params.id).single();
  if (!payment) return res.status(404).json({ success: false, message: 'Payment not found' });

  const newPayStatus = action === 'verify' ? 'verified' : 'rejected';
  const newOrdStatus = action === 'verify' ? 'processing' : payment.orders.status;

  await supabaseAdmin.from('payments').update({ status: newPayStatus, notes, verified_at: action === 'verify' ? new Date().toISOString() : null, verified_by: req.user.id }).eq('id', payment.id);
  if (action === 'verify') await supabaseAdmin.from('orders').update({ status: newOrdStatus }).eq('id', payment.orders.id);

  await supabaseAdmin.from('order_logs').insert({ order_id: payment.orders.id, actor_id: req.user.id, actor_role: 'admin', action: action === 'verify' ? 'PAYMENT_VERIFIED' : 'PAYMENT_REJECTED', old_status: payment.orders.status, new_status: newOrdStatus, notes });
  await notificationService.create(payment.orders.user_id, { title: action === 'verify' ? 'Pembayaran Dikonfirmasi! ✅' : 'Pembayaran Ditolak ❌', message: action === 'verify' ? `Pembayaran pesanan ${payment.orders.order_number} diverifikasi` : `Pembayaran ditolak. Alasan: ${notes || '-'}`, type: action === 'verify' ? 'success' : 'error', data: { order_id: payment.orders.id } });
  res.json({ success: true, message: `Payment ${action === 'verify' ? 'verified' : 'rejected'}` });
});

const getAllPayments = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;
  let query = supabaseAdmin.from('payments').select('*,orders(order_number,user_id,total_amount,profiles!user_id(full_name))', { count: 'exact' });
  if (status) query = query.eq('status', status);
  const { data, error, count } = await query.order('created_at', { ascending: false }).range(offset, offset + parseInt(limit) - 1);
  if (error) throw error;
  res.json({ success: true, data, pagination: { page: parseInt(page), limit: parseInt(limit), total: count } });
});

const getOrderPayment = asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin.from('payments').select('*').eq('order_id', req.params.orderId);
  if (error) throw error;
  res.json({ success: true, data });
});

/**
 * GET /payments/:id/status (Sync with Midtrans)
 */
const checkPaymentStatus = asyncHandler(async (req, res) => {
  const { data: payment } = await supabaseAdmin
    .from('payments')
    .select('*, orders(id, user_id, order_number, status)')
    .eq('id', req.params.id)
    .single();

  if (!payment) return res.status(404).json({ success: false, message: 'Payment not found' });
  if (payment.method !== 'midtrans') return res.status(400).json({ success: false, message: 'Only Midtrans payments can be synced' });

  try {
    const statusResponse = await coreApi.transaction.status(payment.midtrans_order_id);
    const { transaction_status, fraud_status } = statusResponse;

    let newPaymentStatus = payment.status;
    let newOrderStatus = payment.orders.status;

    if ((transaction_status === 'capture' && fraud_status === 'accept') || transaction_status === 'settlement') {
      newPaymentStatus = 'verified'; newOrderStatus = 'processing';
    } else if (['cancel', 'deny', 'expire'].includes(transaction_status)) {
      newPaymentStatus = 'expired';
    }

    if (newPaymentStatus !== payment.status) {
      await supabaseAdmin.from('payments').update({
        status: newPaymentStatus,
        midtrans_transaction_id: statusResponse.transaction_id,
        midtrans_payment_type: statusResponse.payment_type,
        verified_at: newPaymentStatus === 'verified' ? new Date().toISOString() : null
      }).eq('id', payment.id);

      if (newOrderStatus !== payment.orders.status) {
        await supabaseAdmin.from('orders').update({ status: newOrderStatus }).eq('id', payment.orders.id);
        await supabaseAdmin.from('order_logs').insert({
          order_id: payment.orders.id,
          actor_role: 'system',
          action: 'MIDTRANS_SYNC',
          old_status: payment.orders.status,
          new_status: newOrderStatus,
          notes: `Manual Sync: ${transaction_status}`
        });
        
        if (newPaymentStatus === 'verified') {
          await notificationService.create(payment.orders.user_id, {
            title: 'Pembayaran Dikonfirmasi! ✅',
            message: `Pembayaran pesanan ${payment.orders.order_number} berhasil (Synced)`,
            type: 'success',
            data: { order_id: payment.orders.id }
          });
        }
      }
    }

    res.json({ success: true, message: `Status updated to ${newPaymentStatus}`, data: { payment_status: newPaymentStatus, order_status: newOrderStatus } });
  } catch (err) {
    console.error('Midtrans sync error details:', err.message || err);
    const msg = err.message || 'Failed to sync with Midtrans';
    res.status(500).json({ success: false, message: msg });
  }
});

module.exports = { uploadManualPayment, getMidtransToken, midtransNotification, verifyPayment, getAllPayments, getOrderPayment, checkPaymentStatus };
