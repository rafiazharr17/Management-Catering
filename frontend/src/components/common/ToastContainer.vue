<template>
  <Teleport to="body">
    <div class="toast-container">
      <TransitionGroup name="toast">
        <div v-for="t in toasts" :key="t.id" class="toast" :class="`toast-${t.type}`">
          <span class="toast-icon">{{ icons[t.type] }}</span>
          <div class="toast-body">
            <p v-if="t.title" class="toast-title">{{ t.title }}</p>
            <p class="toast-msg">{{ t.message }}</p>
          </div>
          <button class="toast-close" @click="remove(t.id)">✕</button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<script setup>
import { useToast } from '@/composables/useToast'
const { toasts, remove } = useToast()
const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' }
</script>

<style scoped>
.toast-container { position: fixed; top: 1.5rem; right: 1.5rem; z-index: 10000; display: flex; flex-direction: column; gap: 0.75rem; max-width: 380px; }
.toast { display: flex; align-items: flex-start; gap: 0.75rem; padding: 1rem 1.25rem; border-radius: var(--radius-md); border: 1px solid var(--border); backdrop-filter: blur(20px); box-shadow: var(--shadow-lg); animation: slideToast 0.3s ease; }
.toast-success { background: rgba(72, 187, 120, 0.15); border-color: rgba(72, 187, 120, 0.3); }
.toast-error { background: rgba(252, 129, 129, 0.15); border-color: rgba(252, 129, 129, 0.3); }
.toast-warning { background: rgba(236, 201, 75, 0.15); border-color: rgba(236, 201, 75, 0.3); }
.toast-info { background: rgba(99, 179, 237, 0.15); border-color: rgba(99, 179, 237, 0.3); }
.toast-icon { font-size: 1.1rem; flex-shrink: 0; }
.toast-body { flex: 1; }
.toast-title { font-weight: 600; font-size: 0.875rem; margin-bottom: 0.15rem; }
.toast-msg { font-size: 0.8rem; color: var(--text-secondary); }
.toast-close { background: none; border: none; color: var(--text-muted); cursor: pointer; font-size: 0.75rem; padding: 0.1rem; line-height: 1; transition: var(--transition); }
.toast-close:hover { color: var(--text-primary); }
.toast-enter-active, .toast-leave-active { transition: all 0.3s ease; }
.toast-enter-from { opacity: 0; transform: translateX(100%); }
.toast-leave-to { opacity: 0; transform: translateX(100%); }
@keyframes slideToast { from { transform: translateX(30px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
</style>
