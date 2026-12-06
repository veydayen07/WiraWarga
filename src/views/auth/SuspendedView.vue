<script setup>
import { useRouter } from 'vue-router'
import { ShieldAlert } from 'lucide-vue-next'
import AuthLayout from '../../layouts/AuthLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import { useAuthStore } from '../../stores/auth'

const router = useRouter()
const auth = useAuthStore()

async function handleSignOut() {
  await auth.signOut()
  router.replace('/sign-in')
}
</script>

<template>
  <AuthLayout>
    <div class="bg-[#fef2f2] border border-[#fecaca] rounded-[16px] p-6 flex flex-col gap-4 items-start">
      <div class="w-12 h-12 rounded-full bg-white text-[#dc2626] flex items-center justify-center">
        <ShieldAlert class="w-6 h-6" />
      </div>
      <h2 class="text-[24px] font-bold text-[#2e3539]">Account Access Restricted</h2>
      <p class="text-[14px] text-[#68767b] leading-[1.5]">
        Your WiraWarga account is currently suspended by a platform administrator. You cannot place orders, manage a store, or perform marketplace actions while suspended.
      </p>
      <div class="flex flex-wrap gap-3 pt-2">
        <BaseButton variant="danger" @click="handleSignOut">Sign Out</BaseButton>
      </div>
    </div>
  </AuthLayout>
</template>
