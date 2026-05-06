const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');
const { uploadSingle } = require('../middlewares/upload.middleware');

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Authentication endpoints
 */

/**
 * @swagger
 * /auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Register a new customer
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password, full_name]
 *             properties:
 *               email: { type: string, format: email }
 *               password: { type: string, minLength: 8 }
 *               full_name: { type: string }
 *               phone: { type: string }
 *     responses:
 *       201: { description: Registration successful }
 *       422: { description: Validation error }
 */
router.post('/register',
  validate([
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password').isLength({ min: 8 }).withMessage('Password min 8 characters'),
    body('full_name').trim().notEmpty().withMessage('Full name required'),
    body('phone').optional().isMobilePhone().withMessage('Invalid phone number'),
  ]),
  authController.register
);

/**
 * @swagger
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Login user
 *     security: []
 */
router.post('/login',
  validate([
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty(),
  ]),
  authController.login
);

router.post('/logout', authenticate, authController.logout);
router.get('/me', authenticate, authController.getMe);
router.patch('/profile', authenticate,
  uploadSingle('avatar', 2),
  validate([
    body('full_name').optional().trim().notEmpty(),
    body('phone').optional().isMobilePhone(),
  ]),
  authController.updateProfile
);
router.post('/change-password', authenticate,
  validate([
    body('current_password').notEmpty(),
    body('new_password').isLength({ min: 8 }),
  ]),
  authController.changePassword
);

module.exports = router;
