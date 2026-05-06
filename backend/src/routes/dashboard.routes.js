const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboard.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { requireAdmin } = require('../middlewares/role.middleware');

router.use(authenticate, requireAdmin);

router.get('/stats', dashboardController.getStats);
router.get('/revenue', dashboardController.getRevenue);
router.get('/recent-orders', dashboardController.getRecentOrders);
router.get('/top-menus', dashboardController.getTopMenus);
router.get('/order-status-distribution', dashboardController.getOrderStatusDistribution);

module.exports = router;
