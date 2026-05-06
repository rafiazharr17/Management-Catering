const { asyncHandler } = require('../middlewares/errorHandler.middleware');
const { supabaseAdmin } = require('../config/supabase');

const validatePromo = asyncHandler(async (req, res) => {
  const { code, order_amount } = req.body;
  const { data: promo } = await supabaseAdmin.from('promos').select('*').eq('code', code.toUpperCase()).eq('is_active', true).single();
  if (!promo) return res.status(404).json({ success: false, message: 'Promo code not found or inactive' });
  if (new Date() < new Date(promo.valid_from) || new Date() > new Date(promo.valid_until)) return res.status(400).json({ success: false, message: 'Promo code expired' });
  if (promo.max_uses && promo.used_count >= promo.max_uses) return res.status(400).json({ success: false, message: 'Promo code usage limit reached' });
  if (parseFloat(order_amount) < promo.min_order) return res.status(400).json({ success: false, message: `Minimum order for this promo: Rp ${promo.min_order.toLocaleString()}` });

  const discountAmount = promo.discount_type === 'percentage'
    ? Math.min((parseFloat(order_amount) * promo.discount_value) / 100, promo.max_discount || Infinity)
    : promo.discount_value;

  res.json({ success: true, data: { promo, discount_amount: discountAmount } });
});

const getAll = asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin.from('promos').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  res.json({ success: true, data });
});

const create = asyncHandler(async (req, res) => {
  const { code, description, discount_type, discount_value, min_order, max_discount, max_uses, valid_from, valid_until } = req.body;
  const { data, error } = await supabaseAdmin.from('promos').insert({ code: code.toUpperCase(), description, discount_type, discount_value, min_order: min_order || 0, max_discount, max_uses, valid_from, valid_until }).select().single();
  if (error) { if (error.code === '23505') return res.status(409).json({ success: false, message: 'Promo code already exists' }); throw error; }
  res.status(201).json({ success: true, message: 'Promo created', data });
});

const update = asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin.from('promos').update(req.body).eq('id', req.params.id).select().single();
  if (error) throw error;
  res.json({ success: true, message: 'Promo updated', data });
});

const remove = asyncHandler(async (req, res) => {
  await supabaseAdmin.from('promos').delete().eq('id', req.params.id);
  res.json({ success: true, message: 'Promo deleted' });
});

module.exports = { validatePromo, getAll, create, update, remove };
