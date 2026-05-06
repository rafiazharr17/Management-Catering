<template>
  <div>
    <div class="page-header flex-between mb-3">
      <h2>Manajemen Menu</h2>
      <button class="btn btn-primary" @click="openCreate">+ Tambah Menu</button>
    </div>

    <!-- Filters -->
    <div class="filters-bar card card-body mb-3">
      <input v-model="search" type="text" class="form-input" style="flex:1;max-width:280px" placeholder="Cari menu..." @input="debounceSearch" />
      <select v-model="categoryFilter" class="form-select" style="width:160px" @change="load">
        <option value="">Semua Kategori</option>
        <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
      </select>
      <select v-model="statusFilter" class="form-select" style="width:140px" @change="load">
        <option value="">Semua Status</option>
        <option value="available">Tersedia</option>
        <option value="unavailable">Habis</option>
        <option value="draft">Draft</option>
      </select>
    </div>

    <!-- Grid -->
    <div v-if="loading" class="grid grid-4"><div v-for="i in 8" :key="i" class="skeleton" style="height:280px;border-radius:var(--radius-lg)"></div></div>
    <div v-else class="grid grid-4">
      <div v-for="menu in menus" :key="menu.id" class="menu-admin-card card">
        <div class="menu-img-wrap">
          <img :src="menu.image_url || '/placeholder-food.jpg'" :alt="menu.name" />
          <div class="menu-overlay">
            <button class="btn btn-secondary btn-sm" @click="openEdit(menu)">✏️ Edit</button>
            <button class="btn btn-danger btn-sm" @click="deleteMenu(menu)">🗑️</button>
          </div>
        </div>
        <div style="padding:1rem">
          <div class="flex-between mb-1">
            <span class="badge text-xs" :class="statusBadge(menu.status)">{{ menu.status }}</span>
            <span v-if="menu.is_featured" class="badge badge-pending text-xs">⭐</span>
          </div>
          <p class="font-semibold text-sm">{{ menu.name }}</p>
          <p class="text-xs text-muted">{{ menu.categories?.name || 'Tanpa Kategori' }}</p>
          <p class="price text-sm mt-1">Rp {{ fmt(menu.price) }}</p>
        </div>
      </div>
    </div>

    <!-- Pagination -->
    <div class="flex-between mt-3">
      <p class="text-sm text-muted">{{ pagination.total }} menu</p>
      <div class="flex gap-1">
        <button class="btn btn-ghost btn-sm" :disabled="pagination.page === 1" @click="changePage(pagination.page - 1)">←</button>
        <span class="text-sm">{{ pagination.page }}/{{ pagination.totalPages }}</span>
        <button class="btn btn-ghost btn-sm" :disabled="pagination.page >= pagination.totalPages" @click="changePage(pagination.page + 1)">→</button>
      </div>
    </div>

    <!-- Menu Form Modal -->
    <Modal v-model="showForm" :title="editingMenu ? 'Edit Menu' : 'Tambah Menu'" maxWidth="600px">
      <form @submit.prevent="saveMenu" class="form-cols">
        <div class="form-group">
          <label class="form-label">Nama Menu *</label>
          <input v-model="form.name" type="text" class="form-input" required />
        </div>
        <div class="form-group">
          <label class="form-label">Kategori</label>
          <select v-model="form.category_id" class="form-select">
            <option value="">Tanpa Kategori</option>
            <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Harga *</label>
          <input v-model="form.price" type="number" class="form-input" min="0" required />
        </div>
        <div class="form-group">
          <label class="form-label">Min. Order</label>
          <input v-model="form.min_order" type="number" class="form-input" min="1" />
        </div>
        <div class="form-group">
          <label class="form-label">Status</label>
          <select v-model="form.status" class="form-select">
            <option value="available">Tersedia</option>
            <option value="unavailable">Habis</option>
            <option value="draft">Draft</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Deskripsi</label>
          <textarea v-model="form.description" class="form-textarea" rows="3"></textarea>
        </div>
        <div class="form-group">
          <label class="form-label">Foto Menu</label>
          <input type="file" ref="imageInput" accept="image/*" class="form-input" />
          <img v-if="editingMenu?.image_url" :src="editingMenu.image_url" style="width:80px;height:60px;object-fit:cover;border-radius:var(--radius-sm);margin-top:0.5rem" />
        </div>
        <div class="form-group">
          <label style="display:flex;align-items:center;gap:0.5rem;cursor:pointer">
            <input type="checkbox" v-model="form.is_featured" />
            <span class="text-sm">Tampilkan sebagai unggulan</span>
          </label>
        </div>
      </form>
      <template #footer>
        <button class="btn btn-ghost" @click="showForm = false">Batal</button>
        <button class="btn btn-primary" :disabled="saving" @click="saveMenu">{{ saving ? '⏳' : '💾 Simpan' }}</button>
      </template>
    </Modal>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import Modal from '@/components/common/Modal.vue'
import { menuApi, categoryApi } from '@/services/api'
import { useToast } from '@/composables/useToast'

const toast = useToast()
const menus = ref([])
const categories = ref([])
const loading = ref(true)
const saving = ref(false)
const search = ref('')
const categoryFilter = ref('')
const statusFilter = ref('')
const pagination = ref({ page: 1, limit: 12, total: 0, totalPages: 1 })
const showForm = ref(false)
const editingMenu = ref(null)
const imageInput = ref(null)
let searchTimer = null

const form = ref({ name: '', category_id: '', price: '', min_order: 1, status: 'available', description: '', is_featured: false })

const fmt = (p) => parseFloat(p || 0).toLocaleString('id-ID')
const statusBadge = (s) => ({ available: 'badge-completed', unavailable: 'badge-cancelled', draft: 'badge-pending' }[s])
const debounceSearch = () => { clearTimeout(searchTimer); searchTimer = setTimeout(load, 400) }
const changePage = (p) => { pagination.value.page = p; load() }

const load = async () => {
  loading.value = true
  try {
    const res = await menuApi.getAll({ search: search.value, category_id: categoryFilter.value, status: statusFilter.value || undefined, page: pagination.value.page, limit: pagination.value.limit })
    menus.value = res.data; pagination.value = res.pagination
  } finally { loading.value = false }
}

const openCreate = () => {
  editingMenu.value = null
  form.value = { name: '', category_id: '', price: '', min_order: 1, status: 'available', description: '', is_featured: false }
  showForm.value = true
}

const openEdit = (menu) => {
  editingMenu.value = menu
  form.value = { name: menu.name, category_id: menu.category_id || '', price: menu.price, min_order: menu.min_order, status: menu.status, description: menu.description || '', is_featured: menu.is_featured }
  showForm.value = true
}

const saveMenu = async () => {
  saving.value = true
  try {
    const fd = new FormData()
    Object.entries(form.value).forEach(([k, v]) => fd.append(k, v))
    if (imageInput.value?.files?.[0]) fd.append('image', imageInput.value.files[0])
    if (editingMenu.value) await menuApi.update(editingMenu.value.id, fd)
    else await menuApi.create(fd)
    toast.success(editingMenu.value ? 'Menu diperbarui' : 'Menu ditambahkan')
    showForm.value = false; load()
  } catch (e) { toast.error(e.message || 'Gagal') } finally { saving.value = false }
}

const deleteMenu = async (menu) => {
  if (!confirm(`Hapus menu "${menu.name}"?`)) return
  try { await menuApi.delete(menu.id); toast.success('Menu dihapus'); load() }
  catch (e) { toast.error(e.message || 'Gagal') }
}

onMounted(async () => {
  const cats = await categoryApi.getAll(); categories.value = cats.data
  load()
})
</script>

<style scoped>
.filters-bar { display: flex; gap: 0.75rem; flex-wrap: wrap; align-items: center; }
.menu-admin-card { overflow: hidden; transition: var(--transition); }
.menu-admin-card:hover { transform: translateY(-3px); border-color: var(--border-accent); }
.menu-img-wrap { position: relative; aspect-ratio: 4/3; overflow: hidden; }
.menu-img-wrap img { width: 100%; height: 100%; object-fit: cover; transition: 0.4s; }
.menu-admin-card:hover .menu-img-wrap img { transform: scale(1.06); }
.menu-overlay { position: absolute; inset: 0; background: rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center; gap: 0.5rem; opacity: 0; transition: var(--transition); }
.menu-admin-card:hover .menu-overlay { opacity: 1; }
.form-cols { display: flex; flex-direction: column; gap: 1rem; }
</style>
