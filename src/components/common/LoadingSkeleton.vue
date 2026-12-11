<script setup>
defineProps({
  rows: {
    type: Number,
    default: 4,
  },
  variant: {
    type: String,
    default: 'card', // 'card' | 'list'
  },
})
</script>

<template>
  <div
    v-if="variant === 'card'"
    class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-5"
  >
    <div
      v-for="n in rows"
      :key="n"
      class="bg-white border border-border-subtle rounded-[14px] overflow-hidden animate-pulse"
    >
      <div class="h-41.5 bg-light-teal" />
      <div class="p-4 flex flex-col gap-2.5">
        <div class="h-4 bg-border-subtle rounded w-3/4" />
        <div class="h-3 bg-light-teal rounded w-1/2" />
        <div class="h-5 bg-border-subtle rounded w-2/5 mt-1" />
        <div class="h-3 bg-light-teal rounded w-1/3" />
      </div>
    </div>
  </div>
  <div v-else class="flex flex-col gap-3">
    <div
      v-for="n in rows"
      :key="n"
      class="bg-white border border-border-subtle rounded-[14px] p-5 animate-pulse flex flex-col gap-2.5"
    >
      <div class="h-4 bg-border-subtle rounded w-1/3" />
      <div class="h-3 bg-light-teal rounded w-2/3" />
    </div>
  </div>
</template>
