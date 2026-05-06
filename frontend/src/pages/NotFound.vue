<template>
  <div class="not-found">
    <div class="nf-content">
      <div class="nf-number font-display">404</div>
      <h1>Halaman Tidak Ditemukan</h1>
      <p>Halaman yang Anda cari tidak ada atau telah dipindahkan.</p>
      <RouterLink to="/" class="btn btn-primary btn-lg mt-3">🏠 Kembali ke Beranda</RouterLink>
    </div>
  </div>
</template>

<style scoped>
.not-found { min-height: 100vh; display: flex; align-items: center; justify-content: center; text-align: center; }
.nf-content { display: flex; flex-direction: column; align-items: center; gap: 0.75rem; }
.nf-number { font-size: 8rem; font-weight: 900; background: var(--gradient-primary); -webkit-background-clip: text; -webkit-text-fill-color: transparent; line-height: 1; }
h1 { font-size: 1.75rem; }
p { color: var(--text-muted); }
</style>
