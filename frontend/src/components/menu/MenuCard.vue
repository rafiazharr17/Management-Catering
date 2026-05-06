<template>
  <div class="menu-card" @click="$router.push(`/menu/${menu.id}`)">
    <div class="menu-img-wrap">
      <img :src="menu.image_url || '/placeholder-food.jpg'" :alt="menu.name" class="menu-img" loading="lazy" />
      <div class="menu-badges">
        <span v-if="menu.is_featured" class="badge badge-featured">⭐ Unggulan</span>
        <span class="badge" :class="statusBadge">{{ statusLabel }}</span>
      </div>
      <div v-if="menu.categories" class="menu-category">{{ menu.categories.name }}</div>
    </div>
    <div class="menu-body">
      <h3 class="menu-name">{{ menu.name }}</h3>
      <p class="menu-desc">{{ menu.description || 'Sajian lezat untuk berbagai acara spesial Anda.' }}</p>
      <div class="menu-rating" v-if="menu.avg_rating">
        <span class="star">⭐</span>
        <span class="rating-val">{{ menu.avg_rating }}</span>
        <span class="rating-count text-muted">({{ menu.review_count }})</span>
      </div>
      <div class="menu-footer">
        <div class="menu-price">Rp {{ formatPrice(menu.price) }}</div>
        <button class="btn btn-primary btn-sm" :disabled="menu.status !== 'available'" @click.stop="addToCart">
          + Keranjang
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useCartStore } from '@/stores/cart.store'
import { useAuthStore } from '@/stores/auth.store'
import { useToast } from '@/composables/useToast'
import { useRouter } from 'vue-router'

const props = defineProps({ menu: Object })
const cart = useCartStore()
const auth = useAuthStore()
const toast = useToast()
const router = useRouter()

const formatPrice = (p) => parseFloat(p).toLocaleString('id-ID')

const statusBadge = computed(() => ({
  available: 'badge-completed', unavailable: 'badge-cancelled', draft: 'badge-pending',
}[props.menu.status]))

const statusLabel = computed(() => ({
  available: 'Tersedia', unavailable: 'Habis', draft: 'Draft',
}[props.menu.status]))

const addToCart = async () => {
  if (!auth.isLoggedIn) return router.push('/login')
  try {
    await cart.addItem(props.menu.id, props.menu.min_order || 1)
    toast.success(`${props.menu.name} ditambahkan ke keranjang!`)
  } catch (e) {
    toast.error(e.message || 'Gagal menambahkan ke keranjang')
  }
}
</script>

<style scoped>
.menu-card { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-lg); overflow: hidden; cursor: pointer; transition: var(--transition-slow); display: flex; flex-direction: column; }
.menu-card:hover { transform: translateY(-6px); border-color: var(--border-accent); box-shadow: var(--shadow-primary); }
.menu-img-wrap { position: relative; aspect-ratio: 4/3; overflow: hidden; }
.menu-img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.5s ease; }
.menu-card:hover .menu-img { transform: scale(1.08); }
.menu-badges { position: absolute; top: 0.75rem; left: 0.75rem; display: flex; flex-direction: column; gap: 0.35rem; }
.badge-featured { background: rgba(236, 201, 75, 0.9); color: #744210; }
.menu-category { position: absolute; bottom: 0.75rem; right: 0.75rem; background: var(--bg-glass); backdrop-filter: blur(8px); padding: 0.2rem 0.6rem; border-radius: var(--radius-full); font-size: 0.72rem; font-weight: 600; color: var(--text-secondary); border: 1px solid var(--border); }
.menu-body { padding: 1.25rem; flex: 1; display: flex; flex-direction: column; gap: 0.5rem; }
.menu-name { font-size: 1.05rem; font-weight: 700; color: var(--text-primary); line-height: 1.3; }
.menu-desc { font-size: 0.82rem; color: var(--text-muted); line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.menu-rating { display: flex; align-items: center; gap: 0.25rem; font-size: 0.82rem; }
.rating-val { font-weight: 600; color: var(--warning); }
.menu-footer { display: flex; align-items: center; justify-content: space-between; margin-top: auto; padding-top: 0.75rem; border-top: 1px solid var(--border-light); }
.menu-price { font-size: 1.1rem; font-weight: 800; color: var(--primary); }
</style>
