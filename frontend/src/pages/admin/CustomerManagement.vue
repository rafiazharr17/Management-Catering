<template>
  <div>
    <div class="flex-between mb-3">
      <h2>Data Customer</h2>
      <input v-model="search" type="text" class="form-input" style="width:250px" placeholder="Cari customer..." @input="debounce" />
    </div>
    <div class="card overflow-hidden">
      <table class="data-table">
        <thead>
          <tr><th>Customer</th><th>Email</th><th>No. HP</th><th>Total Pesanan</th><th>Bergabung</th></tr>
        </thead>
        <tbody>
          <tr v-if="loading"><td colspan="5" class="text-center" style="padding:3rem">⏳</td></tr>
          <tr v-for="c in customers" :key="c.id">
            <td>
              <div class="flex gap-2 align-center">
                <div class="cust-avatar">{{ c.full_name?.[0] || '?' }}</div>
                <span class="text-sm font-semibold">{{ c.full_name || '-' }}</span>
              </div>
            </td>
            <td class="text-sm text-muted">{{ c.email }}</td>
            <td class="text-sm">{{ c.phone || '-' }}</td>
            <td class="text-sm">{{ c.order_count || 0 }} pesanan</td>
            <td class="text-xs text-muted">{{ fmtDate(c.created_at) }}</td>
          </tr>
        </tbody>
      </table>
      <div class="table-footer flex-between">
        <p class="text-sm text-muted">{{ pagination.total }} customer</p>
        <div class="flex gap-1">
          <button class="btn btn-ghost btn-sm" :disabled="pagination.page === 1" @click="changePage(pagination.page - 1)">←</button>
          <span class="text-sm">{{ pagination.page }}/{{ Math.max(1, pagination.totalPages) }}</span>
          <button class="btn btn-ghost btn-sm" :disabled="pagination.page >= pagination.totalPages" @click="changePage(pagination.page + 1)">→</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { customerApi } from '@/services/api'

const customers = ref([])
const loading = ref(true)
const search = ref('')
const pagination = ref({ page: 1, limit: 20, total: 0, totalPages: 1 })
let timer = null

const fmtDate = (d) => d ? new Date(d).toLocaleDateString('id-ID') : '-'
const changePage = (p) => { pagination.value.page = p; load() }
const debounce = () => { clearTimeout(timer); timer = setTimeout(load, 400) }

const load = async () => {
  loading.value = true
  try {
    const res = await customerApi.getAll({ search: search.value, page: pagination.value.page, limit: pagination.value.limit })
    customers.value = res.data || []
    pagination.value = res.pagination || pagination.value
  } catch {
    // Fallback: load from Supabase directly via dashboard-like endpoint
    customers.value = []
  } finally { loading.value = false }
}

onMounted(load)
</script>

<style scoped>
.data-table { width: 100%; border-collapse: collapse; }
.data-table th { padding: 0.875rem 1.25rem; text-align: left; font-size: 0.75rem; font-weight: 600; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.06em; background: var(--bg-elevated); border-bottom: 1px solid var(--border); }
.data-table td { padding: 0.875rem 1.25rem; border-bottom: 1px solid var(--border-light); vertical-align: middle; }
.data-table tr:hover td { background: var(--bg-elevated); }
.data-table tr:last-child td { border-bottom: none; }
.table-footer { padding: 1rem 1.25rem; border-top: 1px solid var(--border); }
.cust-avatar { width: 32px; height: 32px; border-radius: 50%; background: var(--gradient-primary); color: white; display: flex; align-items: center; justify-content: center; font-size: 0.85rem; font-weight: 700; flex-shrink: 0; }
</style>
