<template>
  <RouterView v-slot="{ Component, route }">
    <Transition name="page" mode="out-in">
      <component :is="Component" :key="route.path" />
    </Transition>
  </RouterView>
  <ToastContainer />
</template>

<script setup>
import { onMounted, watch } from 'vue'
import { useAuthStore } from '@/stores/auth.store'
import { useCartStore } from '@/stores/cart.store'
import { useNotificationStore } from '@/stores/notification.store'
import ToastContainer from '@/components/common/ToastContainer.vue'

const auth = useAuthStore()
const cart = useCartStore()
const notif = useNotificationStore()

onMounted(async () => {
  await auth.initialize()
  if (auth.isLoggedIn) {
    cart.fetchCart()
    notif.fetchNotifications()
    notif.subscribeRealtime(auth.user.id)
  }
})

watch(() => auth.isLoggedIn, (loggedIn) => {
  if (loggedIn) {
    cart.fetchCart()
    notif.fetchNotifications()
    notif.subscribeRealtime(auth.user.id)
  } else {
    cart.resetCart()
    notif.unsubscribeRealtime()
  }
})
</script>
