<template>
  <div>
    <Navbar />
    <div class="page-wrapper" style="padding-top:var(--nav-height)">
      <div class="container" style="max-width:960px;padding-bottom:4rem">
        <button class="btn btn-ghost btn-sm mt-4 mb-3" @click="$router.back()">← Kembali</button>

        <div v-if="loading" class="text-center" style="padding:3rem">
          <div class="animate-pulse" style="font-size:2rem">⏳</div>
        </div>

        <template v-else-if="order">
          <div class="detail-header flex-between mb-3">
            <div>
              <h1 class="text-lg font-bold">{{ order.order_number }}</h1>
              <p class="text-sm text-muted">{{ formatDate(order.created_at) }}</p>
            </div>
            <OrderStatusBadge :status="order.status" />
          </div>

          <!-- Status Timeline -->
          <div class="timeline-card card card-body mb-3">
            <h3 class="mb-3">Status Pesanan</h3>
            <div class="timeline">
              <div v-for="step in timeline" :key="step.status" class="timeline-step" :class="{ done: isStepDone(step.status), current: order.status === step.status }">
                <div class="tl-dot"></div>
                <div class="tl-content">
                  <p class="tl-label">{{ step.icon }} {{ step.label }}</p>
                </div>
              </div>
            </div>
          </div>

          <div class="detail-grid">
            <!-- Left -->
            <div class="detail-left">
              <!-- Items -->
              <div class="card card-body mb-3">
                <h3 class="mb-3">🍽️ Item Pesanan</h3>
                <div v-for="item in order.order_items" :key="item.id" class="order-item-row">
                  <img :src="item.menus?.image_url || '/placeholder-food.jpg'" :alt="item.menu_name" class="item-img" />
                  <div class="item-info flex-1">
                    <p class="font-semibold">{{ item.menu_name }}</p>
                    <p class="text-sm text-muted">{{ item.notes }}</p>
                    <p class="text-sm">Rp {{ fmt(item.price) }} × {{ item.quantity }}</p>
                  </div>
                  <p class="font-bold price">Rp {{ fmt(item.price * item.quantity) }}</p>
                </div>
              </div>

              <!-- Address -->
              <div class="card card-body mb-3" v-if="order.addresses">
                <h3 class="mb-2">📍 Alamat Pengiriman</h3>
                <p class="font-semibold">{{ order.addresses.recipient_name }}</p>
                <p class="text-sm text-muted">{{ order.addresses.address }}, {{ order.addresses.city }}</p>
                <p class="text-sm text-muted">{{ order.addresses.phone }}</p>
                <p class="text-sm mt-1">📅 {{ order.delivery_date }} · {{ order.delivery_time }}</p>
              </div>

              <!-- Cancel Reason -->
              <div v-if="order.cancel_reason" class="card card-body" style="border-color:rgba(252,129,129,0.3)">
                <h3 class="mb-2" style="color:var(--danger)">❌ Alasan Pembatalan</h3>
                <p class="text-sm">{{ order.cancel_reason }}</p>
                <p class="text-xs text-muted mt-1">{{ formatDate(order.cancelled_at) }}</p>
              </div>
            </div>

            <!-- Right -->
            <div class="detail-right">
              <!-- Summary -->
              <div class="card card-body mb-3">
                <h3 class="mb-3">💰 Ringkasan Biaya</h3>
                <div class="cost-row"><span class="text-muted">Subtotal</span><span>Rp {{ fmt(order.subtotal) }}</span></div>
                <div class="cost-row"><span class="text-muted">Ongkos Kirim</span><span>Rp {{ fmt(order.delivery_fee) }}</span></div>
                <div v-if="order.discount_amount > 0" class="cost-row"><span class="text-success">Diskon</span><span class="text-success">-Rp {{ fmt(order.discount_amount) }}</span></div>
                <div class="divider"></div>
                <div class="cost-row"><span class="font-bold">Total</span><span class="price font-bold" style="font-size:1.15rem">Rp {{ fmt(order.total_amount) }}</span></div>
              </div>

              <!-- Payment -->
              <div class="card card-body mb-3" v-if="order.payments?.length">
                <h3 class="mb-2">💳 Pembayaran</h3>
                <div v-for="pay in order.payments" :key="pay.id">
                  <div class="cost-row">
                    <span class="text-muted text-sm">Metode</span>
                    <span class="text-sm">{{ pay.method === 'midtrans' ? 'Midtrans' : 'Transfer Manual' }}</span>
                  </div>
                  <div class="cost-row">
                    <span class="text-muted text-sm">Status</span>
                    <span class="badge" :class="payBadge(pay.status)">{{ pay.status }}</span>
                  </div>
                  
                  <!-- Pay Now Button for Midtrans Pending -->
                  <div v-if="pay.method === 'midtrans' && pay.status === 'pending' && order.status === 'pending'" class="mt-3 flex flex-col gap-2">
                    <button class="btn btn-primary w-full" style="justify-content:center" @click="payNow(pay.midtrans_snap_token)">
                      💳 Bayar Sekarang
                    </button>
                    <button class="btn btn-secondary btn-sm w-full" style="justify-content:center" @click="syncPayment(pay.id)">
                      🔄 Cek Status Pembayaran
                    </button>
                  </div>
                  
                  <!-- Change Payment Method Button -->
                  <div v-if="pay.status === 'pending' && order.status === 'pending'" class="mt-2">
                    <button class="btn btn-outline btn-sm w-full" @click="showChangeMethod = true">
                      🔄 Ubah Metode Pembayaran
                    </button>
                  </div>

                  <div v-if="pay.proof_url" class="mt-2">
                    <a :href="pay.proof_url" target="_blank" class="btn btn-ghost btn-sm">📎 Lihat Bukti Bayar</a>
                  </div>
                </div>
              </div>

              <!-- Upload Payment (if manual + pending) -->
              <div v-if="canUploadPayment" class="card card-body mb-3">
                <h3 class="mb-2">📤 Upload Bukti Pembayaran</h3>
                <p class="text-sm text-muted mb-2">Transfer ke: <strong>BCA 1234567890 a/n CateringPro</strong></p>
                <input type="file" ref="proofFile" accept="image/*,application/pdf" class="form-input mb-2" />
                <button class="btn btn-primary w-full" style="justify-content:center" :disabled="uploading" @click="uploadProof">
                  {{ uploading ? '⏳ Uploading...' : '📤 Upload Bukti' }}
                </button>
              </div>

              <!-- Actions -->
              <div class="action-btns">
                <button v-if="canCancel" class="btn btn-danger w-full" style="justify-content:center" @click="showCancel = true">
                  ❌ Batalkan Pesanan
                </button>
              </div>
            </div>
          </div>
        </template>
      </div>
    </div>
    
    <!-- Change Method Modal -->
    <div v-if="showChangeMethod" class="modal-overlay">
      <div class="modal-content card card-body" style="max-width:400px">
        <h3 class="mb-3">🔄 Pilih Metode Pembayaran</h3>
        <div class="flex flex-col gap-2">
          <button class="btn btn-outline" @click="changePaymentMethod('manual_transfer')" :disabled="updatingMethod">
            Transfer Manual
          </button>
          <button class="btn btn-outline" @click="changePaymentMethod('midtrans')" :disabled="updatingMethod">
            Midtrans (Otomatis)
          </button>
        </div>
        <button class="btn btn-ghost mt-3" @click="showChangeMethod = false">Batal</button>
      </div>
    </div>

    <Footer />
    <CancelModal v-model="showCancel" :order="order" @cancelled="loadOrder" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Navbar from '@/components/common/Navbar.vue'
import Footer from '@/components/common/Footer.vue'
import OrderStatusBadge from '@/components/order/OrderStatusBadge.vue'
import CancelModal from '@/components/order/CancelModal.vue'
import { useOrderStore } from '@/stores/order.store'
import { paymentApi, orderApi } from '@/services/api'
import { useToast } from '@/composables/useToast'
import { supabase } from '@/config/supabase'

const route = useRoute()
const router = useRouter()
const orderStore = useOrderStore()
const toast = useToast()

const order = ref(null)
const loading = ref(true)
const showCancel = ref(false)
const showChangeMethod = ref(false)
const updatingMethod = ref(false)
const uploading = ref(false)
const proofFile = ref(null)

const timeline = [
  { status: 'pending', icon: '⏳', label: 'Menunggu Pembayaran' },
  { status: 'processing', icon: '⚙️', label: 'Pesanan Diproses' },
  { status: 'cooking', icon: '🍳', label: 'Sedang Dimasak' },
  { status: 'delivering', icon: '🚚', label: 'Dalam Pengiriman' },
  { status: 'completed', icon: '✅', label: 'Selesai' },
]

const statusOrder = ['pending', 'processing', 'cooking', 'delivering', 'completed']
const isStepDone = (status) => {
  const currentIdx = statusOrder.indexOf(order.value?.status)
  const stepIdx = statusOrder.indexOf(status)
  return currentIdx >= stepIdx
}

const canCancel = computed(() => order.value && ['pending', 'processing'].includes(order.value.status))
const canUploadPayment = computed(() => {
  if (!order.value) return false
  if (order.value.status !== 'pending') return false
  // Only show if the current payment method is manual_transfer
  return order.value.payments?.some(p => p.method === 'manual_transfer' && p.status === 'pending')
})

const fmt = (p) => parseFloat(p || 0).toLocaleString('id-ID')
const formatDate = (d) => d ? new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-'
const payBadge = (s) => ({ pending: 'badge-pending', verified: 'badge-completed', rejected: 'badge-cancelled', refunded: 'badge-processing' }[s] || 'badge-pending')

const loadOrder = async () => {
  loading.value = true
  await orderStore.fetchOrder(route.params.id)
  order.value = orderStore.currentOrder
  loading.value = false
}

const uploadProof = async () => {
  const file = proofFile.value?.files?.[0]
  if (!file) return toast.error('Pilih file terlebih dahulu')
  uploading.value = true
  try {
    const fd = new FormData()
    fd.append('order_id', order.value.id)
    fd.append('amount', order.value.total_amount)
    fd.append('proof', file)
    await paymentApi.uploadManual(fd)
    toast.success('Bukti pembayaran berhasil diupload!')
    await loadOrder()
  } catch (e) {
    toast.error(e.message || 'Gagal upload')
  } finally {
    uploading.value = false
  }
}

const payNow = (snapToken) => {
  if (!window.snap) return toast.error('Midtrans Snap belum siap')
  window.snap.pay(snapToken, {
    onSuccess: () => loadOrder(),
    onPending: () => loadOrder(),
    onError: () => toast.error('Pembayaran gagal'),
    onClose: () => loadOrder(),
  })
}

const changePaymentMethod = async (method) => {
  updatingMethod.value = true
  try {
    const res = await orderApi.updatePaymentMethod(order.value.id, { payment_method: method })
    toast.success('Metode pembayaran diperbarui')
    showChangeMethod.value = false
    await loadOrder()
    
    // If changed to midtrans, optionally trigger snap immediately
    if (method === 'midtrans' && res.data.snap_token) {
      setTimeout(() => payNow(res.data.snap_token), 500)
    }
  } catch (e) {
    toast.error(e.message || 'Gagal mengubah metode')
  } finally {
    updatingMethod.value = false
  }
}

const syncPayment = async (paymentId) => {
  loading.value = true
  try {
    const res = await paymentApi.checkStatus(paymentId)
    toast.success(res.message)
    await loadOrder()
  } catch (e) {
    toast.error(e.message || 'Gagal sinkronisasi')
  } finally {
    loading.value = false
  }
}

let orderSubscription = null
let pollingInterval = null

onMounted(async () => {
  await loadOrder()

  if (order.value) {
    // 1. Realtime Subscription (Best effort)
    orderSubscription = supabase
      .channel('order_detail_updates')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'orders', 
        filter: `id=eq.${order.value.id}` 
      }, () => loadOrder())
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'payments', 
        filter: `order_id=eq.${order.value.id}` 
      }, () => loadOrder())
      .subscribe()

    // 2. Polling Fallback (Every 10 seconds)
    // Ini memastikan data tetap update jika koneksi Realtime terputus atau diblokir
    pollingInterval = setInterval(() => {
      if (order.value?.status !== 'completed' && order.value?.status !== 'cancelled_by_customer' && order.value?.status !== 'cancelled_by_admin') {
        loadOrder()
      }
    }, 10000)
  }

  // Load Midtrans Snap script if it's a midtrans order
  const isMidtrans = order.value?.payments?.some(p => p.method === 'midtrans' && p.status === 'pending')
  if (isMidtrans) {
    const script = document.createElement('script')
    script.src = import.meta.env.VITE_MIDTRANS_SNAP_URL || 'https://app.sandbox.midtrans.com/snap/snap.js'
    script.setAttribute('data-client-key', import.meta.env.VITE_MIDTRANS_CLIENT_KEY)
    document.head.appendChild(script)
  }
})

onUnmounted(() => {
  if (orderSubscription) supabase.removeChannel(orderSubscription)
  if (pollingInterval) clearInterval(pollingInterval)
})
</script>

<style scoped>
.detail-header { flex-wrap: wrap; gap: 1rem; }
.timeline-card { }
.timeline { display: flex; gap: 0; position: relative; }
.timeline::before { content: ''; position: absolute; top: 12px; left: 12px; right: 12px; height: 2px; background: var(--border); z-index: 0; }
.timeline-step { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 0.5rem; position: relative; z-index: 1; }
.tl-dot { width: 24px; height: 24px; border-radius: 50%; border: 2px solid var(--border); background: var(--bg-card); transition: var(--transition); }
.timeline-step.done .tl-dot { background: var(--accent); border-color: var(--accent); }
.timeline-step.current .tl-dot { background: var(--primary); border-color: var(--primary); box-shadow: 0 0 0 4px var(--primary-50); animation: glow 2s infinite; }
.tl-content { text-align: center; }
.tl-label { font-size: 0.72rem; font-weight: 500; color: var(--text-muted); }
.timeline-step.done .tl-label, .timeline-step.current .tl-label { color: var(--text-primary); }
.detail-grid { display: grid; grid-template-columns: 1fr 340px; gap: 1.5rem; align-items: start; }
.detail-left, .detail-right { display: flex; flex-direction: column; }
.order-item-row { display: flex; align-items: center; gap: 1rem; padding: 0.75rem 0; border-bottom: 1px solid var(--border-light); }
.order-item-row:last-child { border-bottom: none; }
.item-img { width: 56px; height: 56px; border-radius: var(--radius-md); object-fit: cover; flex-shrink: 0; }
.item-info { display: flex; flex-direction: column; gap: 0.2rem; }
.cost-row { display: flex; justify-content: space-between; margin-bottom: 0.5rem; align-items: center; }
.action-btns { display: flex; flex-direction: column; gap: 0.75rem; }
@media (max-width: 768px) { .detail-grid { grid-template-columns: 1fr; } .timeline { flex-wrap: wrap; } }
</style>
