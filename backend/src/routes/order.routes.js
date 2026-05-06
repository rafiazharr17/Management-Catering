const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const orderController = require('../controllers/order.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { requireAdmin } = require('../middlewares/role.middleware');
const { validate } = require('../middlewares/validate.middleware');

/**
 * @swagger
 * tags:
 *   name: Orders
 *   description: Order management
 */

router.use(authenticate);

// Customer: create order from cart
router.post('/',
  validate([
    body('address_id').isUUID().withMessage('Valid address_id required'),
    body('delivery_date').isDate().withMessage('Valid delivery_date required'),
    body('delivery_time').notEmpty().withMessage('Delivery time required'),
    body('notes').optional().trim(),
    body('promo_code').optional().trim(),
    body('payment_method').isIn(['manual_transfer', 'midtrans']).withMessage('Valid payment method required'),
  ]),
  orderController.createOrder
);

// Get orders (admin: all; customer: own)
router.get('/', orderController.getOrders);

// Get single order
router.get('/:id', orderController.getOrderById);

// Admin: update status
router.patch('/:id/status', requireAdmin,
  validate([
    body('status').isIn(['pending', 'processing', 'cooking', 'delivering', 'completed']).withMessage('Invalid status'),
    body('notes').optional().trim(),
  ]),
  orderController.updateStatus
);

/**
 * @swagger
 * /orders/{id}/cancel:
 *   patch:
 *     tags: [Orders]
 *     summary: Cancel an order
 *     description: Customer can cancel if status is pending/processing. Admin can cancel at any stage.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [cancel_reason]
 *             properties:
 *               cancel_reason: { type: string, minLength: 10 }
 *     responses:
 *       200: { description: Order cancelled successfully }
 *       403: { description: Cannot cancel at current status }
 *       404: { description: Order not found }
 */
router.patch('/:id/cancel',
  validate([
    body('cancel_reason').trim().isLength({ min: 5 }).withMessage('Cancel reason min 5 characters'),
  ]),
  orderController.cancelOrder
);

// Customer: change payment method
router.patch('/:id/payment-method',
  validate([
    body('payment_method').isIn(['manual_transfer', 'midtrans']).withMessage('Valid payment method required'),
  ]),
  orderController.updatePaymentMethod
);

// Admin: get all order logs
router.get('/:id/logs', requireAdmin, orderController.getOrderLogs);

module.exports = router;
