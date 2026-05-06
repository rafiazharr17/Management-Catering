const { asyncHandler } = require('../middlewares/errorHandler.middleware');
const { supabaseAdmin } = require('../config/supabase');
const storageService = require('../services/storage.service');

const generateSlug = (name) =>
  name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') + '-' + Date.now();

const getAll = asyncHandler(async (req, res) => {
  const {
    category_id, status = 'available', search, featured,
    page = 1, limit = 12, sort = 'name', order = 'asc',
  } = req.query;

  const isAdmin = req.user?.role === 'admin';
  const offset = (page - 1) * limit;

  let query = supabaseAdmin
    .from('menus')
    .select('*, categories(id, name, slug), reviews(rating)', { count: 'exact' });

  if (!isAdmin) query = query.eq('status', 'available');
  else if (status) query = query.eq('status', status);

  if (category_id) query = query.eq('category_id', category_id);
  if (featured === 'true') query = query.eq('is_featured', true);
  if (search) query = query.ilike('name', `%${search}%`);

  query = query.order(sort, { ascending: order === 'asc' })
    .range(offset, offset + parseInt(limit) - 1);

  const { data, error, count } = await query;
  if (error) throw error;

  // Calculate average rating
  const menusWithRating = data.map((menu) => ({
    ...menu,
    avg_rating: menu.reviews?.length
      ? (menu.reviews.reduce((s, r) => s + r.rating, 0) / menu.reviews.length).toFixed(1)
      : null,
    review_count: menu.reviews?.length || 0,
  }));

  res.json({
    success: true,
    data: menusWithRating,
    pagination: { page: parseInt(page), limit: parseInt(limit), total: count, totalPages: Math.ceil(count / limit) },
  });
});

const getOne = asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('menus')
    .select('*, categories(id, name, slug), reviews(*, profiles(full_name, avatar_url))')
    .eq('id', req.params.id)
    .single();

  if (error || !data) return res.status(404).json({ success: false, message: 'Menu not found' });

  const avg_rating = data.reviews?.length
    ? (data.reviews.reduce((s, r) => s + r.rating, 0) / data.reviews.length).toFixed(1)
    : null;

  res.json({ success: true, data: { ...data, avg_rating, review_count: data.reviews?.length || 0 } });
});

const create = asyncHandler(async (req, res) => {
  const { name, description, price, category_id, status, min_order, is_featured } = req.body;
  let imageUrl = null;

  if (req.file) {
    imageUrl = await storageService.uploadMenuImage(req.file, 'menus');
  }

  const { data, error } = await supabaseAdmin
    .from('menus')
    .insert({
      name,
      slug: generateSlug(name),
      description,
      price: parseFloat(price),
      category_id: category_id || null,
      image_url: imageUrl,
      status: status || 'available',
      min_order: min_order ? parseInt(min_order) : 1,
      is_featured: is_featured === 'true' || is_featured === true,
    })
    .select()
    .single();

  if (error) throw error;
  res.status(201).json({ success: true, message: 'Menu created', data });
});

const update = asyncHandler(async (req, res) => {
  const { name, description, price, category_id, status, min_order, is_featured } = req.body;
  let imageUrl = undefined;

  if (req.file) {
    imageUrl = await storageService.uploadMenuImage(req.file, 'menus');
  }

  const updates = {};
  if (name) { updates.name = name; updates.slug = generateSlug(name); }
  if (description !== undefined) updates.description = description;
  if (price !== undefined) updates.price = parseFloat(price);
  if (category_id !== undefined) updates.category_id = category_id || null;
  if (status) updates.status = status;
  if (min_order !== undefined) updates.min_order = parseInt(min_order);
  if (is_featured !== undefined) updates.is_featured = is_featured === 'true' || is_featured === true;
  if (imageUrl) updates.image_url = imageUrl;

  const { data, error } = await supabaseAdmin
    .from('menus')
    .update(updates)
    .eq('id', req.params.id)
    .select()
    .single();

  if (error) throw error;
  if (!data) return res.status(404).json({ success: false, message: 'Menu not found' });

  res.json({ success: true, message: 'Menu updated', data });
});

const remove = asyncHandler(async (req, res) => {
  const { error } = await supabaseAdmin
    .from('menus')
    .delete()
    .eq('id', req.params.id);

  if (error) throw error;
  res.json({ success: true, message: 'Menu deleted' });
});

module.exports = { getAll, getOne, create, update, remove };
