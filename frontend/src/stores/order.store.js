import { defineStore } from 'pinia'
import { ref } from 'vue'
import { orderApi } from '@/services/api'

export const useOrderStore = defineStore('order', () => {
  const orders = ref([])
  const currentOrder = ref(null)
  const loading = ref(false)
  const pagination = ref({ page: 1, limit: 10, total: 0, totalPages: 1 })

  async function fetchOrders(params = {}) {
    loading.value = true
    try {
      const res = await orderApi.getAll({ page: pagination.value.page, limit: pagination.value.limit, ...params })
      orders.value = res.data
      pagination.value = res.pagination
    } finally {
      loading.value = false
    }
  }

  async function fetchOrder(id) {
    loading.value = true
    try {
      const res = await orderApi.getOne(id)
      currentOrder.value = res.data
    } finally {
      loading.value = false
    }
  }

  async function cancelOrder(id, reason) {
    const res = await orderApi.cancel(id, { cancel_reason: reason })
    if (currentOrder.value?.id === id) currentOrder.value = res.data
    const idx = orders.value.findIndex((o) => o.id === id)
    if (idx !== -1) orders.value[idx] = { ...orders.value[idx], ...res.data }
    return res
  }

  async function updateStatus(id, status, notes) {
    const res = await orderApi.updateStatus(id, { status, notes })
    const idx = orders.value.findIndex((o) => o.id === id)
    if (idx !== -1) orders.value[idx].status = status
    if (currentOrder.value?.id === id) currentOrder.value.status = status
    return res
  }

  return { orders, currentOrder, loading, pagination, fetchOrders, fetchOrder, cancelOrder, updateStatus }
})
