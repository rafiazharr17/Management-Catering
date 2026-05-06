const { asyncHandler } = require('../middlewares/errorHandler.middleware');
const { supabaseAdmin } = require('../config/supabase');

const getAll = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;
  const { data, error, count } = await supabaseAdmin.from('notifications').select('*', { count: 'exact' }).eq('user_id', req.user.id).order('created_at', { ascending: false }).range(offset, offset + parseInt(limit) - 1);
  if (error) throw error;
  const unreadCount = data?.filter((n) => !n.is_read).length || 0;
  res.json({ success: true, data, unread_count: unreadCount, pagination: { page: parseInt(page), limit: parseInt(limit), total: count } });
});

const markRead = asyncHandler(async (req, res) => {
  await supabaseAdmin.from('notifications').update({ is_read: true }).eq('id', req.params.id).eq('user_id', req.user.id);
  res.json({ success: true, message: 'Notification marked as read' });
});

const markAllRead = asyncHandler(async (req, res) => {
  await supabaseAdmin.from('notifications').update({ is_read: true }).eq('user_id', req.user.id).eq('is_read', false);
  res.json({ success: true, message: 'All notifications marked as read' });
});

const remove = asyncHandler(async (req, res) => {
  await supabaseAdmin.from('notifications').delete().eq('id', req.params.id).eq('user_id', req.user.id);
  res.json({ success: true, message: 'Notification deleted' });
});

module.exports = { getAll, markRead, markAllRead, remove };
