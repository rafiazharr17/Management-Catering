import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { notificationApi } from '@/services/api'
import { createClient } from '@supabase/supabase-js'

export const useNotificationStore = defineStore('notification', () => {
  const notifications = ref([])
  const loading = ref(false)
  let realtimeChannel = null

  const unreadCount = computed(() => notifications.value.filter((n) => !n.is_read).length)

  async function fetchNotifications() {
    loading.value = true
    try {
      const res = await notificationApi.getAll({ limit: 20 })
      notifications.value = res.data
    } finally {
      loading.value = false
    }
  }

  async function markRead(id) {
    await notificationApi.markRead(id)
    const n = notifications.value.find((n) => n.id === id)
    if (n) n.is_read = true
  }

  async function markAllRead() {
    await notificationApi.markAllRead()
    notifications.value.forEach((n) => (n.is_read = true))
  }

  async function remove(id) {
    await notificationApi.delete(id)
    notifications.value = notifications.value.filter((n) => n.id !== id)
  }

  // Supabase Realtime subscription
  function subscribeRealtime(userId) {
    const supabase = createClient(
      import.meta.env.VITE_SUPABASE_URL,
      import.meta.env.VITE_SUPABASE_ANON_KEY
    )
    realtimeChannel = supabase
      .channel(`notifications:${userId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      }, (payload) => {
        notifications.value.unshift(payload.new)
      })
      .subscribe()
  }

  function unsubscribeRealtime() {
    if (realtimeChannel) {
      realtimeChannel.unsubscribe()
      realtimeChannel = null
    }
  }

  return { notifications, loading, unreadCount, fetchNotifications, markRead, markAllRead, remove, subscribeRealtime, unsubscribeRealtime }
})
