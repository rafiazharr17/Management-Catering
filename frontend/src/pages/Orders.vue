<template>
  <div>
    <Navbar />
    <div class="page-wrapper" style="padding-top:var(--nav-height)">
      <div class="container" style="padding-bottom:4rem">
        <div class="orders-header mt-4 mb-3 flex-between">
          <h1>📦 Pesanan Saya</h1>
          <div class="status-tabs">
            <button v-for="tab in tabs" :key="tab.value" class="tab-btn" :class="{ active: activeTab === tab.value }" @click="switchTab(tab.value)">{{ tab.label }}</button>
          </div>
        </div>

        <div v-if="orderStore.loading" class="text-center" style="padding:3rem">
          <div class="animate-pulse" style="font-size:2rem">⏳</div>
          <p class="text-muted mt-2">Memuat pesanan...</p>
        </div>

        <div v-else-if="!orderStore.orders.length" class="empty-state card card-body text-center" style="padding:4rem">
          <div style="font-size:3rem">📦</div>
          <h3 class="mt-2">Belum Ada Pesanan</h3>
          <p class="text-muted">Yuk mulai pesan katering favoritmu!</p>
          <RouterLink to="/menu" class="btn btn-primary mt-3">Lihat Menu</RouterLink>
        </div>

        <div v-else class="orders-list stagger">
          <div v-for="order in orderStore.orders" :key="order.id" class="order-card card">
            <div class="order-card-header">
              <div>
                <p class="order-number">{{ order.order_number }}</p>
                <p class="text-xs text-muted">{{ formatDate(order.created_at) }}</p>
              </div>
              <OrderStatusBadge :status="order.status" />
            </div>

            <div class="order-items-preview">
              <div v-for="item in order.order_items?.slice(0, 3)" :key="item.id" class="preview-item">
                <img :src="item.menus?.image_url || '/placeholder-food.jpg'" :alt="item.menu_name" class="preview-img" />
                <span class="text-sm">{{ item.menu_name }} <span class="text-muted">x{{ item.quantity }}</span></span>
              </div>
              <p v-if="order.order_items?.length > 3" class="text-xs text-muted">+{{ order.order_items.length - 3 }} menu lainnya</p>
            </div>

            <div class="order-card-footer">
              <div>
                <p class="text-sm text-muted">Total</p>
                <p class="price font-bold">Rp {{ formatPrice(order.total_amount) }}</p>
              </div>
              <div class="order-actions">
                <button v-if="canCancel(order.status)" class="btn btn-danger btn-sm" @click="openCancel(order)">Batalkan</button>
                <RouterLink :to="`/orders/${order.id}`" class="btn btn-secondary btn-sm">Detail →</RouterLink>
              </div>
            </div>
          </div>
        </div>

        <!-- Pagination -->
        <div v-if="orderStore.pagination.totalPages > 1" class="pagination mt-4">
          <button class="btn btn-secondary btn-sm" :disabled="orderStore.pagination.page === 1" @click="changePage(orderStore.pagination.page - 1)">← Prev</button>
          <span class="text-muted text-sm">{{ orderStore.pagination.page }} / {{ orderStore.pagination.totalPages }}</span>
          <button class="btn btn-secondary btn-sm" :disabled="orderStore.pagination.page >= orderStore.pagination.totalPages" @click="changePage(orderStore.pagination.page + 1)">Next →</button>
        </div>
      </div>
    </div>
    <Footer />

    <CancelModal v-model="showCancelModal" :order="selectedOrder" @cancelled="onCancelled" />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import Navbar from '@/components/common/Navbar.vue'
import Footer from '@/components/common/Footer.vue'
import OrderStatusBadge from '@/components/order/OrderStatusBadge.vue'
import CancelModal from '@/components/order/CancelModal.vue'
import { useOrderStore } from '@/stores/order.store'

const orderStore = useOrderStore()
const activeTab = ref('')
const showCancelModal = ref(false)
const selectedOrder = ref(null)

const tabs = [
  { value: '', label: 'Semua' },
  { value: 'pending', label: 'Menunggu' },
  { value: 'processing', label: 'Diproses' },
  { value: 'cooking', label: 'Dimasak' },
  { value: 'delivering', label: 'Dikirim' },
  { value: 'completed', label: 'Selesai' },
  { value: 'cancelled_by_customer', label: 'Dibatalkan' },
]

const canCancel = (status) => ['pending', 'processing'].includes(status)
const formatPrice = (p) => parseFloat(p || 0).toLocaleString('id-ID')
const formatDate = (d) => new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })

const switchTab = (val) => { activeTab.value = val; orderStore.pagination.page = 1; orderStore.fetchOrders({ status: val }) }
const changePage = (page) => { orderStore.pagination.page = page; orderStore.fetchOrders({ status: activeTab.value }) }
const openCancel = (order) => { selectedOrder.value = order; showCancelModal.value = true }
const onCancelled = () => orderStore.fetchOrders({ status: activeTab.value })

onMounted(() => orderStore.fetchOrders())
</script>

<style scoped>
.orders-header { flex-wrap: wrap; gap: 1rem; }
.status-tabs { display: flex; gap: 0.35rem; flex-wrap: wrap; }
.tab-btn { padding: 0.35rem 0.875rem; border-radius: var(--radius-full); font-size: 0.8rem; font-weight: 500; border: 1px solid var(--border); background: none; color: var(--text-muted); cursor: pointer; transition: var(--transition); }
.tab-btn:hover, .tab-btn.active { background: var(--primary-50); border-color: var(--primary); color: var(--primary); font-weight: 600; }
.orders-list { display: flex; flex-direction: column; gap: 1rem; }
.order-card { overflow: visible; }
.order-card-header { display: flex; justify-content: space-between; align-items: flex-start; padding: 1.25rem 1.5rem; border-bottom: 1px solid var(--border-light); }
.order-number { font-weight: 700; font-size: 1rem; }
.order-items-preview { padding: 1rem 1.5rem; display: flex; flex-direction: column; gap: 0.5rem; }
.preview-item { display: flex; align-items: center; gap: 0.75rem; }
.preview-img { width: 36px; height: 36px; border-radius: var(--radius-sm); object-fit: cover; flex-shrink: 0; }
.order-card-footer { display: flex; justify-content: space-between; align-items: center; padding: 1rem 1.5rem; border-top: 1px solid var(--border-light); }
.order-actions { display: flex; gap: 0.5rem; }
.pagination { display: flex; justify-content: center; align-items: center; gap: 1rem; }
</style>
