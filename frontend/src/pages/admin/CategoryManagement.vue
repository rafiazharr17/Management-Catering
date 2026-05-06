<template>
  <div>
    <div class="flex-between mb-3">
      <h2>Manajemen Kategori</h2>
      <button class="btn btn-primary" @click="openCreate">+ Tambah Kategori</button>
    </div>
    <div class="grid grid-3">
      <div v-if="loading"><div v-for="i in 3" :key="i" class="skeleton" style="height:160px;border-radius:var(--radius-lg)"></div></div>
      <div v-for="cat in categories" :key="cat.id" class="cat-admin-card card card-body">
        <div class="cat-img-wrap">
          <img v-if="cat.image_url" :src="cat.image_url" :alt="cat.name" />
          <span v-else style="font-size:2.5rem">🏷️</span>
        </div>
        <div class="flex-1">
          <h3 class="text-sm font-semibold">{{ cat.name }}</h3>
          <p class="text-xs text-muted">{{ cat.description }}</p>
          <span class="badge mt-1" :class="cat.is_active ? 'badge-completed' : 'badge-cancelled'">{{ cat.is_active ? 'Aktif' : 'Nonaktif' }}</span>
        </div>
        <div class="flex gap-1 mt-2">
          <button class="btn btn-secondary btn-sm flex-1" @click="openEdit(cat)">✏️ Edit</button>
          <button class="btn btn-danger btn-sm btn-icon" @click="deleteCategory(cat)">🗑️</button>
        </div>
      </div>
    </div>

    <Modal v-model="showForm" :title="editing ? 'Edit Kategori' : 'Tambah Kategori'">
      <form class="form-cols">
        <div class="form-group"><label class="form-label">Nama *</label><input v-model="form.name" class="form-input" required /></div>
        <div class="form-group"><label class="form-label">Deskripsi</label><textarea v-model="form.description" class="form-textarea" rows="2"></textarea></div>
        <div class="form-group"><label class="form-label">Foto</label><input type="file" ref="imgRef" accept="image/*" class="form-input" /></div>
        <div class="form-group"><label style="display:flex;align-items:center;gap:0.5rem;cursor:pointer"><input type="checkbox" v-model="form.is_active" /><span class="text-sm">Aktif</span></label></div>
      </form>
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
import { categoryApi } from '@/services/api'
import { useToast } from '@/composables/useToast'

const toast = useToast()
const categories = ref([])
const loading = ref(true)
const saving = ref(false)
const showForm = ref(false)
const editing = ref(null)
const imgRef = ref(null)
const form = ref({ name: '', description: '', is_active: true })

const load = async () => { loading.value = true; const r = await categoryApi.getAll(); categories.value = r.data; loading.value = false }
const openCreate = () => { editing.value = null; form.value = { name: '', description: '', is_active: true }; showForm.value = true }
const openEdit = (c) => { editing.value = c; form.value = { name: c.name, description: c.description || '', is_active: c.is_active }; showForm.value = true }

const save = async () => {
  saving.value = true
  try {
    const fd = new FormData()
    Object.entries(form.value).forEach(([k, v]) => fd.append(k, v))
    if (imgRef.value?.files?.[0]) fd.append('image', imgRef.value.files[0])
    if (editing.value) await categoryApi.update(editing.value.id, fd)
    else await categoryApi.create(fd)
    toast.success(editing.value ? 'Kategori diperbarui' : 'Kategori ditambahkan')
    showForm.value = false; load()
  } catch (e) { toast.error(e.message || 'Gagal') } finally { saving.value = false }
}

const deleteCategory = async (c) => {
  if (!confirm(`Hapus kategori "${c.name}"?`)) return
  try { await categoryApi.delete(c.id); toast.success('Dihapus'); load() }
  catch (e) { toast.error(e.message || 'Gagal') }
}

onMounted(load)
</script>

<style scoped>
.cat-admin-card { display: flex; flex-direction: column; gap: 0.5rem; }
.cat-img-wrap { width: 60px; height: 60px; border-radius: 50%; overflow: hidden; background: var(--bg-elevated); display: flex; align-items: center; justify-content: center; }
.cat-img-wrap img { width: 100%; height: 100%; object-fit: cover; }
.form-cols { display: flex; flex-direction: column; gap: 1rem; }
</style>
