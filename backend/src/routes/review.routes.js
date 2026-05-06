const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const reviewController = require('../controllers/review.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');

router.get('/menu/:menuId', reviewController.getMenuReviews);

router.use(authenticate);

router.post('/',
  validate([
    body('order_id').isUUID(),
    body('menu_id').isUUID(),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be 1-5'),
    body('comment').optional().trim(),
  ]),
  reviewController.createReview
);

module.exports = router;
