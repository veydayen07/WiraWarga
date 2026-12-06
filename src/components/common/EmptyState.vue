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
    class="bg-white border border-[#e2e8ea] rounded-[16px] p-8 sm:p-10 flex flex-col items-center justify-center text-center gap-3"
  >
    <div class="w-12 h-12 rounded-full bg-[#edf5f6] text-[#007b93] flex items-center justify-center">
      <component :is="icon" class="w-6 h-6" />
    </div>
    <h3 class="text-[16px] font-semibold text-[#2e3539]">{{ title }}</h3>
    <p class="text-[13px] text-[#68767b] max-w-[420px] leading-[1.5]">{{ description }}</p>
    <div v-if="$slots.action" class="mt-2">
      <slot name="action" />
    </div>
  </div>
</template>
