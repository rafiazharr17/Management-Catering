<template>
  <div class="auth-page">
    <div class="auth-bg"></div>
    <div class="auth-container" style="max-width:500px">
      <RouterLink to="/" class="auth-logo">
        <span>🍽️</span>
        <span class="font-display">CateringPro</span>
      </RouterLink>
      <div class="auth-card card card-body animate-fade-in">
        <h1 class="auth-title">Buat Akun Baru 🚀</h1>
        <p class="auth-subtitle">Daftar dan mulai pesan katering favoritmu</p>

        <div v-if="success" class="success-box">
          <p style="font-size:2rem">✉️</p>
          <h3>Pendaftaran Berhasil!</h3>
          <p>Periksa email Anda untuk verifikasi akun, lalu silakan <RouterLink to="/login">masuk</RouterLink>.</p>
        </div>

        <form v-else @submit.prevent="handleRegister" class="auth-form">
          <div class="form-group">
            <label class="form-label">Nama Lengkap</label>
            <input v-model="form.full_name" type="text" class="form-input" placeholder="John Doe" required />
          </div>
          <div class="form-group">
            <label class="form-label">Email</label>
            <input v-model="form.email" type="email" class="form-input" placeholder="nama@email.com" required />
          </div>
          <div class="form-group">
            <label class="form-label">Nomor HP</label>
            <input v-model="form.phone" type="tel" class="form-input" placeholder="08xxxxxxxxxx" />
          </div>
          <div class="form-group">
            <label class="form-label">Password</label>
            <div class="input-wrapper">
              <input v-model="form.password" :type="showPwd ? 'text' : 'password'" class="form-input" placeholder="Min. 8 karakter" required minlength="8" />
              <button type="button" class="input-eye" @click="showPwd = !showPwd">{{ showPwd ? '🙈' : '👁️' }}</button>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Konfirmasi Password</label>
            <input v-model="form.confirm_password" type="password" class="form-input" :class="{ error: pwdMismatch }" placeholder="Ulangi password" required />
            <p v-if="pwdMismatch" class="form-error">Password tidak sama</p>
          </div>

          <p v-if="errorMsg" class="form-error text-center" style="background:rgba(252,129,129,0.1);padding:0.75rem;border-radius:var(--radius-md)">{{ errorMsg }}</p>

          <button type="submit" class="btn btn-primary w-full" style="justify-content:center;padding:0.8rem" :disabled="loading || pwdMismatch">
            <span v-if="loading">⏳ Mendaftar...</span>
            <span v-else>Daftar Sekarang →</span>
          </button>
        </form>

        <p class="auth-alt">
          Sudah punya akun? <RouterLink to="/login">Masuk</RouterLink>
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useAuthStore } from '@/stores/auth.store'
import { useToast } from '@/composables/useToast'

const auth = useAuthStore()
const toast = useToast()

const form = ref({ full_name: '', email: '', phone: '', password: '', confirm_password: '' })
const loading = ref(false)
const success = ref(false)
const errorMsg = ref('')
const showPwd = ref(false)

const pwdMismatch = computed(() => form.value.confirm_password && form.value.password !== form.value.confirm_password)

const handleRegister = async () => {
  if (pwdMismatch.value) return
  errorMsg.value = ''
  loading.value = true
  try {
    await auth.register({ email: form.value.email, password: form.value.password, full_name: form.value.full_name, phone: form.value.phone })
    success.value = true
  } catch (e) {
    errorMsg.value = e.message || 'Pendaftaran gagal, coba lagi'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-page { min-height: 100vh; display: flex; align-items: center; justify-content: center; position: relative; padding: 2rem; }
.auth-bg { position: fixed; inset: 0; background: radial-gradient(ellipse at 70% 50%, rgba(255,107,53,0.1) 0%, transparent 60%); pointer-events: none; }
.auth-container { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 2rem; }
.auth-logo { display: flex; align-items: center; gap: 0.6rem; font-size: 1.5rem; font-weight: 800; text-decoration: none; }
.auth-logo span:last-child { background: var(--gradient-primary); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
.auth-card { width: 100%; padding: 2.5rem; }
.auth-title { font-size: 1.6rem; margin-bottom: 0.4rem; }
.auth-subtitle { color: var(--text-muted); font-size: 0.9rem; margin-bottom: 2rem; }
.auth-form { display: flex; flex-direction: column; gap: 1rem; }
.input-wrapper { position: relative; }
.input-wrapper .form-input { padding-right: 3rem; }
.input-eye { position: absolute; right: 0.75rem; top: 50%; transform: translateY(-50%); background: none; border: none; cursor: pointer; font-size: 1rem; }
.auth-alt { text-align: center; margin-top: 1.5rem; font-size: 0.875rem; color: var(--text-muted); }
.success-box { text-align: center; padding: 2rem; display: flex; flex-direction: column; align-items: center; gap: 0.75rem; }
.success-box h3 { color: var(--accent); }
.form-input.error { border-color: var(--danger); }
</style>
