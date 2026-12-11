<script setup>
import { computed } from 'vue'

const props = defineProps({
  status: {
    type: String,
    required: true,
  },
  label: {
    type: String,
    default: '',
  },
})

const STATUS_MAP = {
  // Order & delivery statuses
  pending: { text: 'Pending', cls: 'bg-warm-gold text-warning' },
  confirmed: { text: 'Confirmed', cls: 'bg-light-teal text-teal' },
  processing: { text: 'Processing', cls: 'bg-[#eff6ff] text-info' },
  ready: { text: 'Ready', cls: 'bg-light-teal text-teal' },
  on_delivery: { text: 'On Delivery', cls: 'bg-[#eff6ff] text-info' },
  delivered: { text: 'Delivered', cls: 'bg-[#e8f6f0] text-success' },
  completed: { text: 'Completed', cls: 'bg-[#e8f6f0] text-success' },
  cancelled: { text: 'Cancelled', cls: 'bg-[#fef2f2] text-danger' },
  rejected: { text: 'Rejected', cls: 'bg-[#fef2f2] text-danger' },

  // Payment statuses
  unpaid: { text: 'COD Unpaid', cls: 'bg-warm-gold text-warning' },
  paid: { text: 'COD Paid', cls: 'bg-[#e8f6f0] text-success' },

  // Account, store, product, report statuses
  active: { text: 'Active', cls: 'bg-[#e8f6f0] text-success' },
  inactive: { text: 'Inactive', cls: 'bg-[#f1f5f6] text-text-secondary' },
  suspended: { text: 'Suspended', cls: 'bg-[#fef2f2] text-danger' },
  draft: { text: 'Draft', cls: 'bg-[#f1f5f6] text-text-secondary' },
  hidden: { text: 'Hidden', cls: 'bg-[#f1f5f6] text-text-secondary' },
  under_review: { text: 'Under Review', cls: 'bg-warm-gold text-warning' },
  reviewing: { text: 'Reviewing', cls: 'bg-[#eff6ff] text-info' },
  resolved: { text: 'Resolved', cls: 'bg-[#e8f6f0] text-success' },
}

const resolved = computed(() => {
  const key = (props.status || '').toLowerCase()
  const entry = STATUS_MAP[key] || { text: props.status || 'Unknown', cls: 'bg-[#f1f5f6] text-text-secondary' }
  return {
    text: props.label || entry.text,
    cls: entry.cls,
  }
})
</script>

<template>
  <span
    :class="[
      'inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold leading-[1.3] whitespace-nowrap',
      resolved.cls,
    ]"
  >
    {{ resolved.text }}
  </span>
</template>
