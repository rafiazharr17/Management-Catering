<template>
  <div>
    <Navbar />
    <div class="page-wrapper" style="padding-top:var(--nav-height)">
      <div class="container" style="max-width:900px;padding-bottom:4rem">
        <h1 class="mt-4 mb-3">📋 Checkout</h1>
        <div class="checkout-grid">
          <!-- Left: Form -->
          <div class="checkout-form">
            <!-- Address -->
            <div class="form-section card card-body">
              <h3 class="section-title">📍 Alamat Pengiriman</h3>
              <div v-if="addresses.length" class="address-list">
                <div v-for="addr in addresses" :key="addr.id" class="address-option" :class="{ selected: selectedAddressId === addr.id }" @click="selectedAddressId = addr.id">
                  <div class="addr-radio"></div>
                  <div>
                    <p class="font-semibold">{{ addr.label }} — {{ addr.recipient_name }}</p>
                    <p class="text-sm text-muted">{{ addr.address }}, {{ addr.city }}</p>
                    <p class="text-sm text-muted">{{ addr.phone }}</p>
                  </div>
                </div>
              </div>
              <p v-else class="text-muted text-sm">Belum ada alamat. <RouterLink to="/profile">Tambah alamat</RouterLink></p>
            </div>

            <!-- Delivery -->
            <div class="form-section card card-body">
              <h3 class="section-title">📅 Jadwal Pengiriman</h3>
              <div class="grid grid-2">
                <div class="form-group">
                  <label class="form-label">Tanggal Pengiriman</label>
                  <input type="date" v-model="deliveryDate" class="form-input" :min="minDate" />
                </div>
                <div class="form-group">
                  <label class="form-label">Jam Pengiriman</label>
                  <select v-model="deliveryTime" class="form-select">
                    <option value="">Pilih jam</option>
                    <option value="08:00-10:00">08:00 - 10:00</option>
                    <option value="10:00-12:00">10:00 - 12:00</option>
                    <option value="12:00-14:00">12:00 - 14:00</option>
                    <option value="14:00-16:00">14:00 - 16:00</option>
                    <option value="16:00-18:00">16:00 - 18:00</option>
                  </select>
                </div>
              </div>
              <div class="form-group mt-2">
                <label class="form-label">Catatan Tambahan</label>
                <textarea v-model="notes" class="form-textarea" rows="2" placeholder="Instruksi khusus untuk pengantar..."></textarea>
              </div>
            </div>

            <!-- Promo -->
            <div class="form-section card card-body">
              <h3 class="section-title">🎁 Kode Promo</h3>
              <div class="promo-input">
                <input v-model="promoCode" type="text" class="form-input" placeholder="Masukkan kode promo" style="text-transform:uppercase" />
                <button class="btn btn-outline" @click="applyPromo" :disabled="applyingPromo">{{ applyingPromo ? '...' : 'Pakai' }}</button>
              </div>
              <p v-if="promoSuccess" class="text-success text-sm mt-1">✅ {{ promoSuccess }}</p>
              <p v-if="promoError" class="text-danger text-sm mt-1">❌ {{ promoError }}</p>
            </div>

            <!-- Payment Method -->
            <div class="form-section card card-body">
              <h3 class="section-title">💳 Metode Pembayaran</h3>
              <div class="payment-options">
                <div class="payment-option" :class="{ selected: paymentMethod === 'manual_transfer' }" @click="paymentMethod = 'manual_transfer'">
                  <div class="pay-radio"></div>
                  <div>
                    <p class="font-semibold">Transfer Manual</p>
                    <p class="text-sm text-muted">Upload bukti pembayaran setelah checkout</p>
                  </div>
                </div>
                <div class="payment-option" :class="{ selected: paymentMethod === 'midtrans' }" @click="paymentMethod = 'midtrans'">
                  <div class="pay-radio"></div>
                  <div>
                    <p class="font-semibold">Midtrans (Transfer/QRIS/E-Wallet)</p>
                    <p class="text-sm text-muted">Bayar langsung melalui payment gateway</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Right: Summary -->
          <div class="checkout-summary card card-body">
            <h3 class="mb-3">Ringkasan Pesanan</h3>
            <div v-for="item in cart.items" :key="item.id" class="summary-item">
              <span class="text-sm">{{ item.menus?.name }} <span class="text-muted">x{{ item.quantity }}</span></span>
              <span class="text-sm font-semibold">Rp {{ fmtPrice(item.menus?.price * item.quantity) }}</span>
            </div>
            <div class="divider"></div>
            <div class="summary-row">
              <span class="text-sm text-muted">Subtotal</span>
              <span>Rp {{ fmtPrice(cart.total) }}</span>
            </div>
            <div class="summary-row">
              <span class="text-sm text-muted">Ongkos Kirim</span>
              <span>Rp {{ fmtPrice(1000) }}</span>
            </div>
            <div class="summary-row" v-if="discount > 0">
              <span class="text-sm text-success">Diskon Promo</span>
              <span class="text-success">− Rp {{ fmtPrice(discount) }}</span>
            </div>
            <div class="divider"></div>
            <div class="summary-row">
              <span class="font-bold">Total</span>
              <span class="price font-bold" style="font-size:1.2rem">Rp {{ fmtPrice(grandTotal) }}</span>
            </div>
            <button class="btn btn-primary w-full mt-3" style="justify-content:center" :disabled="ordering || !selectedAddressId || !deliveryDate || !deliveryTime" @click="placeOrder">
              <span v-if="ordering">⏳ Memproses...</span>
              <span v-else>✅ Buat Pesanan</span>
            </button>
            <p class="text-xs text-muted text-center mt-2">Dengan memesan, Anda setuju dengan syarat & ketentuan kami</p>
          </div>
        </div>
      </div>
    </div>
    <Footer />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import Navbar from '@/components/common/Navbar.vue'
import Footer from '@/components/common/Footer.vue'
import { useCartStore } from '@/stores/cart.store'
import { useToast } from '@/composables/useToast'
import { addressApi, orderApi, promoApi } from '@/services/api'

const router = useRouter()
const cart = useCartStore()
const toast = useToast()

const addresses = ref([])
const selectedAddressId = ref('')
const deliveryDate = ref('')
const deliveryTime = ref('')
const notes = ref('')
const promoCode = ref('')
const promoData = ref(null)
const discount = ref(0)
const promoSuccess = ref('')
const promoError = ref('')
const applyingPromo = ref(false)
const paymentMethod = ref('manual_transfer')
const ordering = ref(false)

const minDate = new Date(Date.now() + 86400000).toISOString().split('T')[0]
const grandTotal = computed(() => Math.max(0, cart.total + 1000 - discount.value))
const fmtPrice = (p) => parseFloat(p || 0).toLocaleString('id-ID')

const applyPromo = async () => {
  if (!promoCode.value) return
  applyingPromo.value = true
  promoSuccess.value = ''; promoError.value = ''
  try {
    const res = await promoApi.validate({ code: promoCode.value, order_amount: cart.total })
    promoData.value = res.data.promo
    discount.value = res.data.discount_amount
    promoSuccess.value = `Hemat Rp ${fmtPrice(discount.value)}!`
  } catch (e) {
    promoError.value = e.message || 'Kode promo tidak valid'
    discount.value = 0
    promoData.value = null
  } finally {
    applyingPromo.value = false
  }
}

const placeOrder = async () => {
  ordering.value = true
  try {
    const res = await orderApi.create({
      address_id: selectedAddressId.value,
      delivery_date: deliveryDate.value,
      delivery_time: deliveryTime.value,
      notes: notes.value,
      promo_code: promoCode.value || undefined,
      payment_method: paymentMethod.value,
    })

    cart.resetCart()

    if (paymentMethod.value === 'midtrans' && res.data.snap_token) {
      // Load Midtrans Snap
      const snapToken = res.data.snap_token
      window.snap.pay(snapToken, {
        onSuccess: () => router.push(`/orders/${res.data.order.id}`),
        onPending: () => router.push(`/orders/${res.data.order.id}`),
        onError: () => toast.error('Pembayaran gagal'),
        onClose: () => router.push(`/orders/${res.data.order.id}`),
      })
    } else {
      toast.success('Pesanan berhasil dibuat!')
      router.push(`/orders/${res.data.order.id}`)
    }
  } catch (e) {
    toast.error(e.message || 'Gagal membuat pesanan')
  } finally {
    ordering.value = false
  }
}

onMounted(async () => {
  if (!cart.items.length) await cart.fetchCart()
  if (!cart.items.length) return router.push('/cart')
  const res = await addressApi.getAll()
  addresses.value = res.data
  const def = addresses.value.find((a) => a.is_default)
  if (def) selectedAddressId.value = def.id

  // Load Midtrans Snap script
  const script = document.createElement('script')
  script.src = import.meta.env.VITE_MIDTRANS_SNAP_URL || 'https://app.sandbox.midtrans.com/snap/snap.js'
  script.setAttribute('data-client-key', import.meta.env.VITE_MIDTRANS_CLIENT_KEY)
  document.head.appendChild(script)
})
</script>

<style scoped>
.checkout-grid { display: grid; grid-template-columns: 1fr 360px; gap: 2rem; align-items: start; }
.checkout-form { display: flex; flex-direction: column; gap: 1.25rem; }
.form-section { }
.section-title { font-size: 1rem; font-weight: 700; margin-bottom: 1.25rem; }
.address-list { display: flex; flex-direction: column; gap: 0.75rem; }
.address-option { display: flex; gap: 1rem; align-items: flex-start; padding: 1rem; border: 1.5px solid var(--border); border-radius: var(--radius-md); cursor: pointer; transition: var(--transition); }
.address-option.selected { border-color: var(--primary); background: var(--primary-50); }
.addr-radio { width: 18px; height: 18px; border-radius: 50%; border: 2px solid var(--border); flex-shrink: 0; margin-top: 2px; transition: var(--transition); }
.address-option.selected .addr-radio { border-color: var(--primary); background: var(--primary); box-shadow: 0 0 0 3px var(--primary-50); }
.promo-input { display: flex; gap: 0.75rem; }
.payment-options { display: flex; flex-direction: column; gap: 0.75rem; }
.payment-option { display: flex; gap: 1rem; padding: 1rem; border: 1.5px solid var(--border); border-radius: var(--radius-md); cursor: pointer; transition: var(--transition); }
.payment-option.selected { border-color: var(--primary); background: var(--primary-50); }
.pay-radio { width: 18px; height: 18px; border-radius: 50%; border: 2px solid var(--border); flex-shrink: 0; margin-top: 2px; transition: var(--transition); }
.payment-option.selected .pay-radio { border-color: var(--primary); background: var(--primary); }
.checkout-summary { position: sticky; top: calc(var(--nav-height) + 1rem); }
.summary-item { display: flex; justify-content: space-between; margin-bottom: 0.5rem; }
.summary-row { display: flex; justify-content: space-between; margin-bottom: 0.5rem; }
@media (max-width: 768px) { .checkout-grid { grid-template-columns: 1fr; } .checkout-summary { position: static; } }
</style>
