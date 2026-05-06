const { asyncHandler } = require('../middlewares/errorHandler.middleware');
const { supabaseAdmin } = require('../config/supabase');
const storageService = require('../services/storage.service');

const generateSlug = (name) =>
  name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

const getAll = asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('categories')
    .select('*, menus(count)')
    .order('name');

  if (error) throw error;
  res.json({ success: true, data });
});

const getOne = asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('categories')
    .select('*, menus(*)')
    .eq('id', req.params.id)
    .single();

  if (error || !data) return res.status(404).json({ success: false, message: 'Category not found' });
  res.json({ success: true, data });
});

const create = asyncHandler(async (req, res) => {
  const { name, description, is_active } = req.body;
  let imageUrl = null;

  if (req.file) {
    imageUrl = await storageService.uploadMenuImage(req.file, 'categories');
  }

  const slug = generateSlug(name);
  const { data, error } = await supabaseAdmin
    .from('categories')
    .insert({ name, slug, description, image_url: imageUrl, is_active: is_active !== false })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      return res.status(409).json({ success: false, message: 'Category name already exists' });
    }
    throw error;
  }

  res.status(201).json({ success: true, message: 'Category created', data });
});

const update = asyncHandler(async (req, res) => {
  const { name, description, is_active } = req.body;
  let imageUrl = undefined;

  if (req.file) {
    imageUrl = await storageService.uploadMenuImage(req.file, 'categories');
  }

  const updates = {};
  if (name) { updates.name = name; updates.slug = generateSlug(name); }
  if (description !== undefined) updates.description = description;
  if (is_active !== undefined) updates.is_active = is_active;
  if (imageUrl) updates.image_url = imageUrl;

  const { data, error } = await supabaseAdmin
    .from('categories')
    .update(updates)
    .eq('id', req.params.id)
    .select()
    .single();

  if (error) throw error;
  if (!data) return res.status(404).json({ success: false, message: 'Category not found' });

  res.json({ success: true, message: 'Category updated', data });
});

const remove = asyncHandler(async (req, res) => {
  const { error } = await supabaseAdmin
    .from('categories')
    .delete()
    .eq('id', req.params.id);

  if (error) throw error;
  res.json({ success: true, message: 'Category deleted' });
});

module.exports = { getAll, getOne, create, update, remove };
