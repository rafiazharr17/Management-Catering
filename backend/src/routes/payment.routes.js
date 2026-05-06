const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const paymentController = require('../controllers/payment.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { requireAdmin } = require('../middlewares/role.middleware');
const { validate } = require('../middlewares/validate.middleware');
const { uploadSingle } = require('../middlewares/upload.middleware');

/**
 * @swagger
 * tags:
 *   name: Payments
 *   description: Payment management
 */

// Midtrans webhook (no auth required)
router.post('/midtrans/notification', paymentController.midtransNotification);

router.use(authenticate);

// Customer: upload manual payment proof
router.post('/manual',
  uploadSingle('proof', 10),
  validate([
    body('order_id').isUUID().withMessage('Valid order_id required'),
    body('amount').isNumeric().withMessage('Valid amount required'),
  ]),
  paymentController.uploadManualPayment
);

// Customer/Admin: get Midtrans snap token
router.post('/midtrans/token',
  validate([
    body('order_id').isUUID().withMessage('Valid order_id required'),
  ]),
  paymentController.getMidtransToken
);

// Admin: verify manual payment
router.patch('/:id/verify', requireAdmin,
  validate([
    body('action').isIn(['verify', 'reject']).withMessage('Action must be verify or reject'),
    body('notes').optional().trim(),
  ]),
  paymentController.verifyPayment
);

// Admin: get all payments
router.get('/', requireAdmin, paymentController.getAllPayments);

// User: get payments for own orders
router.get('/order/:orderId', paymentController.getOrderPayment);

// Sync Midtrans status manually
router.get('/:id/status', paymentController.checkPaymentStatus);

module.exports = router;
