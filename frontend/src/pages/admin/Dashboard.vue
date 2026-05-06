<template>
  <div class="dashboard-page stagger">
    <!-- Welcome Banner -->
    <div class="welcome-banner mb-4">
      <div class="welcome-content">
        <h1>Selamat Datang, Admin! 👋</h1>
        <p>Pantau performa bisnis katering Anda hari ini dengan data terbaru secara real-time.</p>
      </div>
      <div class="welcome-stats hide-mobile">
        <div class="mini-stat">
          <span class="label">Hari Ini</span>
          <span class="val">{{ statsData?.todayOrders || 0 }} Pesanan</span>
        </div>
      </div>
    </div>

    <!-- Stats Grid -->
    <div class="stats-grid">
      <div v-for="stat in stats" :key="stat.label" class="stat-card card">
        <div class="card-body">
          <div class="stat-header">
            <div class="stat-icon-box" :style="{ color: stat.color, background: stat.bg }">
              <component :is="stat.iconComp" />
            </div>
            <div class="stat-label text-muted text-sm font-semibold">{{ stat.label }}</div>
          </div>
          <div class="stat-value mt-2">{{ stat.value }}</div>
          <div class="stat-trend text-xs mt-1" :class="stat.trendClass">
            {{ stat.trend }}
          </div>
        </div>
      </div>
    </div>

    <!-- Charts Row -->
    <div class="charts-row mt-4">
      <!-- Revenue Chart -->
      <div class="card chart-card">
        <div class="card-body">
          <div class="chart-header flex-between mb-4">
            <div>
              <h3 class="font-bold">📈 Revenue Bulanan</h3>
              <p class="text-xs text-muted">Statistik pendapatan katering tahun {{ currentYear }}</p>
            </div>
            <select v-model="revenueYear" class="form-select" style="width:auto" @change="loadRevenue">
              <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
            </select>
          </div>
          <div class="chart-container">
            <div v-if="revenueLoading" class="skeleton h-full"></div>
            <Line v-else :data="revenueChartData" :options="revenueChartOptions" />
          </div>
        </div>
      </div>

      <!-- Status Distribution -->
      <div class="card chart-card">
        <div class="card-body">
          <h3 class="font-bold mb-1">📊 Status Pesanan</h3>
          <p class="text-xs text-muted mb-4">Distribusi status seluruh pesanan</p>
          <div class="chart-container d-flex align-center">
            <div v-if="statusLoading" class="skeleton h-full"></div>
            <Doughnut v-else :data="statusChartData" :options="statusChartOptions" />
          </div>
        </div>
      </div>
    </div>

    <!-- Bottom Row -->
    <div class="bottom-row mt-4">
      <!-- Recent Orders -->
      <div class="card recent-orders">
        <div class="card-body">
          <div class="flex-between mb-4">
            <div>
              <h3 class="font-bold">🕐 Pesanan Terbaru</h3>
              <p class="text-xs text-muted">10 pesanan masuk paling akhir</p>
            </div>
            <RouterLink to="/admin/orders" class="btn btn-ghost btn-sm">Lihat Semua →</RouterLink>
          </div>
          <div v-if="recentOrders.length" class="orders-table-simple">
            <div class="table-header-simple">
              <span>No. Pesanan</span><span>Customer</span><span>Total</span><span>Status</span>
            </div>
            <div v-for="o in recentOrders" :key="o.id" class="table-row-simple">
              <span class="font-semibold text-sm text-primary">{{ o.order_number }}</span>
              <span class="text-sm">{{ o.profiles?.full_name || '-' }}</span>
              <span class="text-sm font-bold">Rp {{ fmt(o.total_amount) }}</span>
              <OrderStatusBadge :status="o.status" />
            </div>
          </div>
          <div v-else class="text-center py-4 text-muted">Belum ada pesanan</div>
        </div>
      </div>

      <!-- Top Menus -->
      <div class="card top-menus">
        <div class="card-body">
          <h3 class="font-bold mb-1">🔥 Menu Terpopuler</h3>
          <p class="text-xs text-muted mb-4">Menu dengan pesanan terbanyak</p>
          <div v-if="topMenus.length">
            <div v-for="(menu, i) in topMenus" :key="menu.menu_id" class="top-menu-item">
              <div class="top-rank">{{ i + 1 }}</div>
              <img :src="menu.image_url || '/placeholder-food.jpg'" :alt="menu.name" class="top-menu-img" />
              <div class="flex-1">
                <p class="font-semibold text-sm">{{ menu.name }}</p>
                <div class="flex-between">
                  <p class="text-xs text-muted">{{ menu.total_quantity }} porsi dipesan</p>
                  <p class="text-xs font-bold text-primary">Rp {{ fmt(menu.price) }}</p>
                </div>
              </div>
            </div>
          </div>
          <div v-else class="text-center py-4 text-muted">Data menu belum tersedia</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, h } from 'vue'
import { Line, Doughnut } from 'vue-chartjs'
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Tooltip, Legend, Filler } from 'chart.js'
import OrderStatusBadge from '@/components/order/OrderStatusBadge.vue'
import { dashboardApi } from '@/services/api'

// SVG Icons as functional components
const IconOrders = () => h('svg', { width: 20, height: 20, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, viewBox: '0 0 24 24' }, [h('path', { d: 'M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z' })])
const IconClock = () => h('svg', { width: 20, height: 20, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, viewBox: '0 0 24 24' }, [h('path', { d: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' })])
const IconRevenue = () => h('svg', { width: 20, height: 20, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, viewBox: '0 0 24 24' }, [h('path', { d: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z' })])
const IconUsers = () => h('svg', { width: 20, height: 20, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, viewBox: '0 0 24 24' }, [h('path', { d: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z' })])

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Tooltip, Legend, Filler)

const statsData = ref(null)
const revenueData = ref([])
const statusData = ref([])
const recentOrders = ref([])
const topMenus = ref([])
const revenueLoading = ref(true)
const statusLoading = ref(true)
const revenueYear = ref(new Date().getFullYear())
const currentYear = ref(new Date().getFullYear())

const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i)
const months = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Ags','Sep','Okt','Nov','Des']
const fmt = (p) => parseFloat(p || 0).toLocaleString('id-ID')

const stats = computed(() => [
  { 
    iconComp: IconOrders, 
    label: 'Total Pesanan', 
    value: statsData.value?.totalOrders?.toLocaleString() || '0',
    color: '#63B3ED',
    bg: 'rgba(99, 179, 237, 0.12)',
    trend: 'Total masuk',
    trendClass: 'text-info'
  },
  { 
    iconComp: IconClock, 
    label: 'Menunggu', 
    value: statsData.value?.pendingOrders || '0',
    color: '#ECC94B',
    bg: 'rgba(236, 201, 75, 0.12)',
    trend: 'Perlu verifikasi',
    trendClass: 'text-warning'
  },
  { 
    iconComp: IconRevenue, 
    label: 'Revenue (Bulan Ini)', 
    value: 'Rp ' + fmt(statsData.value?.monthRevenue),
    color: '#48BB78',
    bg: 'rgba(72, 187, 120, 0.12)',
    trend: 'Bulan berjalan',
    trendClass: 'text-success'
  },
  { 
    iconComp: IconUsers, 
    label: 'Total Customer', 
    value: statsData.value?.totalCustomers?.toLocaleString() || '0',
    color: '#F687B3',
    bg: 'rgba(246, 135, 179, 0.12)',
    trend: 'Customer terdaftar',
    trendClass: 'text-danger'
  },
])

const revenueChartData = computed(() => ({
  labels: months,
  datasets: [{
    label: 'Revenue (Rp)',
    data: months.map((_, i) => revenueData.value.find(r => r.month === i + 1)?.revenue || 0),
    borderColor: '#FF6B35',
    backgroundColor: 'rgba(255,107,53,0.15)',
    tension: 0.4,
    fill: true,
    pointBackgroundColor: '#FF6B35',
    pointHoverRadius: 6,
    pointRadius: 4,
  }],
}))

const revenueChartOptions = { 
  responsive: true, 
  maintainAspectRatio: false, 
  interaction: { intersect: false, mode: 'index' },
  plugins: { 
    legend: { display: false }, 
    tooltip: { 
      backgroundColor: '#1A202C',
      titleColor: '#F7FAFC',
      bodyColor: '#A0AEC0',
      borderColor: '#FF6B35',
      borderWidth: 1,
      padding: 12,
      cornerRadius: 8,
      callbacks: { label: (c) => ` Rp ${c.raw.toLocaleString('id-ID')}` } 
    } 
  }, 
  scales: { 
    x: { 
      grid: { display: false }, 
      ticks: { color: '#CBD5E0', font: { size: 11 } } 
    }, 
    y: { 
      grid: { color: 'rgba(255,255,255,0.06)' }, 
      ticks: { 
        color: '#CBD5E0', 
        font: { size: 10 },
        callback: (v) => v >= 1000000 ? (v/1000000).toFixed(1) + 'jt' : v.toLocaleString()
      } 
    } 
  } 
}

const statusChartData = computed(() => ({
  labels: statusData.value.map(s => s.status.replace(/_/g, ' ')),
  datasets: [{ 
    data: statusData.value.map(s => s.count), 
    backgroundColor: ['#ECC94B','#63B3ED','#FF6B35','#9F7AEA','#48BB78','#FC8181','#FC8181','#ECC94B'], 
    borderWidth: 2,
    borderColor: '#1C1C28',
    hoverOffset: 12
  }],
}))

const statusChartOptions = { 
  responsive: true, 
  maintainAspectRatio: false, 
  plugins: { 
    legend: { 
      position: 'right', 
      labels: { 
        color: '#CBD5E0', 
        padding: 15, 
        font: { size: 11, weight: '500' },
        usePointStyle: true,
        pointStyle: 'circle'
      } 
    } 
  }, 
  cutout: '70%' 
}

const loadRevenue = async () => {
  revenueLoading.value = true
  const res = await dashboardApi.getRevenue({ year: revenueYear.value })
  revenueData.value = res.data
  revenueLoading.value = false
}

onMounted(async () => {
  const [statsRes, recentRes, topRes, statusRes] = await Promise.all([
    dashboardApi.getStats(),
    dashboardApi.getRecentOrders(),
    dashboardApi.getTopMenus(),
    dashboardApi.getStatusDistribution(),
  ])
  statsData.value = statsRes.data
  recentOrders.value = recentRes.data
  topMenus.value = topRes.data
  statusData.value = statusRes.data
  statusLoading.value = false
  await loadRevenue()
})
</script>

<style scoped>
.dashboard-page { display: flex; flex-direction: column; }

/* Welcome Banner */
.welcome-banner {
  background: var(--gradient-primary);
  border-radius: var(--radius-lg);
  padding: 2rem;
  color: white;
  display: flex;
  justify-content: space-between;
  align-items: center;
  position: relative;
  overflow: hidden;
  box-shadow: var(--shadow-primary);
}
.welcome-banner::after {
  content: '';
  position: absolute;
  top: -20%;
  right: -5%;
  width: 300px;
  height: 300px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 50%;
}
.welcome-content h1 { font-size: 1.75rem; margin-bottom: 0.5rem; }
.welcome-content p { color: rgba(255, 255, 255, 0.85); font-size: 0.95rem; }
.mini-stat { background: rgba(255, 255, 255, 0.15); backdrop-filter: blur(10px); padding: 0.75rem 1.25rem; border-radius: var(--radius-md); display: flex; flex-direction: column; align-items: center; }
.mini-stat .label { font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.05em; opacity: 0.8; }
.mini-stat .val { font-size: 1.1rem; font-weight: 800; }

/* Stats */
.stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1.25rem; }
.stat-card { transition: var(--transition-slow); border: 1px solid var(--border); }
.stat-card:hover { transform: translateY(-5px); border-color: var(--primary); box-shadow: var(--shadow-glow); }
.stat-header { display: flex; align-items: center; gap: 0.75rem; }
.stat-icon-box { width: 42px; height: 42px; border-radius: var(--radius-md); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.stat-value { font-size: 1.75rem; font-weight: 800; color: var(--text-primary); }
.stat-trend { font-weight: 600; }

/* Charts */
.charts-row { display: grid; grid-template-columns: 1.6fr 1fr; gap: 1.25rem; }
.chart-card { border: 1px solid var(--border); }
.chart-container { height: 300px; position: relative; }
.h-full { height: 100%; }

/* Recent Orders */
.bottom-row { display: grid; grid-template-columns: 1.6fr 1fr; gap: 1.25rem; }
.orders-table-simple { display: flex; flex-direction: column; }
.table-header-simple { display: grid; grid-template-columns: 1.5fr 1.2fr 1fr 1.2fr; padding: 0.75rem 0.5rem; border-bottom: 2px solid var(--border); font-size: 0.7rem; font-weight: 700; color: var(--text-muted); text-transform: uppercase; }
.table-row-simple { display: grid; grid-template-columns: 1.5fr 1.2fr 1fr 1.2fr; padding: 1rem 0.5rem; border-bottom: 1px solid var(--border-light); align-items: center; transition: var(--transition); }
.table-row-simple:hover { background: var(--bg-elevated); border-radius: var(--radius-sm); }
.table-row-simple:last-child { border-bottom: none; }

/* Top Menus */
.top-menu-item { display: flex; align-items: center; gap: 1rem; padding: 1rem 0; border-bottom: 1px solid var(--border-light); transition: var(--transition); }
.top-menu-item:hover { transform: translateX(5px); }
.top-menu-item:last-child { border-bottom: none; }
.top-rank { width: 28px; height: 28px; background: var(--primary-100); color: var(--primary); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 0.8rem; flex-shrink: 0; }
.top-menu-img { width: 50px; height: 50px; border-radius: var(--radius-md); object-fit: cover; box-shadow: var(--shadow-sm); }

@media (max-width: 1280px) {
  .stats-grid { grid-template-columns: repeat(2, 1fr); }
  .charts-row, .bottom-row { grid-template-columns: 1fr; }
}

@media (max-width: 768px) {
  .welcome-banner { padding: 1.5rem; }
  .welcome-content h1 { font-size: 1.4rem; }
  .stats-grid { grid-template-columns: 1fr; }
  .chart-container { height: 250px; }
  .table-header-simple, .table-row-simple { grid-template-columns: 1fr 1fr; gap: 0.5rem; }
  .table-header-simple span:nth-child(3), .table-header-simple span:nth-child(4),
  .table-row-simple span:nth-child(3), .table-row-simple div:nth-child(4) { display: none; }
}
</style>

