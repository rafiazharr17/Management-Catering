<template>
  <div>
    <Navbar />
    <div class="page-wrapper" style="padding-top:var(--nav-height)">
      <div class="container cart-layout">
        <h1 class="mt-4 mb-3">🛒 Keranjang Belanja</h1>

        <div v-if="cart.loading" class="text-center" style="padding:3rem">
          <div class="animate-pulse" style="font-size:2rem">⏳</div>
        </div>

        <div v-else-if="!cart.items.length" class="empty-cart">
          <div style="font-size:4rem">🛒</div>
          <h2>Keranjang Kosong</h2>
          <p>Belum ada menu yang ditambahkan</p>
          <RouterLink to="/menu" class="btn btn-primary mt-3">Lihat Menu</RouterLink>
        </div>

        <div v-else class="cart-content">
          <!-- Items -->
          <div class="cart-items">
            <div v-for="item in cart.items" :key="item.id" class="cart-item card card-body">
              <img :src="item.menus?.image_url || '/placeholder-food.jpg'" :alt="item.menus?.name" class="cart-item-img" />
              <div class="cart-item-info">
                <h3 class="cart-item-name">{{ item.menus?.name }}</h3>
                <p class="text-sm text-muted" v-if="item.notes">📝 {{ item.notes }}</p>
                <div class="cart-item-price">Rp {{ formatPrice(item.menus?.price) }}</div>
              </div>
              <div class="cart-item-actions">
                <div class="qty-ctrl">
                  <button class="qty-btn" @click="updateQty(item, item.quantity - 1)" :disabled="item.quantity <= (item.menus?.min_order || 1)">−</button>
                  <span class="qty-val">{{ item.quantity }}</span>
                  <button class="qty-btn" @click="updateQty(item, item.quantity + 1)">+</button>
                </div>
                <div class="cart-item-subtotal price">Rp {{ formatPrice(item.menus?.price * item.quantity) }}</div>
                <button class="btn btn-danger btn-sm btn-icon" @click="removeItem(item.id)" title="Hapus">🗑️</button>
              </div>
            </div>
          </div>

          <!-- Summary -->
          <div class="cart-summary card card-body">
            <h3 class="mb-3">Ringkasan Pesanan</h3>
            <div class="summary-row" v-for="item in cart.items" :key="item.id">
              <span class="text-sm text-muted">{{ item.menus?.name }} x{{ item.quantity }}</span>
              <span class="text-sm">Rp {{ formatPrice(item.menus?.price * item.quantity) }}</span>
            </div>
            <div class="divider"></div>
            <div class="summary-row">
              <span class="font-semibold">Total Subtotal</span>
              <span class="price font-bold">Rp {{ formatPrice(cart.total) }}</span>
            </div>
            <RouterLink to="/checkout" class="btn btn-primary w-full mt-3" style="justify-content:center">
              Lanjut ke Checkout →
            </RouterLink>
            <button class="btn btn-ghost w-full mt-2" style="justify-content:center;color:var(--danger)" @click="clearCart">
              🗑️ Kosongkan Keranjang
            </button>
          </div>
        </div>
      </div>
    </div>
    <Footer />
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import Navbar from '@/components/common/Navbar.vue'
import Footer from '@/components/common/Footer.vue'
import { useCartStore } from '@/stores/cart.store'
import { useToast } from '@/composables/useToast'

const cart = useCartStore()
const toast = useToast()

const formatPrice = (p) => parseFloat(p || 0).toLocaleString('id-ID')

const updateQty = async (item, qty) => {
  if (qty < (item.menus?.min_order || 1)) return
  await cart.updateItem(item.id, qty, item.notes)
}
const removeItem = async (id) => {
  await cart.removeItem(id)
  toast.info('Item dihapus dari keranjang')
}
const clearCart = async () => {
  if (!confirm('Kosongkan semua keranjang?')) return
  await cart.clearCart()
  toast.info('Keranjang dikosongkan')
}

onMounted(() => { if (!cart.items.length) cart.fetchCart() })
</script>

<style scoped>
.cart-layout { padding-bottom: 4rem; }
.empty-cart { text-align: center; padding: 5rem 2rem; display: flex; flex-direction: column; align-items: center; gap: 0.5rem; }
.cart-content { display: grid; grid-template-columns: 1fr 360px; gap: 2rem; align-items: start; }
.cart-items { display: flex; flex-direction: column; gap: 1rem; }
.cart-item { display: flex; gap: 1.25rem; align-items: center; }
.cart-item-img { width: 80px; height: 80px; border-radius: var(--radius-md); object-fit: cover; flex-shrink: 0; }
.cart-item-info { flex: 1; }
.cart-item-name { font-size: 1rem; font-weight: 600; margin-bottom: 0.25rem; }
.cart-item-price { color: var(--text-muted); font-size: 0.875rem; }
.cart-item-actions { display: flex; flex-direction: column; align-items: flex-end; gap: 0.75rem; }
.qty-ctrl { display: flex; align-items: center; gap: 0.75rem; }
.qty-btn { width: 32px; height: 32px; border-radius: 50%; background: var(--bg-elevated); border: 1px solid var(--border); color: var(--text-primary); cursor: pointer; display: flex; align-items: center; justify-content: center; transition: var(--transition); }
.qty-btn:hover:not(:disabled) { border-color: var(--primary); color: var(--primary); }
.qty-btn:disabled { opacity: 0.4; }
.qty-val { font-weight: 700; min-width: 24px; text-align: center; }
.cart-item-subtotal { font-size: 1rem; }
.cart-summary { position: sticky; top: calc(var(--nav-height) + 1rem); }
.summary-row { display: flex; justify-content: space-between; margin-bottom: 0.5rem; }
@media (max-width: 768px) { .cart-content { grid-template-columns: 1fr; } .cart-item { flex-wrap: wrap; } }
</style>
