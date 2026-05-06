const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const cartController = require('../controllers/cart.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');

/**
 * @swagger
 * tags:
 *   name: Cart
 *   description: Shopping cart management
 */

router.use(authenticate);

router.get('/', cartController.getCart);
router.delete('/', cartController.clearCart);

router.post('/items',
  validate([
    body('menu_id').isUUID().withMessage('Valid menu_id required'),
    body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
    body('notes').optional().trim(),
  ]),
  cartController.addItem
);

router.patch('/items/:itemId',
  validate([
    body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
    body('notes').optional().trim(),
  ]),
  cartController.updateItem
);

router.delete('/items/:itemId', cartController.removeItem);

module.exports = router;
