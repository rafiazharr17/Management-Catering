<template>
  <aside class="sidebar" :class="{ collapsed: ui.isSidebarCollapsed }">
    <div class="sidebar-logo">
      <RouterLink to="/" class="logo-link">
        <div class="logo-icon-wrapper">
          <IconPlate />
        </div>
        <span class="logo-text font-display">CateringPro</span>
      </RouterLink>
      <button class="collapse-btn" @click="ui.toggleSidebar">
        <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
          <path d="M15 18l-6-6 6-6"/>
        </svg>
      </button>
    </div>

    <nav class="sidebar-nav">
      <RouterLink v-for="item in navItems" :key="item.to" :to="item.to" class="sidebar-link" :title="item.label">
        <div class="sidebar-icon">
          <component :is="item.iconComp" />
        </div>
        <span class="sidebar-label">{{ item.label }}</span>
        <span v-if="item.badge" class="sidebar-badge">{{ item.badge }}</span>
      </RouterLink>
    </nav>

    <div class="sidebar-footer">
      <RouterLink to="/" class="sidebar-link footer-link">
        <div class="sidebar-icon">
          <IconWorld />
        </div>
        <span class="sidebar-label">Lihat Website</span>
      </RouterLink>
      <button class="sidebar-link logout footer-link" @click="handleLogout">
        <div class="sidebar-icon">
          <IconLogout />
        </div>
        <span class="sidebar-label">Keluar</span>
      </button>
    </div>
  </aside>
</template>

<script setup>
import { h } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import { useUIStore } from '@/stores/ui.store'

// SVG Icons
const IconPlate = () => h('svg', { width: 24, height: 24, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, viewBox: '0 0 24 24' }, [h('path', { d: 'M12 2v20m0-20c-4.418 0-8 3.582-8 8s3.582 8 8 8 8-3.582 8-8-3.582-8-8-8zM4 12h16' })])
const IconDash = () => h('svg', { width: 20, height: 20, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, viewBox: '0 0 24 24' }, [h('path', { d: 'M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z' })])
const IconBox = () => h('svg', { width: 20, height: 20, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, viewBox: '0 0 24 24' }, [h('path', { d: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4' })])
const IconCard = () => h('svg', { width: 20, height: 20, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, viewBox: '0 0 24 24' }, [h('path', { d: 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z' })])
const IconTag = () => h('svg', { width: 20, height: 20, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, viewBox: '0 0 24 24' }, [h('path', { d: 'M7 7h.01M13.414 2.086a2 2 0 012.828 0L21.914 7.757a2 2 0 010 2.828l-7.757 7.757a2 2 0 01-2.828 0L3.586 10.586a2 2 0 010-2.828l7.757-7.757z' })])
const IconUsers = () => h('svg', { width: 20, height: 20, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, viewBox: '0 0 24 24' }, [h('path', { d: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z' })])
const IconGift = () => h('svg', { width: 20, height: 20, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, viewBox: '0 0 24 24' }, [h('path', { d: 'M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V6a2 2 0 10-2 2h2zm0 0h4l1 7H7l1-7h4z' })])
const IconWorld = () => h('svg', { width: 20, height: 20, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, viewBox: '0 0 24 24' }, [h('path', { d: 'M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9' })])
const IconLogout = () => h('svg', { width: 20, height: 20, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, viewBox: '0 0 24 24' }, [h('path', { d: 'M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1' })])

const router = useRouter()
const auth = useAuthStore()
const ui = useUIStore()

const navItems = [
  { to: '/admin', iconComp: IconDash, label: 'Dashboard' },
  { to: '/admin/orders', iconComp: IconBox, label: 'Pesanan' },
  { to: '/admin/payments', iconComp: IconCard, label: 'Pembayaran' },
  { to: '/admin/menus', iconComp: IconPlate, label: 'Menu' },
  { to: '/admin/categories', iconComp: IconTag, label: 'Kategori' },
  { to: '/admin/customers', iconComp: IconUsers, label: 'Customer' },
  { to: '/admin/promos', iconComp: IconGift, label: 'Promo' },
]

const handleLogout = async () => {
  await auth.logout()
  router.push('/login')
}
</script>

<style scoped>
.sidebar { width: 260px; background: var(--bg-secondary); border-right: 1px solid var(--border); height: 100vh; position: fixed; top: 0; left: 0; display: flex; flex-direction: column; transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1); z-index: 50; }
.sidebar.collapsed { width: 80px; }
.sidebar-logo { display: flex; align-items: center; justify-content: space-between; padding: 0 1.25rem; border-bottom: 1px solid var(--border); height: var(--nav-height); }
.logo-link { display: flex; align-items: center; gap: 0.75rem; text-decoration: none; overflow: hidden; }
.logo-icon-wrapper { width: 36px; height: 36px; background: var(--gradient-primary); border-radius: 10px; display: flex; align-items: center; justify-content: center; color: white; flex-shrink: 0; box-shadow: var(--shadow-sm); }
.logo-text { font-size: 1.15rem; font-weight: 800; background: var(--gradient-primary); -webkit-background-clip: text; -webkit-text-fill-color: transparent; white-space: nowrap; }
.collapse-btn { background: var(--bg-elevated); border: 1px solid var(--border); border-radius: 8px; padding: 0.35rem; cursor: pointer; color: var(--text-muted); display: flex; flex-shrink: 0; transition: var(--transition); }
.collapse-btn:hover { color: var(--primary); background: var(--bg-card); }

.sidebar.collapsed .logo-text, .sidebar.collapsed .sidebar-label, .sidebar.collapsed .sidebar-badge { opacity: 0; pointer-events: none; width: 0; margin: 0; }
.sidebar.collapsed .collapse-btn svg { transform: rotate(180deg); }
.sidebar.collapsed .sidebar-link { justify-content: center; padding: 0.75rem; }
.sidebar.collapsed .sidebar-logo { justify-content: center; }
.sidebar.collapsed .collapse-btn { position: absolute; right: -12px; top: 72px; width: 24px; height: 24px; padding: 2px; border-radius: 50%; background: var(--primary); color: white; border: none; box-shadow: var(--shadow-sm); }

.sidebar-nav { flex: 1; padding: 1.25rem 0.75rem; display: flex; flex-direction: column; gap: 0.35rem; overflow-y: auto; }
.sidebar-link { display: flex; align-items: center; gap: 0.875rem; padding: 0.75rem 1rem; border-radius: 12px; color: var(--text-secondary); font-weight: 500; font-size: 0.9rem; transition: var(--transition); text-decoration: none; position: relative; background: none; border: none; cursor: pointer; width: 100%; text-align: left; }
.sidebar-link:hover { background: var(--primary-50); color: var(--text-primary); }
.sidebar-link.router-link-exact-active { background: var(--primary-100); color: var(--primary); font-weight: 600; }
.sidebar-link.router-link-exact-active .sidebar-icon { color: var(--primary); }
.sidebar-link.logout:hover { background: rgba(252, 129, 129, 0.1); color: var(--danger); }
.sidebar-icon { width: 20px; height: 20px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; transition: var(--transition); }
.sidebar-badge { margin-left: auto; background: var(--primary); color: white; border-radius: var(--radius-full); padding: 0.1rem 0.5rem; font-size: 0.65rem; font-weight: 700; }
.sidebar-footer { padding: 1rem 0.75rem; border-top: 1px solid var(--border); display: flex; flex-direction: column; gap: 0.25rem; }
.footer-link { opacity: 0.7; }
.footer-link:hover { opacity: 1; }
</style>
