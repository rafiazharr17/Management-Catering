const multer = require('multer');

// Use memory storage - files will be uploaded to Supabase Storage
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'application/pdf',
  ];
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Allowed: JPEG, PNG, WEBP, PDF'), false);
  }
};

const uploadSingle = (fieldName, maxSizeMB = 5) =>
  multer({
    storage,
    fileFilter,
    limits: { fileSize: maxSizeMB * 1024 * 1024 },
  }).single(fieldName);

const uploadFields = (fields) =>
  multer({ storage, fileFilter, limits: { fileSize: 10 * 1024 * 1024 } }).fields(fields);

module.exports = { uploadSingle, uploadFields };
