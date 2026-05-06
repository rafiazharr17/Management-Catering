const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const promoController = require('../controllers/promo.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { requireAdmin } = require('../middlewares/role.middleware');
const { validate } = require('../middlewares/validate.middleware');

// Public: validate promo code
router.post('/validate', authenticate,
  validate([
    body('code').trim().notEmpty().withMessage('Promo code required'),
    body('order_amount').isNumeric().withMessage('Order amount required'),
  ]),
  promoController.validatePromo
);

// Admin CRUD
router.use(authenticate, requireAdmin);
router.get('/', promoController.getAll);
router.post('/',
  validate([
    body('code').trim().notEmpty(),
    body('discount_type').isIn(['percentage', 'fixed']),
    body('discount_value').isFloat({ min: 0 }),
    body('min_order').optional().isFloat({ min: 0 }),
    body('valid_from').isISO8601(),
    body('valid_until').isISO8601(),
  ]),
  promoController.create
);
router.patch('/:id', promoController.update);
router.delete('/:id', promoController.remove);

module.exports = router;
