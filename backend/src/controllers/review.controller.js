const { asyncHandler } = require('../middlewares/errorHandler.middleware');
const { supabaseAdmin } = require('../config/supabase');

const getMenuReviews = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const offset = (page - 1) * limit;
  const { data, error, count } = await supabaseAdmin.from('reviews').select('*,profiles(full_name,avatar_url)', { count: 'exact' }).eq('menu_id', req.params.menuId).order('created_at', { ascending: false }).range(offset, offset + parseInt(limit) - 1);
  if (error) throw error;
  res.json({ success: true, data, pagination: { page: parseInt(page), limit: parseInt(limit), total: count } });
});

const createReview = asyncHandler(async (req, res) => {
  const { order_id, menu_id, rating, comment } = req.body;
  const { data: order } = await supabaseAdmin.from('orders').select('id,status').eq('id', order_id).eq('user_id', req.user.id).single();
  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
  if (order.status !== 'completed') return res.status(400).json({ success: false, message: 'Can only review completed orders' });
  const { data, error } = await supabaseAdmin.from('reviews').insert({ order_id, user_id: req.user.id, menu_id, rating, comment }).select().single();
  if (error) { if (error.code === '23505') return res.status(409).json({ success: false, message: 'Already reviewed this item' }); throw error; }
  res.status(201).json({ success: true, message: 'Review submitted', data });
});

module.exports = { getMenuReviews, createReview };
