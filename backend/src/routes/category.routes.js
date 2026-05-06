const express = require('express');
const { body, query } = require('express-validator');
const router = express.Router();
const categoryController = require('../controllers/category.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { requireAdmin } = require('../middlewares/role.middleware');
const { validate } = require('../middlewares/validate.middleware');
const { uploadSingle } = require('../middlewares/upload.middleware');

/**
 * @swagger
 * tags:
 *   name: Categories
 *   description: Menu category management
 */

router.get('/', categoryController.getAll);
router.get('/:id', categoryController.getOne);

router.post('/', authenticate, requireAdmin,
  uploadSingle('image', 5),
  validate([
    body('name').trim().notEmpty().withMessage('Category name required'),
    body('description').optional().trim(),
  ]),
  categoryController.create
);

router.patch('/:id', authenticate, requireAdmin,
  uploadSingle('image', 5),
  validate([
    body('name').optional().trim().notEmpty(),
    body('is_active').optional().isBoolean(),
  ]),
  categoryController.update
);

router.delete('/:id', authenticate, requireAdmin, categoryController.remove);

module.exports = router;
