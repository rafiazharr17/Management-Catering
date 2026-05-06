<template>
  <div class="auth-page">
    <div class="auth-bg"></div>
    <div class="auth-container">
      <RouterLink to="/" class="auth-logo">
        <span>🍽️</span>
        <span class="font-display">CateringPro</span>
      </RouterLink>
      <div class="auth-card card card-body animate-fade-in">
        <h1 class="auth-title">Selamat Datang Kembali 👋</h1>
        <p class="auth-subtitle">Masuk ke akun Anda untuk melanjutkan</p>

        <form @submit.prevent="handleLogin" class="auth-form">
          <div class="form-group">
            <label class="form-label">Email</label>
            <input v-model="form.email" type="email" class="form-input" :class="{ error: errors.email }" placeholder="nama@email.com" required />
            <p v-if="errors.email" class="form-error">{{ errors.email }}</p>
          </div>
          <div class="form-group">
            <label class="form-label">Password</label>
            <div class="input-wrapper">
              <input v-model="form.password" :type="showPassword ? 'text' : 'password'" class="form-input" placeholder="••••••••" required />
              <button type="button" class="input-eye" @click="showPassword = !showPassword">{{ showPassword ? '🙈' : '👁️' }}</button>
            </div>
            <p v-if="errors.password" class="form-error">{{ errors.password }}</p>
          </div>

          <p v-if="errorMsg" class="form-error text-center" style="background:rgba(252,129,129,0.1);padding:0.75rem;border-radius:var(--radius-md)">{{ errorMsg }}</p>

          <button type="submit" class="btn btn-primary w-full" style="justify-content:center;padding:0.8rem" :disabled="loading">
            <span v-if="loading">⏳ Memproses...</span>
            <span v-else>Masuk →</span>
          </button>
        </form>

        <p class="auth-alt">
          Belum punya akun? <RouterLink to="/register">Daftar sekarang</RouterLink>
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import { useCartStore } from '@/stores/cart.store'
import { useNotificationStore } from '@/stores/notification.store'
import { useToast } from '@/composables/useToast'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()
const cart = useCartStore()
const notif = useNotificationStore()
const toast = useToast()

const form = ref({ email: '', password: '' })
const errors = ref({})
const errorMsg = ref('')
const loading = ref(false)
const showPassword = ref(false)

const handleLogin = async () => {
  errors.value = {}
  errorMsg.value = ''
  if (!form.value.email) { errors.value.email = 'Email wajib diisi'; return }
  if (!form.value.password) { errors.value.password = 'Password wajib diisi'; return }
  loading.value = true
  try {
    await auth.login(form.value)
    cart.fetchCart()
    notif.fetchNotifications()
    notif.subscribeRealtime(auth.user.id)
    toast.success(`Selamat datang, ${auth.user.full_name}! 🎉`)
    const redirect = route.query.redirect || (auth.isAdmin ? '/admin' : '/')
    router.push(redirect)
  } catch (e) {
    errorMsg.value = e.message || 'Email atau password salah'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-page { min-height: 100vh; display: flex; align-items: center; justify-content: center; position: relative; padding: 2rem; }
.auth-bg { position: fixed; inset: 0; background: radial-gradient(ellipse at 30% 50%, rgba(255,107,53,0.1) 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, rgba(255,107,53,0.05) 0%, transparent 50%); pointer-events: none; }
.auth-container { width: 100%; max-width: 440px; display: flex; flex-direction: column; align-items: center; gap: 2rem; }
.auth-logo { display: flex; align-items: center; gap: 0.6rem; font-size: 1.5rem; font-weight: 800; text-decoration: none; }
.auth-logo span:last-child { background: var(--gradient-primary); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
.auth-card { width: 100%; padding: 2.5rem; }
.auth-title { font-size: 1.6rem; margin-bottom: 0.4rem; }
.auth-subtitle { color: var(--text-muted); font-size: 0.9rem; margin-bottom: 2rem; }
.auth-form { display: flex; flex-direction: column; gap: 1.25rem; }
.input-wrapper { position: relative; }
.input-wrapper .form-input { padding-right: 3rem; }
.input-eye { position: absolute; right: 0.75rem; top: 50%; transform: translateY(-50%); background: none; border: none; cursor: pointer; font-size: 1rem; padding: 0.25rem; }
.auth-alt { text-align: center; margin-top: 1.5rem; font-size: 0.875rem; color: var(--text-muted); }
.form-input.error { border-color: var(--danger); }
</style>
