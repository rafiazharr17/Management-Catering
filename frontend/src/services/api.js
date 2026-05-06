import axios from 'axios'
import { useAuthStore } from '@/stores/auth.store'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 30000,
})

// Request interceptor: attach token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Response interceptor: handle 401
api.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error.response?.data || error)
  }
)

export default api

// ── Auth ──
export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.patch('/auth/profile', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  changePassword: (data) => api.post('/auth/change-password', data),
}

// ── Categories ──
export const categoryApi = {
  getAll: () => api.get('/categories'),
  getOne: (id) => api.get(`/categories/${id}`),
  create: (data) => api.post('/categories', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id, data) => api.patch(`/categories/${id}`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  delete: (id) => api.delete(`/categories/${id}`),
}

// ── Menus ──
export const menuApi = {
  getAll: (params) => api.get('/menus', { params }),
  getOne: (id) => api.get(`/menus/${id}`),
  create: (data) => api.post('/menus', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id, data) => api.patch(`/menus/${id}`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  delete: (id) => api.delete(`/menus/${id}`),
}

// ── Cart ──
export const cartApi = {
  get: () => api.get('/cart'),
  addItem: (data) => api.post('/cart/items', data),
  updateItem: (id, data) => api.patch(`/cart/items/${id}`, data),
  removeItem: (id) => api.delete(`/cart/items/${id}`),
  clear: () => api.delete('/cart'),
}

// ── Orders ──
export const orderApi = {
  create: (data) => api.post('/orders', data),
  getAll: (params) => api.get('/orders', { params }),
  getOne: (id) => api.get(`/orders/${id}`),
  updateStatus: (id, data) => api.patch(`/orders/${id}/status`, data),
  cancel: (id, data) => api.patch(`/orders/${id}/cancel`, data),
  getLogs: (id) => api.get(`/orders/${id}/logs`),
  updatePaymentMethod: (id, data) => api.patch(`/orders/${id}/payment-method`, data),
}

// ── Payments ──
export const paymentApi = {
  uploadManual: (data) => api.post('/payments/manual', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  getMidtransToken: (data) => api.post('/payments/midtrans/token', data),
  verify: (id, data) => api.patch(`/payments/${id}/verify`, data),
  getAll: (params) => api.get('/payments', { params }),
  checkStatus: (id) => api.get(`/payments/${id}/status`),
  getByOrder: (orderId) => api.get(`/payments/order/${orderId}`),
}

// ── Dashboard ──
export const dashboardApi = {
  getStats: () => api.get('/dashboard/stats'),
  getRevenue: (params) => api.get('/dashboard/revenue', { params }),
  getRecentOrders: () => api.get('/dashboard/recent-orders'),
  getTopMenus: () => api.get('/dashboard/top-menus'),
  getStatusDistribution: () => api.get('/dashboard/order-status-distribution'),
}

// ── Promos ──
export const promoApi = {
  validate: (data) => api.post('/promos/validate', data),
  getAll: () => api.get('/promos'),
  create: (data) => api.post('/promos', data),
  update: (id, data) => api.patch(`/promos/${id}`, data),
  delete: (id) => api.delete(`/promos/${id}`),
}

// ── Reviews ──
export const reviewApi = {
  getMenuReviews: (menuId, params) => api.get(`/reviews/menu/${menuId}`, { params }),
  create: (data) => api.post('/reviews', data),
}

// ── Addresses ──
export const addressApi = {
  getAll: () => api.get('/addresses'),
  getOne: (id) => api.get(`/addresses/${id}`),
  create: (data) => api.post('/addresses', data),
  update: (id, data) => api.patch(`/addresses/${id}`, data),
  delete: (id) => api.delete(`/addresses/${id}`),
  setDefault: (id) => api.patch(`/addresses/${id}/set-default`),
}

// ── Notifications ──
export const notificationApi = {
  getAll: (params) => api.get('/notifications', { params }),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
  delete: (id) => api.delete(`/notifications/${id}`),
}

// ── Customers ──
export const customerApi = {
  getAll: (params) => api.get('/auth/customers', { params }),
}
