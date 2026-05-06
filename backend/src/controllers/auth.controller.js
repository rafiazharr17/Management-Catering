const { asyncHandler } = require('../middlewares/errorHandler.middleware');
const { supabase, supabaseAdmin } = require('../config/supabase');
const storageService = require('../services/storage.service');

/**
 * POST /auth/register
 */
const register = asyncHandler(async (req, res) => {
  const { email, password, full_name, phone } = req.body;

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name, phone, role: 'customer' },
    },
  });

  if (error) {
    return res.status(400).json({ success: false, message: error.message });
  }

  // Create initial cart for new user
  if (data.user) {
    await supabaseAdmin.from('carts').insert({ user_id: data.user.id });
  }

  res.status(201).json({
    success: true,
    message: 'Registration successful. Please check your email to verify your account.',
    data: { user: data.user, session: data.session },
  });
});

/**
 * POST /auth/login
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }

  // Fetch profile
  const { data: profile } = await supabaseAdmin
    .from('profiles')
    .select('*')
    .eq('id', data.user.id)
    .single();

  res.json({
    success: true,
    message: 'Login successful',
    data: {
      token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      user: { ...data.user, ...profile },
    },
  });
});

/**
 * POST /auth/logout
 */
const logout = asyncHandler(async (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.split(' ')[1];

  if (token) {
    await supabase.auth.admin.signOut(token);
  }

  res.json({ success: true, message: 'Logged out successfully' });
});

/**
 * GET /auth/me
 */
const getMe = asyncHandler(async (req, res) => {
  const { data: profile } = await supabaseAdmin
    .from('profiles')
    .select('*')
    .eq('id', req.user.id)
    .single();

  res.json({ success: true, data: { ...req.user, ...profile } });
});

/**
 * PATCH /auth/profile
 */
const updateProfile = asyncHandler(async (req, res) => {
  const { full_name, phone } = req.body;
  const userId = req.user.id;

  let avatarUrl = undefined;

  if (req.file) {
    avatarUrl = await storageService.uploadAvatar(req.file, userId);
  }

  const updates = {};
  if (full_name) updates.full_name = full_name;
  if (phone) updates.phone = phone;
  if (avatarUrl) updates.avatar_url = avatarUrl;

  const { data, error } = await supabaseAdmin
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select()
    .single();

  if (error) throw error;

  res.json({ success: true, message: 'Profile updated', data });
});

/**
 * POST /auth/change-password
 */
const changePassword = asyncHandler(async (req, res) => {
  const { new_password } = req.body;

  const { error } = await supabaseAdmin.auth.admin.updateUserById(req.user.id, {
    password: new_password,
  });

  if (error) throw error;

  res.json({ success: true, message: 'Password changed successfully' });
});

module.exports = { register, login, logout, getMe, updateProfile, changePassword };
