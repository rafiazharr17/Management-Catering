const { asyncHandler } = require('../middlewares/errorHandler.middleware');
const { supabaseAdmin } = require('../config/supabase');
const { snap } = require('../config/midtrans');
const notificationService = require('../services/notification.service');

// Statuses that allow customer cancellation
const CANCELLABLE_BY_CUSTOMER = ['pending', 'processing'];
// Statuses that allow admin cancellation
const CANCELLABLE_BY_ADMIN = ['pending', 'processing', 'cooking'];

/**
 * POST /orders - Create order from cart
 */
const createOrder = asyncHandler(async (req, res) => {
  const { address_id, delivery_date, delivery_time, notes, promo_code, payment_method } = req.body;
  const userId = req.user.id;

  // Get cart with items
  const { data: cart } = await supabaseAdmin
    .from('carts')
    .select('id, cart_items(*, menus(id, name, price, status))')
    .eq('user_id', userId)
    .single();

  if (!cart || !cart.cart_items?.length) {
    return res.status(400).json({ success: false, message: 'Cart is empty' });
  }

  // Validate all menu items are available
  const unavailable = cart.cart_items.filter((i) => i.menus.status !== 'available');
  if (unavailable.length) {
    return res.status(400).json({
      success: false,
      message: `Some items are unavailable: ${unavailable.map((i) => i.menus.name).join(', ')}`,
    });
  }

  // Validate address belongs to user
  const { data: address } = await supabaseAdmin
    .from('addresses')
    .select('*')
    .eq('id', address_id)
    .eq('user_id', userId)
    .single();

  if (!address) return res.status(404).json({ success: false, message: 'Address not found' });

  // Calculate subtotal
  const subtotal = cart.cart_items.reduce(
    (sum, item) => sum + parseFloat(item.menus.price) * item.quantity, 0
  );
  const deliveryFee = 1000; // Fixed delivery fee

  // Apply promo if provided
  let discountAmount = 0;
  let promoId = null;

  if (promo_code) {
    const { data: promo } = await supabaseAdmin
      .from('promos')
      .select('*')
      .eq('code', promo_code.toUpperCase())
      .eq('is_active', true)
      .single();

    if (promo && new Date() >= new Date(promo.valid_from) && new Date() <= new Date(promo.valid_until)) {
      if (!promo.max_uses || promo.used_count < promo.max_uses) {
        if (subtotal >= promo.min_order) {
          discountAmount = promo.discount_type === 'percentage'
            ? Math.min((subtotal * promo.discount_value) / 100, promo.max_discount || Infinity)
            : promo.discount_value;
          promoId = promo.id;
        }
      }
    }
  }

  const totalAmount = subtotal + deliveryFee - discountAmount;

  // Generate order number
  const { data: orderNumData } = await supabaseAdmin.rpc('generate_order_number');
  const orderNumber = orderNumData || `ORD-${Date.now()}`;

  // Create order
  const { data: order, error: orderError } = await supabaseAdmin
    .from('orders')
    .insert({
      order_number: orderNumber,
      user_id: userId,
      address_id,
      status: 'pending',
      subtotal,
      delivery_fee: deliveryFee,
      discount_amount: discountAmount,
      total_amount: totalAmount,
      promo_code: promo_code?.toUpperCase() || null,
      promo_id: promoId,
      delivery_date,
      delivery_time,
      notes,
    })
    .select()
    .single();

  if (orderError) throw orderError;

  // Insert order items
  const orderItems = cart.cart_items.map((item) => ({
    order_id: order.id,
    menu_id: item.menu_id,
    menu_name: item.menus.name,
    quantity: item.quantity,
    price: item.menus.price,
    notes: item.notes,
  }));

  await supabaseAdmin.from('order_items').insert(orderItems);

  // Log order creation
  await supabaseAdmin.from('order_logs').insert({
    order_id: order.id,
    actor_id: userId,
    actor_role: 'customer',
    action: 'ORDER_CREATED',
    new_status: 'pending',
    notes: 'Order created from cart',
  });

  // Update promo usage count
  if (promoId) {
    await supabaseAdmin.rpc('increment_promo_usage', { promo_id: promoId });
  }

  // Clear cart
  await supabaseAdmin.from('cart_items').delete().eq('cart_id', cart.id);

  // Handle Midtrans payment
  let snapToken = null;
  if (payment_method === 'midtrans') {
    try {
      const { data: profile } = await supabaseAdmin
        .from('profiles')
        .select('full_name, phone')
        .eq('id', userId)
        .single();

      const snapParam = {
        transaction_details: {
          order_id: `${order.order_number}-${Date.now()}`,
          gross_amount: Math.round(totalAmount),
        },
        customer_details: {
          first_name: profile?.full_name || req.user.email,
          email: req.user.email,
          phone: profile?.phone || '',
        },
        item_details: [
          ...orderItems.map((i) => ({
            id: i.menu_id,
            name: i.menu_name,
            price: Math.round(parseFloat(i.price)),
            quantity: i.quantity,
          })),
          { id: 'delivery', name: 'Delivery Fee', price: deliveryFee, quantity: 1 },
        ],
      };

      const snapResponse = await snap.createTransaction(snapParam);
      snapToken = snapResponse.token;

      // Save snap token to payment record
      await supabaseAdmin.from('payments').insert({
        order_id: order.id,
        amount: totalAmount,
        method: 'midtrans',
        midtrans_order_id: snapParam.transaction_details.order_id,
        midtrans_snap_token: snapToken,
        status: 'pending',
      });
    } catch (midtransError) {
      console.error('Midtrans error:', midtransError);
    }
  }

  // Send notification
  await notificationService.create(userId, {
    title: 'Pesanan Berhasil Dibuat! 🎉',
    message: `Pesanan ${order.order_number} telah dibuat. Silakan lakukan pembayaran.`,
    type: 'success',
    data: { order_id: order.id, order_number: order.order_number },
  });

  res.status(201).json({
    success: true,
    message: 'Order created successfully',
    data: { order, snap_token: snapToken },
  });
});

/**
 * GET /orders
 */
const getOrders = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 10, search } = req.query;
  const isAdmin = req.user.role === 'admin';
  const offset = (page - 1) * limit;

  let query = supabaseAdmin
    .from('orders')
    .select(
      '*, profiles!user_id(full_name, phone), addresses(*), order_items(*, menus(name, image_url)), payments(status, method)',
      { count: 'exact' }
    );

  if (!isAdmin) query = query.eq('user_id', req.user.id);
  if (status) query = query.eq('status', status);
  if (search && isAdmin) query = query.ilike('order_number', `%${search}%`);

  const { data, error, count } = await query
    .order('created_at', { ascending: false })
    .range(offset, offset + parseInt(limit) - 1);

  if (error) throw error;

  res.json({
    success: true,
    data,
    pagination: { page: parseInt(page), limit: parseInt(limit), total: count, totalPages: Math.ceil(count / limit) },
  });
});

/**
 * GET /orders/:id
 */
const getOrderById = asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === 'admin';

  let query = supabaseAdmin
    .from('orders')
    .select('*, profiles!user_id(full_name, phone, avatar_url), addresses(*), order_items(*, menus(*)), payments(*)')
    .eq('id', req.params.id);

  if (!isAdmin) query = query.eq('user_id', req.user.id);

  const { data, error } = await query.single();

  if (error || !data) return res.status(404).json({ success: false, message: 'Order not found' });

  res.json({ success: true, data });
});

/**
 * PATCH /orders/:id/status (Admin only)
 */
const updateStatus = asyncHandler(async (req, res) => {
  const { status, notes } = req.body;

  const { data: order } = await supabaseAdmin
    .from('orders')
    .select('id, status, user_id, order_number')
    .eq('id', req.params.id)
    .single();

  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

  const oldStatus = order.status;

  const { data, error } = await supabaseAdmin
    .from('orders')
    .update({ status })
    .eq('id', req.params.id)
    .select()
    .single();

  if (error) throw error;

  // Log the change
  await supabaseAdmin.from('order_logs').insert({
    order_id: order.id,
    actor_id: req.user.id,
    actor_role: 'admin',
    action: 'STATUS_UPDATED',
    old_status: oldStatus,
    new_status: status,
    notes,
  });

  // Notify customer
  const statusLabels = {
    processing: 'sedang diproses',
    cooking: 'sedang dimasak',
    delivering: 'dalam pengiriman',
    completed: 'telah selesai',
  };

  if (statusLabels[status]) {
    await notificationService.create(order.user_id, {
      title: 'Status Pesanan Diperbarui',
      message: `Pesanan ${order.order_number} ${statusLabels[status]}`,
      type: 'info',
      data: { order_id: order.id, order_number: order.order_number, status },
    });
  }

  res.json({ success: true, message: 'Order status updated', data });
});

/**
 * PATCH /orders/:id/cancel
 */
const cancelOrder = asyncHandler(async (req, res) => {
  const { cancel_reason } = req.body;
  const userId = req.user.id;
  const isAdmin = req.user.role === 'admin';

  // Fetch order
  const { data: order } = await supabaseAdmin
    .from('orders')
    .select('*, payments(id, status)')
    .eq('id', req.params.id)
    .single();

  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

  // Validate ownership (customer only - admin can cancel any)
  if (!isAdmin && order.user_id !== userId) {
    return res.status(403).json({ success: false, message: 'Unauthorized' });
  }

  // Validate status
  const allowedStatuses = isAdmin ? CANCELLABLE_BY_ADMIN : CANCELLABLE_BY_CUSTOMER;
  if (!allowedStatuses.includes(order.status)) {
    return res.status(400).json({
      success: false,
      message: `Cannot cancel order with status: ${order.status}. Allowed statuses: ${allowedStatuses.join(', ')}`,
    });
  }

  const oldStatus = order.status;
  const hasPayment = order.payments?.some((p) => p.status === 'verified' || p.status === 'pending');
  const newStatus = hasPayment
    ? 'refund_pending'
    : isAdmin ? 'cancelled_by_admin' : 'cancelled_by_customer';

  // Update order
  const { data: updatedOrder, error } = await supabaseAdmin
    .from('orders')
    .update({
      status: newStatus,
      cancel_reason,
      cancelled_at: new Date().toISOString(),
      cancelled_by: userId,
    })
    .eq('id', req.params.id)
    .select()
    .single();

  if (error) throw error;

  // Log cancellation
  await supabaseAdmin.from('order_logs').insert({
    order_id: order.id,
    actor_id: userId,
    actor_role: isAdmin ? 'admin' : 'customer',
    action: 'ORDER_CANCELLED',
    old_status: oldStatus,
    new_status: newStatus,
    notes: cancel_reason,
  });

  // Notify customer
  const targetUserId = isAdmin ? order.user_id : userId;
  await notificationService.create(targetUserId, {
    title: 'Pesanan Dibatalkan',
    message: `Pesanan ${order.order_number} telah dibatalkan. ${hasPayment ? 'Refund akan diproses.' : ''}`,
    type: 'warning',
    data: { order_id: order.id, status: newStatus },
  });

  // If admin cancels, also notify admin (if admin is different)
  if (isAdmin) {
    await notificationService.create(order.user_id, {
      title: 'Pesanan Dibatalkan oleh Admin',
      message: `Pesanan ${order.order_number} dibatalkan. Alasan: ${cancel_reason}`,
      type: 'error',
      data: { order_id: order.id },
    });
  }

  res.json({
    success: true,
    message: 'Order cancelled successfully',
    data: updatedOrder,
  });
});

/**
 * GET /orders/:id/logs
 */
const getOrderLogs = asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('order_logs')
    .select('*, profiles(full_name, role)')
    .eq('order_id', req.params.id)
    .order('created_at', { ascending: true });

  if (error) throw error;
  res.json({ success: true, data });
});

/**
 * PATCH /orders/:id/payment-method
 */
const updatePaymentMethod = asyncHandler(async (req, res) => {
  const { payment_method } = req.body;
  const userId = req.user.id;

  // Fetch order and current payments
  const { data: order } = await supabaseAdmin
    .from('orders')
    .select('*, order_items(*), profiles!user_id(full_name, phone)')
    .eq('id', req.params.id)
    .eq('user_id', userId)
    .single();

  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
  if (order.status !== 'pending') {
    return res.status(400).json({ success: false, message: 'Can only change payment method for pending orders' });
  }

  // Delete existing pending payments
  await supabaseAdmin
    .from('payments')
    .delete()
    .eq('order_id', order.id)
    .eq('status', 'pending');

  let snapToken = null;

  if (payment_method === 'midtrans') {
    try {
      const snapParam = {
        transaction_details: {
          order_id: `${order.order_number}-${Date.now()}`,
          gross_amount: Math.round(order.total_amount),
        },
        customer_details: {
          first_name: order.profiles?.full_name || req.user.email,
          email: req.user.email,
          phone: order.profiles?.phone || '',
        },
        item_details: [
          ...order.order_items.map((i) => ({
            id: i.menu_id,
            name: i.menu_name,
            price: Math.round(parseFloat(i.price)),
            quantity: i.quantity,
          })),
          { id: 'delivery', name: 'Delivery Fee', price: order.delivery_fee, quantity: 1 },
        ],
      };

      const snapResponse = await snap.createTransaction(snapParam);
      snapToken = snapResponse.token;

      await supabaseAdmin.from('payments').insert({
        order_id: order.id,
        amount: order.total_amount,
        method: 'midtrans',
        midtrans_order_id: snapParam.transaction_details.order_id,
        midtrans_snap_token: snapToken,
        status: 'pending',
      });
    } catch (err) {
      console.error('Midtrans update error:', err);
    }
  } else {
    // manual_transfer
    await supabaseAdmin.from('payments').insert({
      order_id: order.id,
      amount: order.total_amount,
      method: 'manual_transfer',
      status: 'pending',
    });
  }

  // Log change
  await supabaseAdmin.from('order_logs').insert({
    order_id: order.id,
    actor_id: userId,
    actor_role: 'customer',
    action: 'PAYMENT_METHOD_CHANGED',
    notes: `Changed to ${payment_method}`,
  });

  res.json({
    success: true,
    message: 'Payment method updated',
    data: { snap_token: snapToken },
  });
});

module.exports = { createOrder, getOrders, getOrderById, updateStatus, cancelOrder, getOrderLogs, updatePaymentMethod };
