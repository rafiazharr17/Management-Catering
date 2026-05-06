<template>
  <footer class="footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-brand">
          <div class="footer-logo">
            <span>🍽️</span>
            <span class="font-display">CateringPro</span>
          </div>
          <p class="footer-desc">Platform manajemen katering terpercaya untuk berbagai kebutuhan acara Anda.</p>
          <div class="footer-socials">
            <a href="#" class="social-btn">📘</a>
            <a href="#" class="social-btn">📸</a>
            <a href="#" class="social-btn">🐦</a>
          </div>
        </div>
        <div class="footer-links">
          <h4>Menu</h4>
          <RouterLink to="/">Beranda</RouterLink>
          <RouterLink to="/menu">Menu Katering</RouterLink>
          <RouterLink to="/cart">Keranjang</RouterLink>
          <RouterLink to="/orders">Pesanan Saya</RouterLink>
        </div>
        <div class="footer-links">
          <h4>Akun</h4>
          <RouterLink to="/login">Masuk</RouterLink>
          <RouterLink to="/register">Daftar</RouterLink>
          <RouterLink to="/profile">Profil</RouterLink>
        </div>
        <div class="footer-contact">
          <h4>Kontak</h4>
          <p>📍 Jl. Katering Indah No. 1</p>
          <p>📞 +62 812-3456-7890</p>
          <p>📧 hello@cateringpro.id</p>
          <p>⏰ Senin–Sabtu, 08:00–20:00</p>
        </div>
      </div>
      <div class="footer-bottom">
        <p>© {{ new Date().getFullYear() }} CateringPro. All rights reserved.</p>
        <p>Made with ❤️ in Indonesia</p>
      </div>
    </div>
  </footer>
</template>

<script setup></script>

<style scoped>
.footer { background: var(--bg-secondary); border-top: 1px solid var(--border); padding: 4rem 0 2rem; margin-top: 4rem; }
.footer-grid { display: grid; grid-template-columns: 2fr 1fr 1fr 1.5fr; gap: 3rem; margin-bottom: 3rem; }
.footer-logo { display: flex; align-items: center; gap: 0.5rem; font-size: 1.3rem; font-weight: 800; margin-bottom: 1rem; }
.footer-logo span:last-child { background: var(--gradient-primary); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
.footer-desc { font-size: 0.875rem; color: var(--text-muted); line-height: 1.7; margin-bottom: 1.25rem; }
.footer-socials { display: flex; gap: 0.5rem; }
.social-btn { width: 36px; height: 36px; border-radius: 50%; background: var(--bg-elevated); border: 1px solid var(--border); display: flex; align-items: center; justify-content: center; font-size: 1rem; transition: var(--transition); }
.social-btn:hover { border-color: var(--primary); background: var(--primary-50); }
.footer-links h4, .footer-contact h4 { font-size: 0.875rem; font-weight: 700; color: var(--text-primary); margin-bottom: 1rem; text-transform: uppercase; letter-spacing: 0.06em; }
.footer-links { display: flex; flex-direction: column; gap: 0.625rem; }
.footer-links a { font-size: 0.875rem; color: var(--text-muted); transition: var(--transition); }
.footer-links a:hover { color: var(--primary); }
.footer-contact { display: flex; flex-direction: column; gap: 0.5rem; }
.footer-contact p { font-size: 0.875rem; color: var(--text-muted); }
.footer-bottom { border-top: 1px solid var(--border); padding-top: 1.5rem; display: flex; justify-content: space-between; align-items: center; font-size: 0.8rem; color: var(--text-muted); }
@media (max-width: 1024px) { .footer-grid { grid-template-columns: 1fr 1fr; gap: 2rem; } }
@media (max-width: 640px) { .footer-grid { grid-template-columns: 1fr; } .footer-bottom { flex-direction: column; gap: 0.5rem; text-align: center; } }
</style>
