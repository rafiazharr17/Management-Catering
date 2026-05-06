import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { cartApi } from '@/services/api'

export const useCartStore = defineStore('cart', () => {
  const items = ref([])
  const cartId = ref(null)
  const loading = ref(false)

  const total = computed(() =>
    items.value.reduce((sum, item) => sum + (item.menus?.price || 0) * item.quantity, 0)
  )
  const itemCount = computed(() => items.value.reduce((sum, item) => sum + item.quantity, 0))

  async function fetchCart() {
    loading.value = true
    try {
      const res = await cartApi.get()
      items.value = res.data.items || []
      cartId.value = res.data.cart_id
    } finally {
      loading.value = false
    }
  }

  async function addItem(menuId, quantity = 1, notes = '') {
    await cartApi.addItem({ menu_id: menuId, quantity, notes })
    await fetchCart()
  }

  async function updateItem(itemId, quantity, notes) {
    await cartApi.updateItem(itemId, { quantity, notes })
    await fetchCart()
  }

  async function removeItem(itemId) {
    await cartApi.removeItem(itemId)
    items.value = items.value.filter((i) => i.id !== itemId)
  }

  async function clearCart() {
    await cartApi.clear()
    items.value = []
  }

  function resetCart() {
    items.value = []
    cartId.value = null
  }

  return { items, cartId, loading, total, itemCount, fetchCart, addItem, updateItem, removeItem, clearCart, resetCart }
})
