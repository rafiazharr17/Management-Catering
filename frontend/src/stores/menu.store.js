import { defineStore } from 'pinia'
import { ref } from 'vue'
import { menuApi, categoryApi } from '@/services/api'

export const useMenuStore = defineStore('menu', () => {
  const menus = ref([])
  const categories = ref([])
  const currentMenu = ref(null)
  const loading = ref(false)
  const pagination = ref({ page: 1, limit: 12, total: 0, totalPages: 1 })
  const filters = ref({ category_id: '', search: '', sort: 'name', order: 'asc' })

  async function fetchMenus(params = {}) {
    loading.value = true
    try {
      const res = await menuApi.getAll({ ...filters.value, ...params, page: pagination.value.page, limit: pagination.value.limit })
      menus.value = res.data
      pagination.value = res.pagination
    } finally {
      loading.value = false
    }
  }

  async function fetchMenu(id) {
    loading.value = true
    try {
      const res = await menuApi.getOne(id)
      currentMenu.value = res.data
    } finally {
      loading.value = false
    }
  }

  async function fetchCategories() {
    const res = await categoryApi.getAll()
    categories.value = res.data
  }

  function setFilter(key, value) {
    filters.value[key] = value
    pagination.value.page = 1
  }

  function setPage(page) {
    pagination.value.page = page
  }

  return { menus, categories, currentMenu, loading, pagination, filters, fetchMenus, fetchMenu, fetchCategories, setFilter, setPage }
})
