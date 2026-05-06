<template>
  <div>
    <Navbar />
    <div class="page-wrapper" style="padding-top:var(--nav-height)">
      <div class="container" style="max-width:900px;padding-bottom:4rem">
        <h1 class="mt-4 mb-3">👤 Profil Saya</h1>
        <div class="profile-grid">
          <!-- Sidebar -->
          <div class="profile-sidebar">
            <div class="card card-body text-center">
              <div class="avatar-wrap">
                <img v-if="auth.user?.avatar_url" :src="auth.user.avatar_url" :alt="auth.user.full_name" class="profile-avatar" />
                <div v-else class="profile-avatar-placeholder">{{ initials }}</div>
                <label class="avatar-edit-btn" title="Ubah foto">
                  📷
                  <input type="file" accept="image/*" @change="onAvatarChange" hidden />
                </label>
              </div>
              <h3 class="mt-2">{{ auth.user?.full_name }}</h3>
              <p class="text-sm text-muted">{{ auth.user?.email }}</p>
              <span class="badge mt-2" :class="auth.isAdmin ? 'badge-cooking' : 'badge-completed'">
                {{ auth.isAdmin ? '👑 Admin' : '👤 Customer' }}
              </span>
            </div>
            <nav class="profile-nav card">
              <button v-for="tab in tabs" :key="tab.id" class="profile-nav-item" :class="{ active: activeTab === tab.id }" @click="activeTab = tab.id">
                <span>{{ tab.icon }}</span> {{ tab.label }}
              </button>
            </nav>
          </div>

          <!-- Content -->
          <div class="profile-content">
            <!-- Personal Info -->
            <div v-if="activeTab === 'info'" class="card card-body">
              <h3 class="mb-3">Informasi Pribadi</h3>
              <form @submit.prevent="saveProfile" class="form-cols">
                <div class="form-group">
                  <label class="form-label">Nama Lengkap</label>
                  <input v-model="profileForm.full_name" type="text" class="form-input" />
                </div>
                <div class="form-group">
                  <label class="form-label">Nomor HP</label>
                  <input v-model="profileForm.phone" type="tel" class="form-input" />
                </div>
                <div class="form-group">
                  <label class="form-label">Email</label>
                  <input :value="auth.user?.email" type="email" class="form-input" disabled style="opacity:0.6" />
                </div>
                <button type="submit" class="btn btn-primary" :disabled="savingProfile">
                  {{ savingProfile ? '⏳ Menyimpan...' : '💾 Simpan' }}
                </button>
              </form>
            </div>

            <!-- Addresses -->
            <div v-if="activeTab === 'addresses'" class="card card-body">
              <div class="flex-between mb-3">
                <h3>Alamat Pengiriman</h3>
                <button class="btn btn-primary btn-sm" @click="showAddressForm = true">+ Tambah</button>
              </div>
              <div v-if="!addresses.length" class="text-center text-muted" style="padding:2rem">Belum ada alamat tersimpan</div>
              <div v-for="addr in addresses" :key="addr.id" class="address-item">
                <div>
                  <div class="flex gap-1 mb-1">
                    <span class="badge badge-processing text-xs">{{ addr.label }}</span>
                    <span v-if="addr.is_default" class="badge badge-completed text-xs">Default</span>
                  </div>
                  <p class="font-semibold text-sm">{{ addr.recipient_name }} · {{ addr.phone }}</p>
                  <p class="text-sm text-muted">{{ addr.address }}, {{ addr.city }}</p>
                </div>
                <div class="addr-actions">
                  <button v-if="!addr.is_default" class="btn btn-ghost btn-sm" @click="setDefault(addr.id)">Set Default</button>
                  <button class="btn btn-danger btn-sm btn-icon" @click="deleteAddress(addr.id)">🗑️</button>
                </div>
              </div>
            </div>

            <!-- Change Password -->
            <div v-if="activeTab === 'password'" class="card card-body">
              <h3 class="mb-3">Ubah Password</h3>
              <form @submit.prevent="changePassword" class="form-cols">
                <div class="form-group">
                  <label class="form-label">Password Baru</label>
                  <input v-model="pwdForm.new_password" type="password" class="form-input" minlength="8" required />
                </div>
                <div class="form-group">
                  <label class="form-label">Konfirmasi Password</label>
                  <input v-model="pwdForm.confirm" type="password" class="form-input" required />
                  <p v-if="pwdForm.confirm && pwdForm.new_password !== pwdForm.confirm" class="form-error">Password tidak sama</p>
                </div>
                <button type="submit" class="btn btn-primary" :disabled="changingPwd || pwdForm.new_password !== pwdForm.confirm">
                  {{ changingPwd ? '⏳' : '🔑 Ubah Password' }}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
    <Footer />

    <!-- Add Address Modal -->
    <Modal v-model="showAddressForm" title="Tambah Alamat">
      <form @submit.prevent="addAddress" class="form-cols">
        <div class="form-group"><label class="form-label">Label (Rumah/Kantor)</label><input v-model="addrForm.label" class="form-input" /></div>
        <div class="form-group"><label class="form-label">Nama Penerima</label><input v-model="addrForm.recipient_name" class="form-input" required /></div>
        <div class="form-group"><label class="form-label">No. HP</label><input v-model="addrForm.phone" class="form-input" required /></div>
        <div class="form-group"><label class="form-label">Alamat Lengkap</label><textarea v-model="addrForm.address" class="form-textarea" rows="2" required></textarea></div>
        <div class="form-group"><label class="form-label">Kota</label><input v-model="addrForm.city" class="form-input" required /></div>
      </form>
      <template #footer>
        <button class="btn btn-ghost" @click="showAddressForm = false">Batal</button>
        <button class="btn btn-primary" @click="addAddress">Simpan Alamat</button>
      </template>
    </Modal>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import Navbar from '@/components/common/Navbar.vue'
import Footer from '@/components/common/Footer.vue'
import Modal from '@/components/common/Modal.vue'
import { useAuthStore } from '@/stores/auth.store'
import { addressApi, authApi } from '@/services/api'
import { useToast } from '@/composables/useToast'

const auth = useAuthStore()
const toast = useToast()
const activeTab = ref('info')
const addresses = ref([])
const showAddressForm = ref(false)
const savingProfile = ref(false)
const changingPwd = ref(false)

const tabs = [
  { id: 'info', icon: '👤', label: 'Informasi Pribadi' },
  { id: 'addresses', icon: '📍', label: 'Alamat' },
  { id: 'password', icon: '🔑', label: 'Ubah Password' },
]

const profileForm = ref({ full_name: auth.user?.full_name || '', phone: auth.user?.phone || '' })
const pwdForm = ref({ new_password: '', confirm: '' })
const addrForm = ref({ label: 'Rumah', recipient_name: '', phone: '', address: '', city: '' })

const initials = computed(() => {
  const name = auth.user?.full_name || ''
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
})

const onAvatarChange = async (e) => {
  const file = e.target.files[0]
  if (!file) return
  const fd = new FormData()
  fd.append('avatar', file)
  try { await auth.updateProfile(fd); toast.success('Foto profil diperbarui') }
  catch { toast.error('Gagal update foto') }
}

const saveProfile = async () => {
  savingProfile.value = true
  try {
    const fd = new FormData()
    fd.append('full_name', profileForm.value.full_name)
    fd.append('phone', profileForm.value.phone)
    await auth.updateProfile(fd)
    toast.success('Profil berhasil disimpan')
  } catch { toast.error('Gagal menyimpan') } finally { savingProfile.value = false }
}

const changePassword = async () => {
  changingPwd.value = true
  try {
    await authApi.changePassword({ current_password: '', new_password: pwdForm.value.new_password })
    toast.success('Password berhasil diubah')
    pwdForm.value = { new_password: '', confirm: '' }
  } catch (e) { toast.error(e.message || 'Gagal ubah password') } finally { changingPwd.value = false }
}

const fetchAddresses = async () => { const res = await addressApi.getAll(); addresses.value = res.data }
const setDefault = async (id) => { await addressApi.setDefault(id); await fetchAddresses(); toast.success('Alamat default diperbarui') }
const deleteAddress = async (id) => { if (!confirm('Hapus alamat ini?')) return; await addressApi.delete(id); await fetchAddresses() }
const addAddress = async () => {
  try { await addressApi.create(addrForm.value); await fetchAddresses(); showAddressForm.value = false; toast.success('Alamat ditambahkan') }
  catch (e) { toast.error(e.message || 'Gagal') }
}

onMounted(fetchAddresses)
</script>

<style scoped>
.profile-grid { display: grid; grid-template-columns: 260px 1fr; gap: 2rem; align-items: start; }
.profile-sidebar { position: sticky; top: calc(var(--nav-height) + 1rem); display: flex; flex-direction: column; gap: 1rem; }
.avatar-wrap { position: relative; display: inline-block; margin: 0 auto 0.5rem; }
.profile-avatar { width: 96px; height: 96px; border-radius: 50%; object-fit: cover; border: 3px solid var(--border-accent); }
.profile-avatar-placeholder { width: 96px; height: 96px; border-radius: 50%; background: var(--gradient-primary); color: white; font-size: 2rem; font-weight: 700; display: flex; align-items: center; justify-content: center; border: 3px solid var(--border-accent); }
.avatar-edit-btn { position: absolute; bottom: 2px; right: 2px; width: 28px; height: 28px; border-radius: 50%; background: var(--bg-card); border: 1px solid var(--border); display: flex; align-items: center; justify-content: center; cursor: pointer; font-size: 0.8rem; }
.profile-nav { display: flex; flex-direction: column; gap: 0.1rem; padding: 0.5rem; }
.profile-nav-item { display: flex; align-items: center; gap: 0.75rem; padding: 0.7rem 1rem; border-radius: var(--radius-md); color: var(--text-muted); font-size: 0.875rem; font-weight: 500; cursor: pointer; background: none; border: none; text-align: left; transition: var(--transition); }
.profile-nav-item:hover, .profile-nav-item.active { background: var(--primary-50); color: var(--primary); font-weight: 600; }
.form-cols { display: flex; flex-direction: column; gap: 1rem; }
.address-item { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; padding: 1rem 0; border-bottom: 1px solid var(--border-light); }
.address-item:last-child { border-bottom: none; }
.addr-actions { display: flex; gap: 0.5rem; align-items: center; flex-shrink: 0; }
@media (max-width: 768px) { .profile-grid { grid-template-columns: 1fr; } .profile-sidebar { position: static; } }
</style>
