const { asyncHandler } = require('../middlewares/errorHandler.middleware');
const { supabaseAdmin } = require('../config/supabase');

const getAll = asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin.from('addresses').select('*').eq('user_id', req.user.id).order('is_default', { ascending: false });
  if (error) throw error;
  res.json({ success: true, data });
});

const getOne = asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin.from('addresses').select('*').eq('id', req.params.id).eq('user_id', req.user.id).single();
  if (error || !data) return res.status(404).json({ success: false, message: 'Address not found' });
  res.json({ success: true, data });
});

const create = asyncHandler(async (req, res) => {
  const { label, recipient_name, phone, address, city, province, postal_code, notes, is_default } = req.body;
  if (is_default) await supabaseAdmin.from('addresses').update({ is_default: false }).eq('user_id', req.user.id);
  const { data, error } = await supabaseAdmin.from('addresses').insert({ user_id: req.user.id, label, recipient_name, phone, address, city, province, postal_code, notes, is_default: is_default || false }).select().single();
  if (error) throw error;
  res.status(201).json({ success: true, message: 'Address created', data });
});

const update = asyncHandler(async (req, res) => {
  const updates = req.body;
  if (updates.is_default) await supabaseAdmin.from('addresses').update({ is_default: false }).eq('user_id', req.user.id);
  const { data, error } = await supabaseAdmin.from('addresses').update(updates).eq('id', req.params.id).eq('user_id', req.user.id).select().single();
  if (error) throw error;
  res.json({ success: true, message: 'Address updated', data });
});

const remove = asyncHandler(async (req, res) => {
  await supabaseAdmin.from('addresses').delete().eq('id', req.params.id).eq('user_id', req.user.id);
  res.json({ success: true, message: 'Address deleted' });
});

const setDefault = asyncHandler(async (req, res) => {
  await supabaseAdmin.from('addresses').update({ is_default: false }).eq('user_id', req.user.id);
  const { data, error } = await supabaseAdmin.from('addresses').update({ is_default: true }).eq('id', req.params.id).eq('user_id', req.user.id).select().single();
  if (error) throw error;
  res.json({ success: true, message: 'Default address updated', data });
});

module.exports = { getAll, getOne, create, update, remove, setDefault };
