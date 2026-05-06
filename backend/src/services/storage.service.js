const { supabaseAdmin } = require('../config/supabase');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const getFileExtension = (mimetype) => {
  const map = { 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' };
  return map[mimetype] || 'jpg';
};

const uploadMenuImage = async (file, folder = 'menus') => {
  const ext = getFileExtension(file.mimetype);
  const filename = `${folder}/${uuidv4()}.${ext}`;

  const { data, error } = await supabaseAdmin.storage
    .from(process.env.SUPABASE_STORAGE_MENU_BUCKET || 'menu-images')
    .upload(filename, file.buffer, { contentType: file.mimetype, upsert: false });

  if (error) throw new Error(`Storage upload failed: ${error.message}`);

  const { data: urlData } = supabaseAdmin.storage
    .from(process.env.SUPABASE_STORAGE_MENU_BUCKET || 'menu-images')
    .getPublicUrl(data.path);

  return urlData.publicUrl;
};

const uploadPaymentProof = async (file, userId, orderId) => {
  const ext = getFileExtension(file.mimetype);
  const filename = `${userId}/${orderId}-${Date.now()}.${ext}`;

  const { data, error } = await supabaseAdmin.storage
    .from(process.env.SUPABASE_STORAGE_PAYMENT_BUCKET || 'payment-proofs')
    .upload(filename, file.buffer, { contentType: file.mimetype });

  if (error) throw new Error(`Storage upload failed: ${error.message}`);

  const { data: urlData } = supabaseAdmin.storage
    .from(process.env.SUPABASE_STORAGE_PAYMENT_BUCKET || 'payment-proofs')
    .getPublicUrl(data.path);

  return urlData.publicUrl;
};

const uploadAvatar = async (file, userId) => {
  const ext = getFileExtension(file.mimetype);
  const filename = `${userId}/avatar.${ext}`;

  const { data, error } = await supabaseAdmin.storage
    .from('avatars')
    .upload(filename, file.buffer, { contentType: file.mimetype, upsert: true });

  if (error) throw new Error(`Avatar upload failed: ${error.message}`);

  const { data: urlData } = supabaseAdmin.storage.from('avatars').getPublicUrl(data.path);
  return urlData.publicUrl;
};

const deleteFile = async (bucket, path) => {
  const { error } = await supabaseAdmin.storage.from(bucket).remove([path]);
  if (error) console.error('File delete error:', error);
};

module.exports = { uploadMenuImage, uploadPaymentProof, uploadAvatar, deleteFile };
