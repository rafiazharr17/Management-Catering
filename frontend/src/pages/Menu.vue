<template>
  <div>
    <Navbar />
    <div class="menu-page" style="padding-top: var(--nav-height)">
      <div class="container">
        <!-- Header -->
        <div class="menu-page-header">
          <h1>Menu <span class="text-primary">Katering</span></h1>
          <p>{{ menuStore.pagination.total }} menu tersedia</p>
        </div>

        <div class="menu-layout">
          <!-- Filters Sidebar -->
          <aside class="filter-sidebar">
            <div class="filter-card card card-body">
              <h3 class="filter-title">Filter</h3>
              <div class="form-group">
                <label class="form-label">Cari Menu</label>
                <input v-model="search" type="text" class="form-input" placeholder="Cari..." @input="debouncedSearch" />
              </div>
              <div class="form-group mt-2">
                <label class="form-label">Kategori</label>
                <div class="cat-filters">
                  <button class="cat-filter-btn" :class="{ active: !selectedCategory }" @click="selectCategory('')">Semua</button>
                  <button v-for="cat in menuStore.categories" :key="cat.id"
                    class="cat-filter-btn" :class="{ active: selectedCategory === cat.id }"
                    @click="selectCategory(cat.id)">{{ cat.name }}</button>
                </div>
              </div>
              <div class="form-group mt-2">
                <label class="form-label">Urutkan</label>
                <select v-model="sortBy" class="form-select" @change="applyFilters">
                  <option value="name-asc">Nama A-Z</option>
                  <option value="name-desc">Nama Z-A</option>
                  <option value="price-asc">Harga Terendah</option>
                  <option value="price-desc">Harga Tertinggi</option>
                </select>
              </div>
            </div>
          </aside>

          <!-- Menu Grid -->
          <div class="menu-main">
            <div v-if="menuStore.loading" class="grid grid-auto">
              <div v-for="i in 6" :key="i" class="skeleton" style="height:340px;border-radius:var(--radius-lg)"></div>
            </div>
            <div v-else-if="!menuStore.menus.length" class="empty-state">
              <p style="font-size:3rem">🍽️</p>
              <h3>Menu tidak ditemukan</h3>
              <p>Coba ubah filter atau kata kunci pencarian</p>
            </div>
            <div v-else class="grid grid-auto stagger">
              <MenuCard v-for="menu in menuStore.menus" :key="menu.id" :menu="menu" />
            </div>

            <!-- Pagination -->
            <div v-if="menuStore.pagination.totalPages > 1" class="pagination">
              <button class="btn btn-secondary btn-sm" :disabled="menuStore.pagination.page === 1" @click="changePage(menuStore.pagination.page - 1)">← Prev</button>
              <span class="page-info text-muted text-sm">{{ menuStore.pagination.page }} / {{ menuStore.pagination.totalPages }}</span>
              <button class="btn btn-secondary btn-sm" :disabled="menuStore.pagination.page >= menuStore.pagination.totalPages" @click="changePage(menuStore.pagination.page + 1)">Next →</button>
            </div>
          </div>
        </div>
      </div>
    </div>
    <Footer />
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Navbar from '@/components/common/Navbar.vue'
import Footer from '@/components/common/Footer.vue'
import MenuCard from '@/components/menu/MenuCard.vue'
import { useMenuStore } from '@/stores/menu.store'

const route = useRoute()
const router = useRouter()
const menuStore = useMenuStore()

const search = ref('')
const selectedCategory = ref(route.query.category_id || '')
const sortBy = ref('name-asc')
let searchTimer = null

const debouncedSearch = () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(applyFilters, 400)
}

const selectCategory = (id) => {
  selectedCategory.value = id
  applyFilters()
}

const applyFilters = () => {
  const [sort, order] = sortBy.value.split('-')
  menuStore.setFilter('search', search.value)
  menuStore.setFilter('category_id', selectedCategory.value)
  menuStore.setFilter('sort', sort)
  menuStore.setFilter('order', order)
  menuStore.fetchMenus()
}

const changePage = (page) => {
  menuStore.setPage(page)
  menuStore.fetchMenus()
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

onMounted(async () => {
  await menuStore.fetchCategories()
  applyFilters()
})
</script>

<style scoped>
.menu-page { min-height: 100vh; padding-bottom: 4rem; }
.menu-page-header { padding: 2.5rem 0 1.5rem; }
.menu-page-header h1 { margin-bottom: 0.25rem; }
.menu-layout { display: grid; grid-template-columns: 260px 1fr; gap: 2rem; align-items: start; }
.filter-sidebar { position: sticky; top: calc(var(--nav-height) + 1rem); }
.filter-title { font-size: 1rem; font-weight: 700; margin-bottom: 1.25rem; }
.cat-filters { display: flex; flex-direction: column; gap: 0.4rem; }
.cat-filter-btn { padding: 0.5rem 0.875rem; border-radius: var(--radius-sm); background: none; border: 1px solid var(--border); color: var(--text-secondary); font-size: 0.875rem; cursor: pointer; text-align: left; transition: var(--transition); }
.cat-filter-btn:hover, .cat-filter-btn.active { background: var(--primary-50); border-color: var(--border-accent); color: var(--primary); font-weight: 600; }
.empty-state { text-align: center; padding: 4rem 2rem; }
.empty-state h3 { margin: 1rem 0 0.5rem; }
.pagination { display: flex; align-items: center; justify-content: center; gap: 1rem; margin-top: 3rem; }
.page-info { min-width: 80px; text-align: center; }
@media (max-width: 768px) { .menu-layout { grid-template-columns: 1fr; } .filter-sidebar { position: static; } }
</style>
