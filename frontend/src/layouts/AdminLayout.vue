<template>
  <div class="admin-layout">
    <AdminSidebar />
    <div class="admin-main" :style="{ marginLeft: ui.isSidebarCollapsed ? '80px' : '260px' }">
      <header class="admin-header">
        <div class="admin-header-left">
          <h2 class="admin-page-title">{{ pageTitle }}</h2>
        </div>
        <div class="admin-header-right">
          <div class="admin-user">
            <span class="text-sm text-muted hide-mobile">{{ auth.user?.full_name }}</span>
            <div class="admin-avatar">{{ initials }}</div>
          </div>
        </div>
      </header>
      <main class="admin-content">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import { useUIStore } from '@/stores/ui.store'
import AdminSidebar from '@/components/admin/AdminSidebar.vue'

const auth = useAuthStore()
const ui = useUIStore()
const route = useRoute()

const titles = {
  AdminDashboard: 'Dashboard',
  AdminMenus: 'Manajemen Menu',
  AdminCategories: 'Manajemen Kategori',
  AdminOrders: 'Manajemen Pesanan',
  AdminPayments: 'Verifikasi Pembayaran',
  AdminCustomers: 'Data Customer',
  AdminPromos: 'Promo & Diskon',
}

const pageTitle = computed(() => titles[route.name] || 'Admin Panel')
const initials = computed(() => {
  const name = auth.user?.full_name || ''
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
})
</script>

<style scoped>
.admin-layout { display: flex; min-height: 100vh; background: var(--bg-primary); }
.admin-main { flex: 1; margin-left: 260px; display: flex; flex-direction: column; transition: margin-left 0.3s; }
.admin-header { height: var(--nav-height); background: var(--bg-secondary); border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; padding: 0 2rem; position: sticky; top: 0; z-index: 40; }
.admin-page-title { font-size: 1.2rem; font-weight: 700; }
.admin-header-right { display: flex; align-items: center; gap: 1rem; }
.admin-user { display: flex; align-items: center; gap: 0.75rem; }
.admin-avatar { width: 36px; height: 36px; border-radius: 50%; background: var(--gradient-primary); color: white; display: flex; align-items: center; justify-content: center; font-size: 0.8rem; font-weight: 700; }
.admin-content { flex: 1; padding: 2rem; overflow-y: auto; }
@media (max-width: 1024px) { .admin-main { margin-left: 72px; } }
@media (max-width: 768px) { .admin-main { margin-left: 0; } }
</style>
