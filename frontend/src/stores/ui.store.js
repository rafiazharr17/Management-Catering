import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useUIStore = defineStore('ui', () => {
  const isSidebarCollapsed = ref(localStorage.getItem('sidebar-collapsed') === 'true')

  const toggleSidebar = () => {
    isSidebarCollapsed.value = !isSidebarCollapsed.value
    localStorage.setItem('sidebar-collapsed', isSidebarCollapsed.value)
  }

  return {
    isSidebarCollapsed,
    toggleSidebar
  }
})
