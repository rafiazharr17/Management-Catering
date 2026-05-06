# 🍽️ CateringPro — Sistem Manajemen Katering Full-Stack

Aplikasi manajemen katering berbasis web yang production-ready menggunakan **Vue 3**, **Express.js**, dan **Supabase**.

---

## 📋 Daftar Isi

- [Fitur](#-fitur)
- [Tech Stack](#-tech-stack)
- [Struktur Project](#-struktur-project)
- [Setup Database (Supabase)](#-setup-database-supabase)
- [Setup Backend](#-setup-backend)
- [Setup Frontend](#-setup-frontend)
- [Konfigurasi Environment](#-konfigurasi-environment)
- [Menjalankan Aplikasi](#-menjalankan-aplikasi)
- [API Documentation](#-api-documentation)
- [Deployment](#-deployment)

---

## ✨ Fitur

### Customer
- ✅ Registrasi & Login (Supabase Auth)
- ✅ Browse & cari menu dengan filter kategori
- ✅ Keranjang belanja (cart)
- ✅ Checkout dengan pemilihan alamat & jadwal pengiriman
- ✅ Input kode promo & diskon
- ✅ Pembayaran via **Transfer Manual** (upload bukti) atau **Midtrans** (QRIS/VA/E-Wallet)
- ✅ Riwayat & detail pesanan
- ✅ Pembatalan pesanan (hanya status `pending` / `processing`)
- ✅ Multi-alamat pengiriman
- ✅ Review & rating menu
- ✅ Notifikasi realtime (Supabase Realtime)

### Admin
- ✅ Dashboard dengan statistik, grafik revenue, top menu
- ✅ Manajemen menu (CRUD + upload foto)
- ✅ Manajemen kategori
- ✅ Manajemen pesanan & update status
- ✅ Verifikasi pembayaran manual (approve/reject)
- ✅ Manajemen promo & diskon
- ✅ Data customer
- ✅ Audit trail (order logs)

### Keamanan
- ✅ Supabase Auth + JWT
- ✅ Row Level Security (RLS)
- ✅ Role-based access control
- ✅ Validasi input (express-validator)
- ✅ Rate limiting & Helmet

---

## 🛠️ Tech Stack

| Layer | Teknologi |
|-------|-----------|
| Frontend | Vue 3, Vite, Pinia, Vue Router, Chart.js |
| Backend | Node.js, Express.js |
| Database | Supabase (PostgreSQL) |
| Auth | Supabase Auth |
| Storage | Supabase Storage |
| Payment | Midtrans Snap (Sandbox) + Manual Transfer |
| Realtime | Supabase Realtime |
| Docs | Swagger UI |

---

## 📁 Struktur Project

```
Catering/
├── backend/
│   ├── src/
│   │   ├── config/          # supabase, midtrans, swagger, logger
│   │   ├── controllers/     # business logic per resource
│   │   ├── middlewares/     # auth, role, validate, upload, error
│   │   ├── routes/          # REST endpoint definitions
│   │   ├── services/        # storage, notification services
│   │   └── app.js
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── assets/          # CSS design system
│   │   ├── components/      # common, menu, order, admin
│   │   ├── composables/     # useToast
│   │   ├── layouts/         # AdminLayout
│   │   ├── pages/           # all pages + admin/
│   │   ├── router/          # Vue Router
│   │   ├── services/        # API service layer
│   │   ├── stores/          # Pinia stores
│   │   └── App.vue
│   ├── .env.example
│   └── package.json
│
├── docs/
│   ├── schema.sql           # Database schema
│   ├── rls_policies.sql     # Row Level Security policies
│   └── storage_setup.sql    # Storage buckets & policies
│
└── README.md
```

---

## 🗄️ Setup Database (Supabase)

### 1. Buat Project Supabase

1. Buka [https://supabase.com](https://supabase.com) → **New Project**
2. Catat **Project URL**, **anon key**, dan **service_role key**

### 2. Jalankan SQL Schema

Di **Supabase Dashboard → SQL Editor**, jalankan file-file berikut secara berurutan:

```bash
# 1. Buat semua tabel
docs/schema.sql

# 2. Aktifkan RLS dan buat policies
docs/rls_policies.sql

# 3. Setup storage buckets
docs/storage_setup.sql
```

### 3. Konfigurasi Supabase Auth

Di **Authentication → Settings**:
- **Site URL**: `http://localhost:5173`
- **Redirect URLs**: `http://localhost:5173/**`
- Aktifkan **Email provider**

### 4. Buat Admin User Pertama

Di **SQL Editor**, jalankan:
```sql
-- Setelah mendaftar via aplikasi, update role menjadi admin
UPDATE public.profiles
SET role = 'admin'
WHERE id = 'user-uuid-disini';
```

---

## ⚙️ Setup Backend

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Konfigurasi Environment

```bash
cp .env.example .env
```

Edit `.env`:

```env
PORT=5000
NODE_ENV=development

# Supabase
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_ANON_KEY=eyJxxx...
SUPABASE_SERVICE_ROLE_KEY=eyJxxx...

# Midtrans Sandbox
MIDTRANS_SERVER_KEY=SB-Mid-server-xxxx
MIDTRANS_CLIENT_KEY=SB-Mid-client-xxxx
MIDTRANS_IS_PRODUCTION=false

# CORS
FRONTEND_URL=http://localhost:5173

# Storage Bucket Names
SUPABASE_STORAGE_MENU_BUCKET=menu-images
SUPABASE_STORAGE_PAYMENT_BUCKET=payment-proofs
```

### 3. Mendapatkan Midtrans Sandbox Key

1. Daftar di [https://dashboard.sandbox.midtrans.com](https://dashboard.sandbox.midtrans.com)
2. **Settings → Access Keys** → salin **Server Key** dan **Client Key**

---

## 🖥️ Setup Frontend

### 1. Install Dependencies

```bash
cd frontend
npm install
```

### 2. Konfigurasi Environment

```bash
cp .env.example .env
```

Edit `.env`:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJxxx...
VITE_MIDTRANS_CLIENT_KEY=SB-Mid-client-xxxx
VITE_MIDTRANS_SNAP_URL=https://app.sandbox.midtrans.com/snap/snap.js
```

---

## 🚀 Menjalankan Aplikasi

### Development Mode

**Terminal 1 — Backend:**
```bash
cd backend
npm run dev
# Server berjalan di http://localhost:5000
# API Docs: http://localhost:5000/api/docs
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
# Berjalan di http://localhost:5173
```

### Akun Demo (via Seeder)

Jalankan seeder untuk membuat akun admin, customer demo, kategori, menu, dan promo secara otomatis:

```bash
cd backend
npm run seed
```

Output seeder akan menampilkan kredensial akun yang berhasil dibuat:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@cateringpro.id | Admin@12345 |
| Admin | manager@cateringpro.id | Manager@12345 |
| Customer | customer@cateringpro.id | Customer@12345 |

> Seeder aman dijalankan berulang kali — akun yang sudah ada tidak akan duplikat, hanya diperbarui.

---

## 📚 API Documentation

Setelah backend berjalan, buka:

```
http://localhost:5000/api/docs
```

### Endpoint Utama

| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| POST | `/api/auth/register` | Daftar akun |
| POST | `/api/auth/login` | Login |
| GET | `/api/menus` | Daftar menu (filter, search, pagination) |
| GET | `/api/cart` | Ambil keranjang |
| POST | `/api/cart/items` | Tambah item ke keranjang |
| POST | `/api/orders` | Buat pesanan |
| PATCH | `/api/orders/:id/cancel` | **Batalkan pesanan** |
| PATCH | `/api/orders/:id/status` | Update status (Admin) |
| POST | `/api/payments/manual` | Upload bukti bayar |
| POST | `/api/payments/midtrans/token` | Get Midtrans snap token |
| POST | `/api/payments/midtrans/notification` | Webhook Midtrans |
| PATCH | `/api/payments/:id/verify` | Verifikasi pembayaran (Admin) |
| GET | `/api/dashboard/stats` | Statistik admin |

### Logika Pembatalan Pesanan (PATCH `/api/orders/:id/cancel`)

```
Request Body: { "cancel_reason": "string (min 5 karakter)" }

Rules:
- Customer: hanya bisa batalkan status "pending" atau "processing"
- Admin: bisa batalkan status "pending", "processing", "cooking"
- Jika sudah ada pembayaran → status jadi "refund_pending"
- Jika belum bayar → status jadi "cancelled_by_customer" / "cancelled_by_admin"
- Disimpan: cancel_reason, cancelled_at, cancelled_by
- Dibuat entry di order_logs (audit trail)
```

---

## 🔒 Row Level Security

Policies yang diimplementasikan:

| Tabel | Akses Customer | Akses Admin |
|-------|---------------|-------------|
| profiles | Baca/edit profil sendiri | Baca semua |
| menus | Baca menu available | Full CRUD |
| orders | CRUD pesanan sendiri | Full access |
| cart/cart_items | Akses cart sendiri | - |
| payments | Lihat payment sendiri | Full access |
| notifications | Lihat notif sendiri | - |

---

## 🌐 Deployment

### Backend (Railway / Render / VPS)

```bash
cd backend
npm start
```

Set environment variables sesuai `.env.example` di platform deployment.

### Frontend (Vercel / Netlify)

```bash
cd frontend
npm run build
# Output: dist/
```

Konfigurasi:
- **Build command**: `npm run build`
- **Output directory**: `dist`
- **Environment variables**: sesuai `.env.example`

### Supabase Production

1. Buat project Supabase terpisah untuk production
2. Jalankan ulang semua SQL schema
3. Update `SUPABASE_URL` dan keys di environment variables
4. Set `MIDTRANS_IS_PRODUCTION=true` dan gunakan production keys

---

## 🔔 Fitur Realtime

Supabase Realtime digunakan untuk:
- **Notifikasi baru** untuk user saat pesanan diperbarui
- Channel: `notifications:{user_id}`
- Subscribe otomatis saat user login

---

## 📊 ERD Ringkas

```
auth.users (Supabase) ──── profiles
                              │
                    ┌─────────┼──────────┐
                    │         │          │
                  carts   orders    addresses
                    │         │
              cart_items   order_items
                              │
                    ┌─────────┼──────────┐
                    │         │          │
                payments  order_logs  reviews
                              │
                           menus ──── categories
                              │
                           promos
```

---

## 🤝 Kontribusi

1. Fork repository
2. Buat branch fitur: `git checkout -b feature/nama-fitur`
3. Commit: `git commit -m 'feat: tambah fitur X'`
4. Push: `git push origin feature/nama-fitur`
5. Buat Pull Request

---

## 📄 Lisensi

MIT License © 2024 CateringPro
