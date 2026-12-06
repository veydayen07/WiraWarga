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
  pending: { text: 'Pending', cls: 'bg-[#fff4df] text-[#a85d00]' },
  confirmed: { text: 'Confirmed', cls: 'bg-[#edf5f6] text-[#007b93]' },
  processing: { text: 'Processing', cls: 'bg-[#eff6ff] text-[#2563eb]' },
  ready: { text: 'Ready', cls: 'bg-[#edf5f6] text-[#007b93]' },
  on_delivery: { text: 'On Delivery', cls: 'bg-[#eff6ff] text-[#2563eb]' },
  delivered: { text: 'Delivered', cls: 'bg-[#e8f6f0] text-[#16845b]' },
  completed: { text: 'Completed', cls: 'bg-[#e8f6f0] text-[#16845b]' },
  cancelled: { text: 'Cancelled', cls: 'bg-[#fef2f2] text-[#dc2626]' },
  rejected: { text: 'Rejected', cls: 'bg-[#fef2f2] text-[#dc2626]' },

  // Payment statuses
  unpaid: { text: 'COD Unpaid', cls: 'bg-[#fff4df] text-[#a85d00]' },
  paid: { text: 'COD Paid', cls: 'bg-[#e8f6f0] text-[#16845b]' },

  // Account, store, product, report statuses
  active: { text: 'Active', cls: 'bg-[#e8f6f0] text-[#16845b]' },
  inactive: { text: 'Inactive', cls: 'bg-[#f1f5f6] text-[#68767b]' },
  suspended: { text: 'Suspended', cls: 'bg-[#fef2f2] text-[#dc2626]' },
  draft: { text: 'Draft', cls: 'bg-[#f1f5f6] text-[#68767b]' },
  hidden: { text: 'Hidden', cls: 'bg-[#f1f5f6] text-[#68767b]' },
  under_review: { text: 'Under Review', cls: 'bg-[#fff4df] text-[#a85d00]' },
  reviewing: { text: 'Reviewing', cls: 'bg-[#eff6ff] text-[#2563eb]' },
  resolved: { text: 'Resolved', cls: 'bg-[#e8f6f0] text-[#16845b]' },
}

const resolved = computed(() => {
  const key = (props.status || '').toLowerCase()
  const entry = STATUS_MAP[key] || { text: props.status || 'Unknown', cls: 'bg-[#f1f5f6] text-[#68767b]' }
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
