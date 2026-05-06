<template>
  <span class="badge" :class="badgeClass">{{ label }}</span>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({ status: String })

const config = {
  pending:              { label: '⏳ Menunggu',    cls: 'badge-pending' },
  processing:           { label: '⚙️ Diproses',    cls: 'badge-processing' },
  cooking:              { label: '🍳 Dimasak',     cls: 'badge-cooking' },
  delivering:           { label: '🚚 Dikirim',     cls: 'badge-delivering' },
  completed:            { label: '✅ Selesai',     cls: 'badge-completed' },
  cancelled_by_customer:{ label: '❌ Dibatalkan',  cls: 'badge-cancelled' },
  cancelled_by_admin:   { label: '❌ Dibatalkan',  cls: 'badge-cancelled' },
  refund_pending:       { label: '💸 Refund',      cls: 'badge-refund' },
}

const badgeClass = computed(() => config[props.status]?.cls || 'badge-pending')
const label = computed(() => config[props.status]?.label || props.status)
</script>
