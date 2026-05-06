<template>
  <div>
    <div class="flex-between mb-3">
      <h2>Promo & Diskon</h2>
      <button class="btn btn-primary" @click="openCreate">+ Tambah Promo</button>
    </div>
    <div class="card overflow-hidden">
      <table class="data-table">
        <thead><tr><th>Kode</th><th>Tipe Diskon</th><th>Nilai</th><th>Min. Order</th><th>Berlaku</th><th>Status</th><th>Aksi</th></tr></thead>
        <tbody>
          <tr v-if="loading"><td colspan="7" class="text-center" style="padding:3rem">⏳</td></tr>
          <tr v-for="p in promos" :key="p.id">
            <td><code class="promo-code">{{ p.code }}</code></td>
            <td class="text-sm">{{ p.discount_type === 'percentage' ? 'Persentase' : 'Fixed' }}</td>
            <td class="text-sm price">{{ p.discount_type === 'percentage' ? p.discount_value + '%' : 'Rp ' + fmt(p.discount_value) }}</td>
            <td class="text-sm">Rp {{ fmt(p.min_order) }}</td>
            <td class="text-xs text-muted">{{ fmtDate(p.valid_from) }} – {{ fmtDate(p.valid_until) }}</td>
            <td><span class="badge" :class="p.is_active ? 'badge-completed' : 'badge-cancelled'">{{ p.is_active ? 'Aktif' : 'Nonaktif' }}</span></td>
            <td>
              <div class="flex gap-1">
                <button class="btn btn-secondary btn-sm" @click="openEdit(p)">✏️</button>
                <button class="btn btn-danger btn-sm btn-icon" @click="deletePromo(p)">🗑️</button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <Modal v-model="showForm" :title="editing ? 'Edit Promo' : 'Tambah Promo'">
      <div class="form-cols">
        <div class="form-group"><label class="form-label">Kode Promo *</label><input v-model="form.code" class="form-input" style="text-transform:uppercase" required /></div>
        <div class="form-group"><label class="form-label">Deskripsi</label><input v-model="form.description" class="form-input" /></div>
        <div class="form-group"><label class="form-label">Tipe Diskon</label>
          <select v-model="form.discount_type" class="form-select"><option value="percentage">Persentase (%)</option><option value="fixed">Fixed (Rp)</option></select>
        </div>
        <div class="form-group"><label class="form-label">Nilai Diskon</label><input v-model="form.discount_value" type="number" class="form-input" min="0" /></div>
        <div class="form-group"><label class="form-label">Min. Order (Rp)</label><input v-model="form.min_order" type="number" class="form-input" min="0" /></div>
        <div class="form-group"><label class="form-label">Maks. Penggunaan</label><input v-model="form.max_uses" type="number" class="form-input" /></div>
        <div class="form-group"><label class="form-label">Berlaku Dari</label><input v-model="form.valid_from" type="datetime-local" class="form-input" /></div>
        <div class="form-group"><label class="form-label">Berlaku Hingga</label><input v-model="form.valid_until" type="datetime-local" class="form-input" /></div>
        <div class="form-group"><label style="display:flex;align-items:center;gap:0.5rem;cursor:pointer"><input type="checkbox" v-model="form.is_active" /><span class="text-sm">Aktif</span></label></div>
      </div>
      <template #footer>
        <button class="btn btn-ghost" @click="showForm = false">Batal</button>
        <button class="btn btn-primary" :disabled="saving" @click="save">{{ saving ? '⏳' : '💾 Simpan' }}</button>
      </template>
    </Modal>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import Modal from '@/components/common/Modal.vue'
import { promoApi } from '@/services/api'
import { useToast } from '@/composables/useToast'

const toast = useToast()
const promos = ref([])
const loading = ref(true)
const saving = ref(false)
const showForm = ref(false)
const editing = ref(null)
const fmt = (p) => parseFloat(p || 0).toLocaleString('id-ID')
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('id-ID') : '-'

const form = ref({ code: '', description: '', discount_type: 'percentage', discount_value: 0, min_order: 0, max_uses: null, valid_from: '', valid_until: '', is_active: true })

const load = async () => { loading.value = true; const r = await promoApi.getAll(); promos.value = r.data; loading.value = false }
const openCreate = () => { editing.value = null; form.value = { code: '', description: '', discount_type: 'percentage', discount_value: 0, min_order: 0, max_uses: null, valid_from: '', valid_until: '', is_active: true }; showForm.value = true }
const openEdit = (p) => { editing.value = p; form.value = { ...p, valid_from: p.valid_from?.slice(0, 16), valid_until: p.valid_until?.slice(0, 16) }; showForm.value = true }

const save = async () => {
  saving.value = true
  try {
    if (editing.value) await promoApi.update(editing.value.id, form.value)
    else await promoApi.create(form.value)
    toast.success(editing.value ? 'Promo diperbarui' : 'Promo ditambahkan')
    showForm.value = false; load()
  } catch (e) { toast.error(e.message || 'Gagal') } finally { saving.value = false }
}

const deletePromo = async (p) => {
  if (!confirm(`Hapus promo "${p.code}"?`)) return
  try { await promoApi.delete(p.id); toast.success('Dihapus'); load() }
  catch (e) { toast.error(e.message || 'Gagal') }
}

onMounted(load)
</script>

<style scoped>
.data-table { width: 100%; border-collapse: collapse; }
.data-table th { padding: 0.875rem 1.25rem; text-align: left; font-size: 0.75rem; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.06em; background: var(--bg-elevated); border-bottom: 1px solid var(--border); }
.data-table td { padding: 0.875rem 1.25rem; border-bottom: 1px solid var(--border-light); vertical-align: middle; }
.data-table tr:hover td { background: var(--bg-elevated); }
.data-table tr:last-child td { border-bottom: none; }
.promo-code { background: var(--primary-50); border: 1px solid var(--border-accent); border-radius: var(--radius-sm); padding: 0.2rem 0.6rem; font-size: 0.875rem; font-weight: 700; color: var(--primary); }
.form-cols { display: flex; flex-direction: column; gap: 1rem; }
</style>
