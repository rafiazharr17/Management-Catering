const express = require('express');
const { body, query } = require('express-validator');
const router = express.Router();
const menuController = require('../controllers/menu.controller');
const { authenticate, optionalAuth } = require('../middlewares/auth.middleware');
const { requireAdmin } = require('../middlewares/role.middleware');
const { validate } = require('../middlewares/validate.middleware');
const { uploadSingle } = require('../middlewares/upload.middleware');

/**
 * @swagger
 * tags:
 *   name: Menus
 *   description: Menu management
 */

// Public
router.get('/', optionalAuth, menuController.getAll);
router.get('/:id', optionalAuth, menuController.getOne);

// Admin only
router.post('/', authenticate, requireAdmin,
  uploadSingle('image', 5),
  validate([
    body('name').trim().notEmpty().withMessage('Menu name required'),
    body('price').isNumeric().isFloat({ min: 0 }).withMessage('Valid price required'),
    body('category_id').optional().isUUID(),
    body('status').optional().isIn(['available', 'unavailable', 'draft']),
    body('min_order').optional().isInt({ min: 1 }),
  ]),
  menuController.create
);

router.patch('/:id', authenticate, requireAdmin,
  uploadSingle('image', 5),
  validate([
    body('name').optional().trim().notEmpty(),
    body('price').optional().isNumeric().isFloat({ min: 0 }),
    body('status').optional().isIn(['available', 'unavailable', 'draft']),
  ]),
  menuController.update
);

router.delete('/:id', authenticate, requireAdmin, menuController.remove);

module.exports = router;
