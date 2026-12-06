<script setup>
import { onMounted } from 'vue'
import { RouterView } from 'vue-router'
import { Toaster } from 'vue-sonner'
import { useAuthStore } from './stores/auth'

const auth = useAuthStore()

onMounted(() => {
  auth.init()
})
</script>

<template>
  <Toaster position="top-right" rich-colors close-button />

  <div
    v-if="!auth.initialized"
    class="min-h-screen w-full bg-[#f8fafa] flex items-center justify-center p-6"
  >
    <div class="flex flex-col items-center gap-3 text-center">
      <div class="w-9 h-9 rounded-full border-3 border-[#edf5f6] border-t-[#007b93] animate-spin" />
      <p class="text-[13px] font-semibold text-[#68767b]">Loading WiraWarga...</p>
    </div>
  </div>

  <RouterView v-else />
</template>
