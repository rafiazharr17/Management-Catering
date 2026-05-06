<template>
  <div>
    <!-- Header -->
    <div class="page-header flex-between mb-3">
      <h2>Manajemen Pesanan</h2>
      <div class="header-filters">
        <input v-model="search" type="text" class="form-input" style="width:220px" placeholder="Cari no. pesanan..." @input="debounceSearch" />
        <select v-model="statusFilter" class="form-select" style="width:160px" @change="loadOrders">
          <option value="">Semua Status</option>
          <option v-for="s in statuses" :key="s.value" :value="s.value">{{ s.label }}</option>
        </select>
      </div>
    </div>

    <!-- Table -->
    <div class="card overflow-hidden">
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>No. Pesanan</th><th>Customer</th><th>Total</th><th>Pengiriman</th><th>Status</th><th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading"><td colspan="6" class="text-center" style="padding:3rem"><span class="animate-pulse">⏳</span></td></tr>
            <tr v-else-if="!orders.length"><td colspan="6" class="text-center text-muted" style="padding:2rem">Tidak ada pesanan</td></tr>
            <tr v-for="o in orders" :key="o.id">
              <td><p class="font-semibold text-sm">{{ o.order_number }}</p><p class="text-xs text-muted">{{ fmtDate(o.created_at) }}</p></td>
              <td><p class="text-sm">{{ o.profiles?.full_name }}</p></td>
              <td class="price text-sm">Rp {{ fmt(o.total_amount) }}</td>
              <td><p class="text-xs">{{ o.delivery_date }}</p><p class="text-xs text-muted">{{ o.delivery_time }}</p></td>
              <td><OrderStatusBadge :status="o.status" /></td>
              <td>
                <div class="flex gap-1">
                  <button class="btn btn-secondary btn-sm" @click="viewOrder(o)">Detail</button>
                  <select v-if="!['completed','cancelled_by_customer','cancelled_by_admin'].includes(o.status)" class="form-select" style="width:auto;padding:0.3rem 0.5rem;font-size:0.75rem" @change="(e) => changeStatus(o, e.target.value)">
                    <option value="">Ubah Status</option>
                    <option v-for="s in nextStatuses(o.status)" :key="s.value" :value="s.value">{{ s.label }}</option>
                  </select>
                  <button v-if="canCancel(o.status)" class="btn btn-danger btn-sm" @click="openCancel(o)">Batal</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="table-footer flex-between">
        <p class="text-sm text-muted">Total: {{ pagination.total }} pesanan</p>
        <div class="flex gap-1">
          <button class="btn btn-ghost btn-sm" :disabled="pagination.page === 1" @click="changePage(pagination.page - 1)">←</button>
          <span class="text-sm">{{ pagination.page }}/{{ pagination.totalPages }}</span>
          <button class="btn btn-ghost btn-sm" :disabled="pagination.page >= pagination.totalPages" @click="changePage(pagination.page + 1)">→</button>
        </div>
      </div>
    </div>

    <!-- Order Detail Modal -->
    <Modal v-model="showDetail" title="Detail Pesanan" maxWidth="700px">
      <div v-if="selectedOrder">
        <div class="flex-between mb-3"><h3>{{ selectedOrder.order_number }}</h3><OrderStatusBadge :status="selectedOrder.status" /></div>
        <div v-for="item in selectedOrder.order_items" :key="item.id" class="flex gap-2 mb-2">
          <span class="text-sm flex-1">{{ item.menu_name }} x{{ item.quantity }}</span>
          <span class="text-sm price">Rp {{ fmt(item.price * item.quantity) }}</span>
        </div>
        <div class="divider"></div>
        <div class="flex-between"><span class="font-bold">Total</span><span class="price font-bold">Rp {{ fmt(selectedOrder.total_amount) }}</span></div>
        <div class="mt-3" v-if="selectedOrder.cancel_reason"><p class="text-sm text-danger">Alasan batal: {{ selectedOrder.cancel_reason }}</p></div>
      </div>
    </Modal>

    <CancelModal v-model="showCancel" :order="selectedOrder" @cancelled="loadOrders" />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import OrderStatusBadge from '@/components/order/OrderStatusBadge.vue'
import Modal from '@/components/common/Modal.vue'
import CancelModal from '@/components/order/CancelModal.vue'
import { orderApi } from '@/services/api'
import { useToast } from '@/composables/useToast'

const toast = useToast()
const orders = ref([])
const loading = ref(true)
const search = ref('')
const statusFilter = ref('')
const pagination = ref({ page: 1, limit: 15, total: 0, totalPages: 1 })
const showDetail = ref(false)
const showCancel = ref(false)
const selectedOrder = ref(null)
let searchTimer = null

const statuses = [
  { value: 'pending', label: '⏳ Pending' },
  { value: 'processing', label: '⚙️ Diproses' },
  { value: 'cooking', label: '🍳 Dimasak' },
  { value: 'delivering', label: '🚚 Dikirim' },
  { value: 'completed', label: '✅ Selesai' },
  { value: 'cancelled_by_customer', label: '❌ Dibatalkan Customer' },
  { value: 'cancelled_by_admin', label: '❌ Dibatalkan Admin' },
  { value: 'refund_pending', label: '💸 Refund Pending' },
]

const statusFlow = { pending: ['processing'], processing: ['cooking'], cooking: ['delivering'], delivering: ['completed'] }
const nextStatuses = (current) => (statusFlow[current] || []).map((v) => statuses.find((s) => s.value === v)).filter(Boolean)
const canCancel = (status) => ['pending', 'processing', 'cooking'].includes(status)
const fmt = (p) => parseFloat(p || 0).toLocaleString('id-ID')
const fmtDate = (d) => new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })

const loadOrders = async () => {
  loading.value = true
  try {
    const res = await orderApi.getAll({ status: statusFilter.value, search: search.value, page: pagination.value.page, limit: pagination.value.limit })
    orders.value = res.data
    pagination.value = res.pagination
  } finally { loading.value = false }
}

const debounceSearch = () => { clearTimeout(searchTimer); searchTimer = setTimeout(loadOrders, 400) }
const changePage = (p) => { pagination.value.page = p; loadOrders() }
const viewOrder = async (o) => { const res = await orderApi.getOne(o.id); selectedOrder.value = res.data; showDetail.value = true }
const openCancel = (o) => { selectedOrder.value = o; showCancel.value = true }

const changeStatus = async (o, status) => {
  if (!status) return
  try { await orderApi.updateStatus(o.id, { status }); toast.success('Status diperbarui'); loadOrders() }
  catch (e) { toast.error(e.message || 'Gagal') }
}

onMounted(loadOrders)
</script>

<style scoped>
.page-header { flex-wrap: wrap; gap: 1rem; }
.header-filters { display: flex; gap: 0.75rem; }
.table-wrap { overflow-x: auto; }
.data-table { width: 100%; border-collapse: collapse; }
.data-table th { padding: 0.875rem 1.25rem; text-align: left; font-size: 0.75rem; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.06em; background: var(--bg-elevated); border-bottom: 1px solid var(--border); white-space: nowrap; }
.data-table td { padding: 0.875rem 1.25rem; border-bottom: 1px solid var(--border-light); vertical-align: middle; }
.data-table tr:hover td { background: var(--bg-elevated); }
.data-table tr:last-child td { border-bottom: none; }
.table-footer { padding: 1rem 1.25rem; border-top: 1px solid var(--border); }
</style>
