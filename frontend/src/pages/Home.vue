<template>
  <div class="home-page">
    <Navbar />

    <!-- Hero -->
    <section class="hero">
      <div class="hero-bg"></div>
      <div class="container hero-inner">
        <div class="hero-content animate-fade-in">
          <div class="hero-tag">🍽️ Sistem Katering Premium</div>
          <h1 class="hero-title font-display">
            Sajian Lezat<br />untuk Setiap<br />
            <span class="text-gradient">Momen Spesial</span>
          </h1>
          <p class="hero-desc">
            Pesan katering berkualitas tinggi dengan mudah. Dari pesta pernikahan, ulang tahun, hingga acara korporat — kami siap menyajikan yang terbaik.
          </p>
          <div class="hero-actions">
            <RouterLink to="/menu" class="btn btn-primary btn-lg">
              🛒 Pesan Sekarang
            </RouterLink>
            <RouterLink to="/menu" class="btn btn-secondary btn-lg">
              Lihat Menu
            </RouterLink>
          </div>
          <div class="hero-stats">
            <div class="stat-item">
              <span class="stat-num">500+</span>
              <span class="stat-label">Menu Tersedia</span>
            </div>
            <div class="stat-divider"></div>
            <div class="stat-item">
              <span class="stat-num">10K+</span>
              <span class="stat-label">Pelanggan Puas</span>
            </div>
            <div class="stat-divider"></div>
            <div class="stat-item">
              <span class="stat-num">98%</span>
              <span class="stat-label">Rating Kepuasan</span>
            </div>
          </div>
        </div>
        <div class="hero-visual animate-float">
          <div class="hero-card-stack">
            <div class="floating-card card-1">🍛 Nasi Tumpeng</div>
            <div class="floating-card card-2">🍱 Paket Prasmanan</div>
            <div class="floating-card card-3">🎂 Kue Ulang Tahun</div>
          </div>
        </div>
      </div>
    </section>

    <!-- Categories -->
    <section class="section" v-if="menuStore.categories.length">
      <div class="container">
        <div class="section-header text-center">
          <h2>Jelajahi <span class="text-primary">Kategori</span></h2>
          <p>Temukan menu favorit dari berbagai kategori pilihan</p>
        </div>
        <div class="categories-grid stagger">
          <RouterLink
            v-for="cat in menuStore.categories"
            :key="cat.id"
            :to="`/menu?category_id=${cat.id}`"
            class="cat-card"
          >
            <div class="cat-img">
              <img v-if="cat.image_url" :src="cat.image_url" :alt="cat.name" />
              <span v-else class="cat-emoji">🍽️</span>
            </div>
            <span class="cat-name">{{ cat.name }}</span>
          </RouterLink>
        </div>
      </div>
    </section>

    <!-- Featured Menus -->
    <section class="section featured-section">
      <div class="container">
        <div class="section-header flex-between mb-4">
          <div>
            <h2>Menu <span class="text-primary">Unggulan</span></h2>
            <p>Pilihan terpopuler dari pelanggan kami</p>
          </div>
          <RouterLink to="/menu" class="btn btn-outline">Lihat Semua →</RouterLink>
        </div>
        <div v-if="loading" class="grid grid-auto">
          <div v-for="i in 4" :key="i" class="skeleton" style="height:340px;border-radius:var(--radius-lg)"></div>
        </div>
        <div v-else class="grid grid-auto stagger">
          <MenuCard v-for="menu in featuredMenus" :key="menu.id" :menu="menu" />
        </div>
      </div>
    </section>

    <!-- How It Works -->
    <section class="section how-section">
      <div class="container">
        <div class="section-header text-center mb-4">
          <h2>Cara <span class="text-primary">Pemesanan</span></h2>
          <p>Mudah, cepat, dan dapat diandalkan</p>
        </div>
        <div class="steps-grid stagger">
          <div v-for="step in steps" :key="step.num" class="step-card">
            <div class="step-num">{{ step.num }}</div>
            <div class="step-icon">{{ step.icon }}</div>
            <h3>{{ step.title }}</h3>
            <p>{{ step.desc }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- CTA -->
    <section class="section cta-section">
      <div class="container">
        <div class="cta-box">
          <h2 class="font-display">Siap Memesan?</h2>
          <p>Daftar sekarang dan nikmati kemudahan memesan katering premium</p>
          <RouterLink v-if="!auth.isLoggedIn" to="/register" class="btn btn-primary btn-lg">
            Daftar Gratis 🚀
          </RouterLink>
          <RouterLink v-else to="/menu" class="btn btn-primary btn-lg">
            Mulai Pesan 🛒
          </RouterLink>
        </div>
      </div>
    </section>

    <Footer />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import Navbar from '@/components/common/Navbar.vue'
import Footer from '@/components/common/Footer.vue'
import MenuCard from '@/components/menu/MenuCard.vue'
import { useMenuStore } from '@/stores/menu.store'
import { useAuthStore } from '@/stores/auth.store'

const menuStore = useMenuStore()
const auth = useAuthStore()
const featuredMenus = ref([])
const loading = ref(true)

const steps = [
  { num: '01', icon: '🔍', title: 'Pilih Menu', desc: 'Browse ratusan menu lezat yang tersedia' },
  { num: '02', icon: '🛒', title: 'Tambah Keranjang', desc: 'Pilih menu favorit dan tentukan jumlah pesanan' },
  { num: '03', icon: '📋', title: 'Checkout', desc: 'Isi detail pengiriman dan jadwal pesan' },
  { num: '04', icon: '💳', title: 'Bayar & Selesai', desc: 'Bayar via transfer atau payment gateway' },
]

onMounted(async () => {
  await Promise.all([
    menuStore.fetchCategories(),
    (async () => {
      const res = await import('@/services/api').then(m => m.menuApi.getAll({ featured: 'true', limit: 8 }))
      featuredMenus.value = res.data
    })(),
  ])
  loading.value = false
})
</script>

<style scoped>
.home-page { min-height: 100vh; }
.hero { min-height: 100vh; display: flex; align-items: center; position: relative; overflow: hidden; padding-top: var(--nav-height); }
.hero-bg { position: absolute; inset: 0; background: radial-gradient(ellipse at 70% 50%, rgba(255,107,53,0.12) 0%, transparent 60%), radial-gradient(ellipse at 10% 80%, rgba(255,107,53,0.06) 0%, transparent 50%); }
.hero-inner { display: grid; grid-template-columns: 1fr 1fr; gap: 4rem; align-items: center; padding: 5rem 1.5rem; }
.hero-tag { display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.4rem 1rem; background: var(--primary-50); border: 1px solid var(--border-accent); border-radius: var(--radius-full); font-size: 0.85rem; font-weight: 600; color: var(--primary); margin-bottom: 1.5rem; }
.hero-title { font-size: clamp(2.5rem, 5vw, 4rem); line-height: 1.1; margin-bottom: 1.5rem; }
.text-gradient { background: var(--gradient-primary); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
.hero-desc { font-size: 1.1rem; line-height: 1.7; max-width: 500px; margin-bottom: 2rem; }
.hero-actions { display: flex; gap: 1rem; flex-wrap: wrap; margin-bottom: 3rem; }
.hero-stats { display: flex; align-items: center; gap: 2rem; }
.stat-item { display: flex; flex-direction: column; }
.stat-num { font-size: 1.75rem; font-weight: 800; background: var(--gradient-primary); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
.stat-label { font-size: 0.8rem; color: var(--text-muted); }
.stat-divider { width: 1px; height: 40px; background: var(--border); }
.hero-visual { display: flex; justify-content: center; align-items: center; }
.hero-card-stack { position: relative; width: 280px; height: 320px; }
.floating-card { position: absolute; background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 1rem 1.5rem; font-weight: 600; font-size: 0.9rem; box-shadow: var(--shadow-md); white-space: nowrap; }
.card-1 { top: 20px; left: 0; color: var(--primary); border-color: var(--border-accent); animation: float 3s ease-in-out infinite; }
.card-2 { top: 110px; right: 0; animation: float 3s ease-in-out 1s infinite; }
.card-3 { bottom: 20px; left: 20px; animation: float 3s ease-in-out 2s infinite; }
.section-header { margin-bottom: 3rem; }
.section-header h2 { margin-bottom: 0.5rem; }
.categories-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 1rem; }
.cat-card { display: flex; flex-direction: column; align-items: center; gap: 0.75rem; padding: 1.5rem 1rem; background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-lg); text-decoration: none; transition: var(--transition); }
.cat-card:hover { border-color: var(--border-accent); transform: translateY(-4px); box-shadow: var(--shadow-primary); }
.cat-img { width: 60px; height: 60px; border-radius: 50%; overflow: hidden; background: var(--bg-elevated); display: flex; align-items: center; justify-content: center; font-size: 1.75rem; }
.cat-img img { width: 100%; height: 100%; object-fit: cover; }
.cat-name { font-size: 0.85rem; font-weight: 600; color: var(--text-primary); text-align: center; }
.featured-section { background: var(--bg-secondary); }
.how-section { }
.steps-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 2rem; }
.step-card { text-align: center; padding: 2rem 1.5rem; background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-lg); transition: var(--transition); }
.step-card:hover { border-color: var(--border-accent); transform: translateY(-4px); }
.step-num { font-size: 3rem; font-weight: 900; background: var(--gradient-primary); -webkit-background-clip: text; -webkit-text-fill-color: transparent; line-height: 1; margin-bottom: 0.5rem; }
.step-icon { font-size: 2rem; margin-bottom: 0.75rem; }
.step-card h3 { font-size: 1rem; margin-bottom: 0.5rem; }
.step-card p { font-size: 0.85rem; color: var(--text-muted); }
.cta-section { }
.cta-box { text-align: center; padding: 4rem 2rem; background: var(--gradient-card); border: 1px solid var(--border-accent); border-radius: var(--radius-xl); box-shadow: var(--shadow-glow); }
.cta-box h2 { font-size: 2.5rem; margin-bottom: 1rem; }
.cta-box p { color: var(--text-secondary); margin-bottom: 2rem; font-size: 1.1rem; }
@media (max-width: 768px) { .hero-inner { grid-template-columns: 1fr; text-align: center; padding: 3rem 1rem; } .hero-desc { margin: 0 auto 2rem; } .hero-actions { justify-content: center; } .hero-stats { justify-content: center; flex-wrap: wrap; gap: 1rem; } .hero-visual { display: none; } }
</style>
