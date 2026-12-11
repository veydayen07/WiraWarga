<script setup>
import { PackageOpen } from 'lucide-vue-next'

defineProps({
  title: {
    type: String,
    default: 'Nothing here yet',
  },
  description: {
    type: String,
    default: 'There are no items to display right now.',
  },
  icon: {
    type: [Object, Function],
    default: () => PackageOpen,
  },
})
</script>

<template>
  <div
    class="bg-white border border-border-subtle rounded-2xl p-8 sm:p-10 flex flex-col items-center justify-center text-center gap-3"
  >
    <div class="w-12 h-12 rounded-full bg-light-teal text-teal flex items-center justify-center">
      <component :is="icon" class="w-6 h-6" />
    </div>
    <h3 class="text-[16px] font-semibold text-charcoal">{{ title }}</h3>
    <p class="text-[13px] text-text-secondary max-w-105 leading-normal">{{ description }}</p>
    <div v-if="$slots.action" class="mt-2">
      <slot name="action" />
    </div>
  </div>
</template>
