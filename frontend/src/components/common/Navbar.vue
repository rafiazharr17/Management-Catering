<template>
  <nav class="navbar" :class="{ scrolled: isScrolled }">
    <div class="container navbar-inner">
      <!-- Logo -->
      <RouterLink to="/" class="navbar-logo">
        <span class="logo-icon">🍽️</span>
        <span class="logo-text font-display">CateringPro</span>
      </RouterLink>

      <!-- Nav Links -->
      <div class="navbar-links hide-mobile">
        <RouterLink to="/" class="nav-link">Beranda</RouterLink>
        <RouterLink to="/menu" class="nav-link">Menu</RouterLink>
      </div>

      <!-- Right Side -->
      <div class="navbar-right">
        <!-- Cart -->
        <RouterLink v-if="auth.isCustomer" to="/cart" class="nav-icon-btn" aria-label="Keranjang">
          <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>
          <span v-if="cart.itemCount" class="badge-dot">{{ cart.itemCount }}</span>
        </RouterLink>

        <!-- Notifications -->
        <div v-if="auth.isLoggedIn" class="notif-wrapper" ref="notifRef">
          <button class="nav-icon-btn" @click="toggleNotif" aria-label="Notifikasi">
            <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg>
            <span v-if="notif.unreadCount" class="badge-dot notif-dot">{{ notif.unreadCount }}</span>
          </button>

          <Transition name="dropdown">
            <div v-if="showNotif" class="notif-dropdown">
              <div class="notif-header flex-between">
                <span class="font-semibold">Notifikasi</span>
                <button v-if="notif.unreadCount" @click="notif.markAllRead()" class="btn btn-ghost btn-sm">Tandai semua</button>
              </div>
              <div class="notif-list">
                <div v-if="!notif.notifications.length" class="notif-empty">Tidak ada notifikasi</div>
                <div v-for="n in notif.notifications.slice(0, 8)" :key="n.id"
                  class="notif-item" :class="{ unread: !n.is_read }"
                  @click="handleNotifClick(n)">
                  <div class="notif-dot-type" :class="`type-${n.type}`"></div>
                  <div>
                    <p class="notif-title">{{ n.title }}</p>
                    <p class="notif-msg">{{ n.message }}</p>
                    <p class="notif-time text-xs text-muted">{{ formatTime(n.created_at) }}</p>
                  </div>
                </div>
              </div>
            </div>
          </Transition>
        </div>

        <!-- User Menu -->
        <div v-if="auth.isLoggedIn" class="user-menu" ref="userRef">
          <button class="user-avatar-btn" @click="toggleUser">
            <img v-if="auth.user?.avatar_url" :src="auth.user.avatar_url" :alt="auth.user.full_name" />
            <span v-else class="avatar-initials">{{ initials }}</span>
          </button>
          <Transition name="dropdown">
            <div v-if="showUser" class="user-dropdown">
              <div class="user-info">
                <p class="font-semibold">{{ auth.user?.full_name }}</p>
                <p class="text-xs text-muted">{{ auth.user?.email }}</p>
              </div>
              <div class="divider"></div>
              <RouterLink v-if="auth.isAdmin" to="/admin" class="dropdown-item" @click="showUser = false">
                <span>📊</span> Dashboard Admin
              </RouterLink>
              <RouterLink to="/orders" class="dropdown-item" @click="showUser = false">
                <span>📦</span> Pesanan Saya
              </RouterLink>
              <RouterLink to="/profile" class="dropdown-item" @click="showUser = false">
                <span>👤</span> Profil
              </RouterLink>
              <div class="divider"></div>
              <button class="dropdown-item danger" @click="handleLogout">
                <span>🚪</span> Keluar
              </button>
            </div>
          </Transition>
        </div>

        <!-- Auth Buttons -->
        <template v-else>
          <RouterLink to="/login" class="btn btn-ghost btn-sm">Masuk</RouterLink>
          <RouterLink to="/register" class="btn btn-primary btn-sm">Daftar</RouterLink>
        </template>

        <!-- Mobile Menu Toggle -->
        <button class="mobile-toggle" @click="showMobile = !showMobile">
          <span></span><span></span><span></span>
        </button>
      </div>
    </div>

    <!-- Mobile Nav -->
    <Transition name="slide-down">
      <div v-if="showMobile" class="mobile-nav">
        <RouterLink to="/" class="mobile-link" @click="showMobile = false">Beranda</RouterLink>
        <RouterLink to="/menu" class="mobile-link" @click="showMobile = false">Menu</RouterLink>
        <RouterLink v-if="auth.isLoggedIn" to="/orders" class="mobile-link" @click="showMobile = false">Pesanan</RouterLink>
        <RouterLink v-if="auth.isLoggedIn" to="/profile" class="mobile-link" @click="showMobile = false">Profil</RouterLink>
        <RouterLink v-if="auth.isAdmin" to="/admin" class="mobile-link" @click="showMobile = false">Admin</RouterLink>
        <button v-if="auth.isLoggedIn" class="mobile-link danger" @click="handleLogout">Keluar</button>
      </div>
    </Transition>
  </nav>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import { useCartStore } from '@/stores/cart.store'
import { useNotificationStore } from '@/stores/notification.store'

const router = useRouter()
const auth = useAuthStore()
const cart = useCartStore()
const notif = useNotificationStore()

const isScrolled = ref(false)
const showNotif = ref(false)
const showUser = ref(false)
const showMobile = ref(false)
const notifRef = ref(null)
const userRef = ref(null)

const initials = computed(() => {
  const name = auth.user?.full_name || ''
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
})

const toggleNotif = () => { showNotif.value = !showNotif.value; showUser.value = false }
const toggleUser = () => { showUser.value = !showUser.value; showNotif.value = false }

const handleNotifClick = async (n) => {
  if (!n.is_read) await notif.markRead(n.id)
  if (n.data?.order_id) router.push(`/orders/${n.data.order_id}`)
  showNotif.value = false
}

const handleLogout = async () => {
  await auth.logout()
  showUser.value = false
  showMobile.value = false
  router.push('/login')
}

const formatTime = (ts) => {
  const diff = Date.now() - new Date(ts)
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'Baru saja'
  if (mins < 60) return `${mins} menit lalu`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs} jam lalu`
  return new Date(ts).toLocaleDateString('id-ID')
}

const handleScroll = () => { isScrolled.value = window.scrollY > 20 }
const handleClickOutside = (e) => {
  if (notifRef.value && !notifRef.value.contains(e.target)) showNotif.value = false
  if (userRef.value && !userRef.value.contains(e.target)) showUser.value = false
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll)
  document.addEventListener('click', handleClickOutside)
})
onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
  document.removeEventListener('click', handleClickOutside)
})
</script>

<style scoped>
.navbar {
  position: fixed; top: 0; left: 0; right: 0; z-index: 100;
  height: var(--nav-height);
  transition: var(--transition-slow);
  background: transparent;
}
.navbar.scrolled {
  background: var(--bg-glass);
  backdrop-filter: blur(20px);
  border-bottom: 1px solid var(--border);
  box-shadow: var(--shadow-md);
}
.navbar-inner { display: flex; align-items: center; justify-content: space-between; height: 100%; }
.navbar-logo { display: flex; align-items: center; gap: 0.5rem; text-decoration: none; }
.logo-icon { font-size: 1.5rem; }
.logo-text { font-size: 1.3rem; font-weight: 800; background: var(--gradient-primary); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
.navbar-links { display: flex; gap: 2rem; }
.nav-link { color: var(--text-secondary); font-weight: 500; transition: var(--transition); padding: 0.25rem 0; border-bottom: 2px solid transparent; }
.nav-link:hover, .nav-link.router-link-active { color: var(--text-primary); border-bottom-color: var(--primary); }
.navbar-right { display: flex; align-items: center; gap: 0.75rem; }
.nav-icon-btn { position: relative; background: var(--bg-elevated); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 0.5rem; cursor: pointer; color: var(--text-secondary); display: flex; transition: var(--transition); }
.nav-icon-btn:hover { color: var(--primary); border-color: var(--border-accent); }
.badge-dot { position: absolute; top: -6px; right: -6px; background: var(--primary); color: white; border-radius: var(--radius-full); width: 18px; height: 18px; font-size: 0.65rem; font-weight: 700; display: flex; align-items: center; justify-content: center; }
.user-avatar-btn { width: 36px; height: 36px; border-radius: 50%; border: 2px solid var(--border-accent); cursor: pointer; overflow: hidden; background: var(--bg-elevated); display: flex; align-items: center; justify-content: center; transition: var(--transition); }
.user-avatar-btn:hover { border-color: var(--primary); box-shadow: var(--shadow-primary); }
.user-avatar-btn img { width: 100%; height: 100%; object-fit: cover; }
.avatar-initials { font-size: 0.8rem; font-weight: 700; color: var(--primary); }
.notif-wrapper, .user-menu { position: relative; }
.notif-dropdown, .user-dropdown { position: absolute; top: calc(100% + 0.75rem); right: 0; background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-lg); box-shadow: var(--shadow-lg); min-width: 320px; z-index: 200; overflow: hidden; }
.user-dropdown { min-width: 220px; }
.notif-header { padding: 1rem 1.25rem; border-bottom: 1px solid var(--border); }
.notif-list { max-height: 380px; overflow-y: auto; }
.notif-empty { padding: 2rem; text-align: center; color: var(--text-muted); }
.notif-item { display: flex; gap: 0.75rem; padding: 0.875rem 1.25rem; cursor: pointer; transition: var(--transition); border-bottom: 1px solid var(--border-light); }
.notif-item.unread { background: var(--primary-50); }
.notif-item:hover { background: var(--bg-elevated); }
.notif-dot-type { width: 8px; height: 8px; border-radius: 50%; margin-top: 0.35rem; flex-shrink: 0; }
.type-success { background: var(--accent); } .type-error { background: var(--danger); } .type-warning { background: var(--warning); } .type-info { background: var(--info); }
.notif-title { font-size: 0.875rem; font-weight: 600; margin-bottom: 0.2rem; }
.notif-msg { font-size: 0.8rem; color: var(--text-secondary); line-height: 1.4; }
.notif-time { margin-top: 0.25rem; }
.user-info { padding: 1rem 1.25rem; }
.dropdown-item { display: flex; align-items: center; gap: 0.75rem; padding: 0.75rem 1.25rem; color: var(--text-secondary); transition: var(--transition); cursor: pointer; width: 100%; background: none; border: none; font-size: 0.9rem; text-align: left; }
.dropdown-item:hover { background: var(--bg-elevated); color: var(--text-primary); }
.dropdown-item.danger:hover { color: var(--danger); }
.mobile-toggle { display: none; flex-direction: column; gap: 5px; background: none; border: none; cursor: pointer; padding: 0.5rem; }
.mobile-toggle span { display: block; width: 22px; height: 2px; background: var(--text-primary); border-radius: 2px; transition: var(--transition); }
.mobile-nav { background: var(--bg-card); border-top: 1px solid var(--border); padding: 1rem 0; }
.mobile-link { display: block; padding: 0.75rem 1.5rem; color: var(--text-secondary); font-weight: 500; transition: var(--transition); background: none; border: none; width: 100%; text-align: left; font-size: 1rem; }
.mobile-link:hover { color: var(--primary); background: var(--primary-50); }
.mobile-link.danger:hover { color: var(--danger); }
.dropdown-enter-active, .dropdown-leave-active { transition: opacity 0.2s, transform 0.2s; }
.dropdown-enter-from { opacity: 0; transform: translateY(-8px); }
.dropdown-leave-to { opacity: 0; transform: translateY(-8px); }
.slide-down-enter-active, .slide-down-leave-active { transition: all 0.25s; }
.slide-down-enter-from, .slide-down-leave-to { opacity: 0; transform: translateY(-10px); }
@media (max-width: 768px) { .mobile-toggle { display: flex; } }
</style>
