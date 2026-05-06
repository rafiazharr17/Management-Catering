const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const customerRoutes = require('./customer.routes');
const categoryRoutes = require('./category.routes');
const menuRoutes = require('./menu.routes');
const cartRoutes = require('./cart.routes');
const orderRoutes = require('./order.routes');
const paymentRoutes = require('./payment.routes');
const dashboardRoutes = require('./dashboard.routes');
const promoRoutes = require('./promo.routes');
const reviewRoutes = require('./review.routes');
const addressRoutes = require('./address.routes');
const notificationRoutes = require('./notification.routes');

router.use('/auth', authRoutes);
router.use('/auth', customerRoutes);
router.use('/categories', categoryRoutes);
router.use('/menus', menuRoutes);
router.use('/cart', cartRoutes);
router.use('/orders', orderRoutes);
router.use('/payments', paymentRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/promos', promoRoutes);
router.use('/reviews', reviewRoutes);
router.use('/addresses', addressRoutes);
router.use('/notifications', notificationRoutes);

module.exports = router;
