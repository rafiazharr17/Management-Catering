import { ref } from 'vue'

const toasts = ref([])
let idCounter = 0

export function useToast() {
  const add = (message, type = 'info', title = '', duration = 4000) => {
    const id = ++idCounter
    toasts.value.push({ id, message, type, title })
    if (duration > 0) setTimeout(() => remove(id), duration)
    return id
  }

  const remove = (id) => {
    const idx = toasts.value.findIndex((t) => t.id === id)
    if (idx !== -1) toasts.value.splice(idx, 1)
  }

  return {
    toasts,
    remove,
    success: (message, title = '') => add(message, 'success', title),
    error: (message, title = '') => add(message, 'error', title),
    warning: (message, title = '') => add(message, 'warning', title),
    info: (message, title = '') => add(message, 'info', title),
  }
}
