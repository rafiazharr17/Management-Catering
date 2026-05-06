const { supabaseAdmin } = require('../config/supabase');

/**
 * Create an in-app notification for a user
 */
const create = async (userId, { title, message, type = 'info', data = null }) => {
  const { error } = await supabaseAdmin.from('notifications').insert({
    user_id: userId,
    title,
    message,
    type,
    data,
  });
  if (error) console.error('Notification create error:', error);
};

/**
 * Broadcast notification to all admins
 */
const notifyAdmins = async ({ title, message, type = 'info', data = null }) => {
  const { data: admins } = await supabaseAdmin.from('profiles').select('id').eq('role', 'admin');
  for (const admin of admins || []) {
    await create(admin.id, { title, message, type, data });
  }
};

module.exports = { create, notifyAdmins };
