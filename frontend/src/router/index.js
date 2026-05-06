import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    // ── Public ──
    { path: '/', name: 'Home', component: () => import('@/pages/Home.vue') },
    { path: '/menu', name: 'Menu', component: () => import('@/pages/Menu.vue') },
    { path: '/menu/:id', name: 'MenuDetail', component: () => import('@/pages/MenuDetail.vue') },
    { path: '/login', name: 'Login', component: () => import('@/pages/Login.vue'), meta: { guest: true } },
    { path: '/register', name: 'Register', component: () => import('@/pages/Register.vue'), meta: { guest: true } },

    // ── Customer (auth required) ──
    { path: '/cart', name: 'Cart', component: () => import('@/pages/Cart.vue'), meta: { auth: true } },
    { path: '/checkout', name: 'Checkout', component: () => import('@/pages/Checkout.vue'), meta: { auth: true } },
    { path: '/orders', name: 'Orders', component: () => import('@/pages/Orders.vue'), meta: { auth: true } },
    { path: '/orders/:id', name: 'OrderDetail', component: () => import('@/pages/OrderDetail.vue'), meta: { auth: true } },
    { path: '/profile', name: 'Profile', component: () => import('@/pages/Profile.vue'), meta: { auth: true } },

    // ── Admin ──
    {
      path: '/admin',
      component: () => import('@/layouts/AdminLayout.vue'),
      meta: { auth: true, admin: true },
      children: [
        { path: '', name: 'AdminDashboard', component: () => import('@/pages/admin/Dashboard.vue') },
        { path: 'menus', name: 'AdminMenus', component: () => import('@/pages/admin/MenuManagement.vue') },
        { path: 'categories', name: 'AdminCategories', component: () => import('@/pages/admin/CategoryManagement.vue') },
        { path: 'orders', name: 'AdminOrders', component: () => import('@/pages/admin/OrderManagement.vue') },
        { path: 'payments', name: 'AdminPayments', component: () => import('@/pages/admin/PaymentVerification.vue') },
        { path: 'customers', name: 'AdminCustomers', component: () => import('@/pages/admin/CustomerManagement.vue') },
        { path: 'promos', name: 'AdminPromos', component: () => import('@/pages/admin/PromoManagement.vue') },
      ],
    },

    // ── 404 ──
    { path: '/:pathMatch(.*)*', name: 'NotFound', component: () => import('@/pages/NotFound.vue') },
  ],
})

// Navigation Guards
router.beforeEach(async (to) => {
  const auth = useAuthStore()

  if (!auth.initialized) await auth.initialize()

  if (to.meta.auth && !auth.isLoggedIn) return { name: 'Login', query: { redirect: to.fullPath } }
  if (to.meta.guest && auth.isLoggedIn) return { name: 'Home' }
  if (to.meta.admin && !auth.isAdmin) return { name: 'Home' }
})

export default router
