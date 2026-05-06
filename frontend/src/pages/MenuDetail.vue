<template>
  <div>
    <Navbar />
    <div class="page-wrapper" style="padding-top:var(--nav-height)">
      <div v-if="loading" class="container" style="padding:4rem 1.5rem;text-align:center">
        <div style="font-size:2rem" class="animate-pulse">⏳</div>
      </div>
      <template v-else-if="menu">
        <div class="container detail-layout">
          <!-- Back -->
          <button class="btn btn-ghost btn-sm mt-3 mb-3" @click="$router.back()">← Kembali</button>

          <div class="detail-grid">
            <!-- Image -->
            <div class="detail-image-wrap">
              <img :src="menu.image_url || '/placeholder-food.jpg'" :alt="menu.name" class="detail-image" />
              <div class="detail-badges">
                <span v-if="menu.is_featured" class="badge" style="background:rgba(236,201,75,0.9);color:#744210">⭐ Unggulan</span>
                <span class="badge" :class="menu.status === 'available' ? 'badge-completed' : 'badge-cancelled'">
                  {{ menu.status === 'available' ? '✅ Tersedia' : '❌ Habis' }}
                </span>
              </div>
            </div>

            <!-- Info -->
            <div class="detail-info">
              <div class="detail-category" v-if="menu.categories">{{ menu.categories.name }}</div>
              <h1 class="detail-name">{{ menu.name }}</h1>

              <div class="detail-rating" v-if="menu.avg_rating">
                <span>⭐ {{ menu.avg_rating }}</span>
                <span class="text-muted">({{ menu.review_count }} ulasan)</span>
              </div>

              <p class="detail-desc">{{ menu.description || 'Sajian lezat yang cocok untuk berbagai acara.' }}</p>

              <div class="detail-price">Rp {{ formatPrice(menu.price) }}</div>
              <p class="text-xs text-muted">Min. order: {{ menu.min_order }} porsi</p>

              <!-- Quantity -->
              <div class="quantity-control mt-3">
                <button class="qty-btn" @click="qty > menu.min_order && qty--">−</button>
                <span class="qty-val">{{ qty }}</span>
                <button class="qty-btn" @click="qty++">+</button>
              </div>

              <!-- Note -->
              <div class="form-group mt-2">
                <label class="form-label">Catatan (opsional)</label>
                <textarea v-model="notes" class="form-textarea" rows="2" placeholder="Misal: tanpa cabe, tambah lauk..."></textarea>
              </div>

              <button class="btn btn-primary w-full mt-3" style="justify-content:center" :disabled="menu.status !== 'available' || addingCart" @click="addToCart">
                <span v-if="addingCart">⏳ Menambahkan...</span>
                <span v-else>🛒 Tambah ke Keranjang</span>
              </button>
            </div>
          </div>

          <!-- Reviews -->
          <div class="reviews-section mt-4" v-if="menu.reviews?.length">
            <h2 class="mb-3">Ulasan Pelanggan</h2>
            <div class="reviews-grid">
              <div v-for="r in menu.reviews.slice(0, 6)" :key="r.id" class="review-card card card-body">
                <div class="review-header flex-between">
                  <div class="review-user">
                    <div class="review-avatar">{{ r.profiles?.full_name?.[0] || '?' }}</div>
                    <span class="font-semibold text-sm">{{ r.profiles?.full_name || 'Anonim' }}</span>
                  </div>
                  <div class="review-stars">{{ '⭐'.repeat(r.rating) }}</div>
                </div>
                <p class="review-comment">{{ r.comment }}</p>
                <p class="text-xs text-muted">{{ new Date(r.created_at).toLocaleDateString('id-ID') }}</p>
              </div>
            </div>
          </div>
        </div>
      </template>
    </div>
    <Footer />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Navbar from '@/components/common/Navbar.vue'
import Footer from '@/components/common/Footer.vue'
import { useMenuStore } from '@/stores/menu.store'
import { useCartStore } from '@/stores/cart.store'
import { useAuthStore } from '@/stores/auth.store'
import { useToast } from '@/composables/useToast'

const route = useRoute()
const router = useRouter()
const menuStore = useMenuStore()
const cart = useCartStore()
const auth = useAuthStore()
const toast = useToast()

const menu = ref(null)
const loading = ref(true)
const qty = ref(1)
const notes = ref('')
const addingCart = ref(false)

const formatPrice = (p) => parseFloat(p).toLocaleString('id-ID')

const addToCart = async () => {
  if (!auth.isLoggedIn) return router.push('/login')
  addingCart.value = true
  try {
    await cart.addItem(menu.value.id, qty.value, notes.value)
    toast.success(`${menu.value.name} (${qty.value} porsi) ditambahkan!`)
  } catch (e) {
    toast.error(e.message || 'Gagal menambahkan')
  } finally {
    addingCart.value = false
  }
}

onMounted(async () => {
  await menuStore.fetchMenu(route.params.id)
  menu.value = menuStore.currentMenu
  qty.value = menu.value?.min_order || 1
  loading.value = false
})
</script>

<style scoped>
.detail-layout { padding-bottom: 4rem; }
.detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 3rem; margin-top: 0.5rem; }
.detail-image-wrap { position: relative; border-radius: var(--radius-xl); overflow: hidden; aspect-ratio: 4/3; }
.detail-image { width: 100%; height: 100%; object-fit: cover; }
.detail-badges { position: absolute; top: 1rem; left: 1rem; display: flex; gap: 0.5rem; flex-wrap: wrap; }
.detail-category { font-size: 0.8rem; font-weight: 600; color: var(--primary); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.5rem; }
.detail-name { font-size: 2.2rem; line-height: 1.2; margin-bottom: 1rem; }
.detail-rating { display: flex; gap: 0.5rem; align-items: center; font-size: 0.9rem; margin-bottom: 1rem; }
.detail-desc { color: var(--text-secondary); line-height: 1.7; margin-bottom: 1.5rem; }
.detail-price { font-size: 2rem; font-weight: 800; color: var(--primary); }
.quantity-control { display: flex; align-items: center; gap: 1rem; }
.qty-btn { width: 40px; height: 40px; border-radius: 50%; background: var(--bg-elevated); border: 1px solid var(--border); color: var(--text-primary); font-size: 1.2rem; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: var(--transition); }
.qty-btn:hover { border-color: var(--primary); color: var(--primary); }
.qty-val { font-size: 1.25rem; font-weight: 700; min-width: 40px; text-align: center; }
.reviews-section { }
.reviews-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1rem; }
.review-card { display: flex; flex-direction: column; gap: 0.75rem; }
.review-header { }
.review-user { display: flex; align-items: center; gap: 0.625rem; }
.review-avatar { width: 32px; height: 32px; border-radius: 50%; background: var(--gradient-primary); color: white; display: flex; align-items: center; justify-content: center; font-size: 0.85rem; font-weight: 700; flex-shrink: 0; }
.review-comment { font-size: 0.875rem; color: var(--text-secondary); line-height: 1.5; }
@media (max-width: 768px) { .detail-grid { grid-template-columns: 1fr; } }
</style>
