require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

// ─── Supabase Admin Client ────────────────────────────────────
const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

// ─── Seed Data ───────────────────────────────────────────────
const ADMIN_ACCOUNTS = [
  {
    email: 'admin@cateringpro.id',
    password: 'Admin@12345',
    full_name: 'Super Admin',
    phone: '081234567890',
    role: 'admin',
  },
  {
    email: 'manager@cateringpro.id',
    password: 'Manager@12345',
    full_name: 'Manager Katering',
    phone: '081234567891',
    role: 'admin',
  },
];

const DEMO_CUSTOMER = {
  email: 'customer@cateringpro.id',
  password: 'Customer@12345',
  full_name: 'Demo Customer',
  phone: '081234567892',
  role: 'customer',
};

// ─── Helper ──────────────────────────────────────────────────
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
  bold: '\x1b[1m',
};

const log = {
  info:    (msg) => console.log(`${colors.cyan}ℹ️  ${msg}${colors.reset}`),
  success: (msg) => console.log(`${colors.green}✅  ${msg}${colors.reset}`),
  warn:    (msg) => console.log(`${colors.yellow}⚠️  ${msg}${colors.reset}`),
  error:   (msg) => console.log(`${colors.red}❌  ${msg}${colors.reset}`),
  title:   (msg) => console.log(`\n${colors.bold}${colors.cyan}${msg}${colors.reset}`),
  divider: ()    => console.log('─'.repeat(55)),
};

// ─── Create User ─────────────────────────────────────────────
async function createUser({ email, password, full_name, phone, role }) {
  log.info(`Membuat akun: ${email} (${role})...`);

  // 1. Cek apakah user sudah ada
  const { data: existingUsers } = await supabaseAdmin.auth.admin.listUsers();
  const existing = existingUsers?.users?.find((u) => u.email === email);

  if (existing) {
    log.warn(`User ${email} sudah ada — update role profil saja.`);

    // Update profile role jika diperlukan
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .update({ full_name, phone, role })
      .eq('id', existing.id);

    if (profileError) {
      log.error(`Gagal update profil ${email}: ${profileError.message}`);
    } else {
      log.success(`Profil ${email} diperbarui → role: ${role}`);
    }
    return existing;
  }

  // 2. Buat user baru di Supabase Auth
  const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true, // langsung verify email
    user_metadata: { full_name, phone, role },
  });

  if (authError) {
    log.error(`Gagal buat auth user ${email}: ${authError.message}`);
    return null;
  }

  const userId = authData.user.id;
  log.info(`Auth user dibuat dengan ID: ${userId}`);

  // 3. Upsert profile dengan role yang benar
  // (trigger handle_new_user sudah membuat profile, tapi kita pastikan role benar)
  const { error: profileError } = await supabaseAdmin
    .from('profiles')
    .upsert({
      id: userId,
      full_name,
      phone,
      role,
    }, { onConflict: 'id' });

  if (profileError) {
    log.error(`Gagal upsert profil ${email}: ${profileError.message}`);
  } else {
    log.success(`Profil ${email} berhasil dibuat → role: ${role}`);
  }

  // 4. Buat cart untuk customer
  if (role === 'customer') {
    const { error: cartError } = await supabaseAdmin
      .from('carts')
      .upsert({ user_id: userId }, { onConflict: 'user_id' });

    if (cartError) {
      log.warn(`Gagal buat cart untuk ${email}: ${cartError.message}`);
    } else {
      log.info(`Cart dibuat untuk customer ${email}`);
    }
  }

  return authData.user;
}

// ─── Seed Categories ─────────────────────────────────────────
async function seedCategories() {
  log.title('📂 Seeding Kategori Menu...');

  const categories = [
    { name: 'Nasi & Bubur', slug: 'nasi-bubur', description: 'Aneka hidangan berbasis nasi dan bubur' },
    { name: 'Lauk Pauk', slug: 'lauk-pauk', description: 'Pilihan lauk pauk lezat' },
    { name: 'Sayur & Sup', slug: 'sayur-sup', description: 'Hidangan sayuran dan sup segar' },
    { name: 'Snack & Kue', slug: 'snack-kue', description: 'Aneka camilan dan kue tradisional' },
    { name: 'Minuman', slug: 'minuman', description: 'Pilihan minuman segar' },
    { name: 'Paket Prasmanan', slug: 'paket-prasmanan', description: 'Paket lengkap untuk acara prasmanan' },
  ];

  for (const cat of categories) {
    const { data: existing } = await supabaseAdmin
      .from('categories')
      .select('id')
      .eq('slug', cat.slug)
      .single();

    if (existing) {
      log.warn(`Kategori "${cat.name}" sudah ada, skip.`);
      continue;
    }

    const { error } = await supabaseAdmin
      .from('categories')
      .insert({ ...cat, is_active: true });

    if (error) {
      log.error(`Gagal buat kategori "${cat.name}": ${error.message}`);
    } else {
      log.success(`Kategori "${cat.name}" dibuat`);
    }
  }
}

// ─── Seed Sample Menus ───────────────────────────────────────
async function seedMenus() {
  log.title('🍽️  Seeding Menu Contoh...');

  // Ambil kategori
  const { data: categories } = await supabaseAdmin.from('categories').select('id, slug');
  const catMap = Object.fromEntries(categories?.map((c) => [c.slug, c.id]) || []);

  const menus = [
    { name: 'Nasi Putih', slug: `nasi-putih-${Date.now()}`, price: 5000, category_slug: 'nasi-bubur', description: 'Nasi putih pulen berkualitas', status: 'available', min_order: 10, is_featured: false },
    { name: 'Nasi Kuning', slug: `nasi-kuning-${Date.now()}`, price: 8000, category_slug: 'nasi-bubur', description: 'Nasi kuning gurih dengan bumbu rempah', status: 'available', min_order: 10, is_featured: true },
    { name: 'Ayam Goreng Kremes', slug: `ayam-goreng-${Date.now()}`, price: 25000, category_slug: 'lauk-pauk', description: 'Ayam goreng renyah dengan kremes gurih', status: 'available', min_order: 5, is_featured: true },
    { name: 'Rendang Sapi', slug: `rendang-sapi-${Date.now()}`, price: 35000, category_slug: 'lauk-pauk', description: 'Rendang sapi autentik Minang yang kaya rempah', status: 'available', min_order: 5, is_featured: true },
    { name: 'Sop Buntut', slug: `sop-buntut-${Date.now()}`, price: 45000, category_slug: 'sayur-sup', description: 'Sop buntut sapi yang gurih dan menghangatkan', status: 'available', min_order: 5, is_featured: false },
    { name: 'Capcay Goreng', slug: `capcay-${Date.now()}`, price: 18000, category_slug: 'sayur-sup', description: 'Tumis sayuran segar beragam warna', status: 'available', min_order: 5, is_featured: false },
    { name: 'Lumpia Goreng', slug: `lumpia-${Date.now()}`, price: 3500, category_slug: 'snack-kue', description: 'Lumpia goreng crispy isi sayuran', status: 'available', min_order: 20, is_featured: false },
    { name: 'Es Teh Manis', slug: `es-teh-${Date.now()}`, price: 5000, category_slug: 'minuman', description: 'Es teh manis segar', status: 'available', min_order: 10, is_featured: false },
    {
      name: 'Paket Prasmanan 50 Orang',
      slug: `paket-50-${Date.now()}`,
      price: 1500000,
      category_slug: 'paket-prasmanan',
      description: 'Paket lengkap prasmanan untuk 50 orang: nasi, 3 lauk, 2 sayur, snack, minuman',
      status: 'available',
      min_order: 1,
      is_featured: true,
    },
    {
      name: 'Paket Prasmanan 100 Orang',
      slug: `paket-100-${Date.now()}`,
      price: 2800000,
      category_slug: 'paket-prasmanan',
      description: 'Paket prasmanan premium untuk 100 orang dengan 4 lauk pilihan',
      status: 'available',
      min_order: 1,
      is_featured: true,
    },
  ];

  for (const menu of menus) {
    const categoryId = catMap[menu.category_slug];
    if (!categoryId) {
      log.warn(`Kategori "${menu.category_slug}" tidak ditemukan untuk menu "${menu.name}"`);
      continue;
    }

    const { error } = await supabaseAdmin.from('menus').insert({
      name: menu.name,
      slug: menu.slug,
      price: menu.price,
      category_id: categoryId,
      description: menu.description,
      status: menu.status,
      min_order: menu.min_order,
      is_featured: menu.is_featured,
    });

    if (error) {
      log.error(`Gagal buat menu "${menu.name}": ${error.message}`);
    } else {
      log.success(`Menu "${menu.name}" (Rp ${menu.price.toLocaleString('id-ID')}) dibuat`);
    }
  }
}

// ─── Seed Promo ──────────────────────────────────────────────
async function seedPromos() {
  log.title('🎁 Seeding Promo...');

  const promos = [
    {
      code: 'WELCOME10',
      description: 'Diskon 10% untuk pelanggan baru',
      discount_type: 'percentage',
      discount_value: 10,
      min_order: 50000,
      max_discount: 50000,
      max_uses: 100,
      valid_from: new Date().toISOString(),
      valid_until: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
      is_active: true,
    },
    {
      code: 'HEMAT50K',
      description: 'Potongan Rp 50.000 untuk pesanan di atas Rp 300.000',
      discount_type: 'fixed',
      discount_value: 50000,
      min_order: 300000,
      max_uses: 50,
      valid_from: new Date().toISOString(),
      valid_until: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      is_active: true,
    },
    {
      code: 'PRASMANAN20',
      description: 'Diskon 20% untuk paket prasmanan',
      discount_type: 'percentage',
      discount_value: 20,
      min_order: 1000000,
      max_discount: 300000,
      max_uses: 20,
      valid_from: new Date().toISOString(),
      valid_until: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
      is_active: true,
    },
  ];

  for (const promo of promos) {
    const { data: existing } = await supabaseAdmin
      .from('promos')
      .select('id')
      .eq('code', promo.code)
      .single();

    if (existing) {
      log.warn(`Promo "${promo.code}" sudah ada, skip.`);
      continue;
    }

    const { error } = await supabaseAdmin.from('promos').insert(promo);
    if (error) {
      log.error(`Gagal buat promo "${promo.code}": ${error.message}`);
    } else {
      log.success(`Promo "${promo.code}" dibuat`);
    }
  }
}

// ─── Main Seeder ─────────────────────────────────────────────
async function main() {
  log.divider();
  console.log(`${colors.bold}${colors.cyan}🌱 CateringPro Database Seeder${colors.reset}`);
  log.divider();

  // Validasi environment
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    log.error('SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diisi di .env');
    process.exit(1);
  }

  // ── Seed Admin Accounts ──────────────────────────────────
  log.title('👑 Seeding Admin Accounts...');
  const adminResults = [];
  for (const admin of ADMIN_ACCOUNTS) {
    const result = await createUser(admin);
    if (result) adminResults.push({ email: admin.email, password: admin.password, role: admin.role });
  }

  // ── Seed Demo Customer ───────────────────────────────────
  log.title('👤 Seeding Demo Customer...');
  const customerResult = await createUser(DEMO_CUSTOMER);

  // ── Seed Categories ──────────────────────────────────────
  await seedCategories();

  // ── Seed Menus ───────────────────────────────────────────
  await seedMenus();

  // ── Seed Promos ──────────────────────────────────────────
  await seedPromos();

  // ── Summary ──────────────────────────────────────────────
  log.divider();
  console.log(`\n${colors.bold}${colors.green}🎉 Seeding selesai!${colors.reset}\n`);

  console.log(`${colors.bold}📋 Akun yang Dibuat:${colors.reset}`);
  log.divider();

  for (const acc of [...adminResults]) {
    console.log(`  ${colors.cyan}Role    :${colors.reset} ${acc.role.toUpperCase()}`);
    console.log(`  ${colors.cyan}Email   :${colors.reset} ${acc.email}`);
    console.log(`  ${colors.cyan}Password:${colors.reset} ${acc.password}`);
    console.log();
  }

  if (customerResult) {
    console.log(`  ${colors.cyan}Role    :${colors.reset} CUSTOMER`);
    console.log(`  ${colors.cyan}Email   :${colors.reset} ${DEMO_CUSTOMER.email}`);
    console.log(`  ${colors.cyan}Password:${colors.reset} ${DEMO_CUSTOMER.password}`);
    console.log();
  }

  log.divider();
  console.log(`${colors.cyan}🌐 Frontend :${colors.reset} http://localhost:5173`);
  console.log(`${colors.cyan}📚 API Docs :${colors.reset} http://localhost:5000/api/docs`);
  console.log(`${colors.cyan}👑 Admin    :${colors.reset} http://localhost:5173/admin`);
  log.divider();

  process.exit(0);
}

main().catch((err) => {
  log.error(`Seeder gagal: ${err.message}`);
  console.error(err);
  process.exit(1);
});
