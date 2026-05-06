<template>
  <Modal v-model="show" title="Batalkan Pesanan">
    <div class="cancel-modal">
      <div class="warning-box">
        <span class="warning-icon">⚠️</span>
        <div>
          <p class="font-semibold">Yakin ingin membatalkan pesanan ini?</p>
          <p class="text-sm text-muted mt-1">
            Pesanan <strong>{{ order?.order_number }}</strong> akan dibatalkan.
            <span v-if="hasPayment"> Karena sudah ada pembayaran, status akan berubah menjadi <strong>Refund Pending</strong>.</span>
          </p>
        </div>
      </div>

      <div class="form-group mt-3">
        <label class="form-label">Alasan Pembatalan <span class="text-danger">*</span></label>
        <textarea
          v-model="reason"
          class="form-textarea"
          rows="4"
          placeholder="Tulis alasan pembatalan (min. 5 karakter)..."
          :class="{ error: showError && reason.length < 5 }"
        ></textarea>
        <p v-if="showError && reason.length < 5" class="form-error">Alasan minimal 5 karakter</p>
      </div>
    </div>

    <template #footer>
      <button class="btn btn-ghost" @click="show = false">Tidak, Kembali</button>
      <button class="btn btn-danger" :disabled="loading" @click="handleCancel">
        <span v-if="loading">⏳ Memproses...</span>
        <span v-else>Ya, Batalkan Pesanan</span>
      </button>
    </template>
  </Modal>
</template>

<script setup>
import { ref, computed } from 'vue'
import Modal from '@/components/common/Modal.vue'
import { useOrderStore } from '@/stores/order.store'
import { useToast } from '@/composables/useToast'

const props = defineProps({ order: Object })
const emit = defineEmits(['cancelled'])

const show = defineModel()
const order = useOrderStore()
const toast = useToast()

const reason = ref('')
const loading = ref(false)
const showError = ref(false)

const hasPayment = computed(() =>
  props.order?.payments?.some((p) => ['verified', 'pending'].includes(p.status))
)

const handleCancel = async () => {
  showError.value = true
  if (reason.value.trim().length < 5) return
  loading.value = true
  try {
    await order.cancelOrder(props.order.id, reason.value.trim())
    toast.success('Pesanan berhasil dibatalkan')
    show.value = false
    reason.value = ''
    showError.value = false
    emit('cancelled')
  } catch (e) {
    toast.error(e.message || 'Gagal membatalkan pesanan')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.warning-box { display: flex; gap: 1rem; padding: 1rem; background: rgba(252, 129, 129, 0.1); border: 1px solid rgba(252, 129, 129, 0.3); border-radius: var(--radius-md); }
.warning-icon { font-size: 1.5rem; flex-shrink: 0; }
</style>
