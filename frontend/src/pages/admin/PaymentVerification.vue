<template>
  <div>
    <div class="flex-between mb-3">
      <h2>Verifikasi Pembayaran</h2>
      <select v-model="statusFilter" class="form-select" style="width:160px" @change="load">
        <option value="">Semua</option>
        <option value="pending">Menunggu</option>
        <option value="verified">Terverifikasi</option>
        <option value="rejected">Ditolak</option>
        <option value="refunded">Refund</option>
      </select>
    </div>

    <div class="card overflow-hidden">
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr><th>ID Pembayaran</th><th>Pesanan</th><th>Customer</th><th>Jumlah</th><th>Metode</th><th>Status</th><th>Aksi</th></tr>
          </thead>
          <tbody>
            <tr v-if="loading"><td colspan="7" class="text-center" style="padding:3rem">⏳</td></tr>
            <tr v-else-if="!payments.length"><td colspan="7" class="text-center text-muted" style="padding:2rem">Tidak ada data</td></tr>
            <tr v-for="p in payments" :key="p.id">
              <td class="text-xs text-muted">{{ p.id.slice(0, 8) }}...</td>
              <td><p class="text-sm font-semibold">{{ p.orders?.order_number }}</p></td>
              <td class="text-sm">{{ p.orders?.profiles?.full_name || '-' }}</td>
              <td class="price text-sm">Rp {{ fmt(p.amount) }}</td>
              <td><span class="badge badge-processing text-xs">{{ p.method === 'midtrans' ? 'Midtrans' : 'Transfer' }}</span></td>
              <td>
                <span class="badge text-xs" :class="payBadge(p.status)">{{ p.status }}</span>
              </td>
              <td>
                <div class="flex gap-1">
                  <!-- Manual proof button -->
                  <button v-if="p.proof_url" class="btn btn-ghost btn-sm" @click="viewProof(p.proof_url)">📎 Bukti</button>
                  
                  <!-- Actions: Only for manual_transfer or if you really want to override Midtrans -->
                  <template v-if="p.status === 'pending'">
                    <template v-if="p.method === 'manual_transfer'">
                      <button class="btn btn-primary btn-sm" @click="verify(p, 'verify')">✅ Verifikasi</button>
                      <button class="btn btn-danger btn-sm" @click="openReject(p)">❌ Tolak</button>
                    </template>
                    <template v-else>
                      <button class="btn btn-secondary btn-sm" :disabled="saving" @click="syncStatus(p)">
                        🔄 Cek Status
                      </button>
                    </template>
                  </template>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="table-footer flex-between">
        <p class="text-sm text-muted">{{ pagination.total }} pembayaran</p>
        <div class="flex gap-1">
          <button class="btn btn-ghost btn-sm" :disabled="pagination.page === 1" @click="changePage(pagination.page - 1)">←</button>
          <span class="text-sm">{{ pagination.page }}/{{ Math.max(1, Math.ceil(pagination.total / pagination.limit)) }}</span>
          <button class="btn btn-ghost btn-sm" :disabled="pagination.page >= Math.ceil(pagination.total / pagination.limit)" @click="changePage(pagination.page + 1)">→</button>
        </div>
      </div>
    </div>

    <!-- Proof Viewer -->
    <Modal v-model="showProof" title="Bukti Pembayaran">
      <img :src="proofUrl" style="width:100%;border-radius:var(--radius-md)" />
    </Modal>

    <!-- Reject Modal -->
    <Modal v-model="showReject" title="Tolak Pembayaran">
      <div class="form-group">
        <label class="form-label">Alasan Penolakan</label>
        <textarea v-model="rejectReason" class="form-textarea" rows="3" placeholder="Tuliskan alasan..."></textarea>
      </div>
      <template #footer>
        <button class="btn btn-ghost" @click="showReject = false">Batal</button>
        <button class="btn btn-danger" :disabled="saving" @click="confirmReject">{{ saving ? '⏳' : '❌ Tolak' }}</button>
      </template>
    </Modal>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import Modal from '@/components/common/Modal.vue'
import { paymentApi } from '@/services/api'
import { useToast } from '@/composables/useToast'

const toast = useToast()
const payments = ref([])
const loading = ref(true)
const saving = ref(false)
const statusFilter = ref('')
const pagination = ref({ page: 1, limit: 15, total: 0, totalPages: 1 })
const showProof = ref(false)
const showReject = ref(false)
const proofUrl = ref('')
const rejectReason = ref('')
const selectedPayment = ref(null)

const fmt = (p) => parseFloat(p || 0).toLocaleString('id-ID')
const payBadge = (s) => ({ pending: 'badge-pending', verified: 'badge-completed', rejected: 'badge-cancelled', refunded: 'badge-processing' }[s] || 'badge-pending')
const changePage = (p) => { pagination.value.page = p; load() }

const load = async () => {
  loading.value = true
  try {
    const res = await paymentApi.getAll({ status: statusFilter.value, page: pagination.value.page, limit: pagination.value.limit })
    payments.value = res.data; pagination.value = res.pagination
  } finally { loading.value = false }
}

const viewProof = (url) => { proofUrl.value = url; showProof.value = true }
const openReject = (p) => { selectedPayment.value = p; rejectReason.value = ''; showReject.value = true }

const verify = async (p, action) => {
  saving.value = true
  try {
    await paymentApi.verify(p.id, { action, notes: '' })
    toast.success('Pembayaran diverifikasi'); load()
  } catch (e) { toast.error(e.message || 'Gagal') } finally { saving.value = false }
}

const confirmReject = async () => {
  saving.value = true
  try {
    await paymentApi.verify(selectedPayment.value.id, { action: 'reject', notes: rejectReason.value })
    toast.success('Pembayaran ditolak'); showReject.value = false; load()
  } catch (e) { toast.error(e.message || 'Gagal') } finally { saving.value = false }
}

const syncStatus = async (p) => {
  saving.value = true
  try {
    const res = await paymentApi.checkStatus(p.id)
    toast.success(res.message)
    load()
  } catch (e) {
    toast.error(e.message || 'Gagal sinkronisasi')
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.table-wrap { overflow-x: auto; }
.data-table { width: 100%; border-collapse: collapse; }
.data-table th { padding: 0.875rem 1.25rem; text-align: left; font-size: 0.75rem; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.06em; background: var(--bg-elevated); border-bottom: 1px solid var(--border); white-space: nowrap; }
.data-table td { padding: 0.875rem 1.25rem; border-bottom: 1px solid var(--border-light); vertical-align: middle; }
.data-table tr:hover td { background: var(--bg-elevated); }
.data-table tr:last-child td { border-bottom: none; }
.table-footer { padding: 1rem 1.25rem; border-top: 1px solid var(--border); }
</style>
