const { asyncHandler } = require('../middlewares/errorHandler.middleware');
const { supabaseAdmin } = require('../config/supabase');

const getOrCreateCart = async (userId) => {
  let { data: cart } = await supabaseAdmin
    .from('carts')
    .select('id')
    .eq('user_id', userId)
    .single();

  if (!cart) {
    const { data: newCart } = await supabaseAdmin
      .from('carts')
      .insert({ user_id: userId })
      .select()
      .single();
    cart = newCart;
  }
  return cart;
};

const getCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user.id);

  const { data: items, error } = await supabaseAdmin
    .from('cart_items')
    .select('*, menus(id, name, price, image_url, status, min_order)')
    .eq('cart_id', cart.id);

  if (error) throw error;

  const total = items.reduce((sum, item) => sum + item.menus.price * item.quantity, 0);

  res.json({
    success: true,
    data: { cart_id: cart.id, items, total, item_count: items.length },
  });
});

const addItem = asyncHandler(async (req, res) => {
  const { menu_id, quantity, notes } = req.body;
  const cart = await getOrCreateCart(req.user.id);

  // Validate menu exists and is available
  const { data: menu } = await supabaseAdmin
    .from('menus')
    .select('id, name, status, min_order, price')
    .eq('id', menu_id)
    .single();

  if (!menu) return res.status(404).json({ success: false, message: 'Menu not found' });
  if (menu.status !== 'available') {
    return res.status(400).json({ success: false, message: 'Menu is not available' });
  }
  if (quantity < menu.min_order) {
    return res.status(400).json({ success: false, message: `Minimum order is ${menu.min_order}` });
  }

  // Upsert cart item
  const { data, error } = await supabaseAdmin
    .from('cart_items')
    .upsert(
      { cart_id: cart.id, menu_id, quantity, notes },
      { onConflict: 'cart_id,menu_id', ignoreDuplicates: false }
    )
    .select('*, menus(id, name, price, image_url)')
    .single();

  if (error) throw error;
  res.status(201).json({ success: true, message: 'Item added to cart', data });
});

const updateItem = asyncHandler(async (req, res) => {
  const { quantity, notes } = req.body;
  const cart = await getOrCreateCart(req.user.id);

  const { data, error } = await supabaseAdmin
    .from('cart_items')
    .update({ quantity, notes })
    .eq('id', req.params.itemId)
    .eq('cart_id', cart.id)
    .select('*, menus(id, name, price, image_url)')
    .single();

  if (error) throw error;
  if (!data) return res.status(404).json({ success: false, message: 'Cart item not found' });

  res.json({ success: true, message: 'Cart item updated', data });
});

const removeItem = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user.id);

  const { error } = await supabaseAdmin
    .from('cart_items')
    .delete()
    .eq('id', req.params.itemId)
    .eq('cart_id', cart.id);

  if (error) throw error;
  res.json({ success: true, message: 'Item removed from cart' });
});

const clearCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user.id);

  await supabaseAdmin.from('cart_items').delete().eq('cart_id', cart.id);
  res.json({ success: true, message: 'Cart cleared' });
});

module.exports = { getCart, addItem, updateItem, removeItem, clearCart };
