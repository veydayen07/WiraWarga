<script setup>
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { toast } from 'vue-sonner'
import AuthLayout from '../../layouts/AuthLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import iconEye from '../../assets/icon-eye.svg'
import { authService } from '../../services/auth.service'
import { useAuthStore } from '../../stores/auth'
import { normalizeSupabaseError } from '../../utils/errors'

const router = useRouter()
const auth = useAuthStore()

const email = ref('')
const password = ref('')
const showPassword = ref(false)
const submitting = ref(false)
const errorMessage = ref('')

async function handleAdminSignIn() {
  errorMessage.value = ''
  if (!email.value.trim() || !password.value) {
    errorMessage.value = 'Please enter your administrator email and password.'
    return
  }

  submitting.value = true
  try {
    await authService.signIn({
      email: email.value.trim(),
      password: password.value,
    })
    await auth.refreshAccount()

    if (!auth.isAdmin) {
      await auth.signOut()
      errorMessage.value = 'This account does not have Administrator privileges.'
      return
    }
    if (auth.isSuspended) {
      router.replace('/suspended')
      return
    }

    toast.success('Signed in to WiraWarga Admin Workspace.')
    router.replace('/admin/dashboard')
  } catch (err) {
    errorMessage.value = normalizeSupabaseError(err, 'Unable to sign in.')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <AuthLayout
    headline-line1="Marketplace trust,"
    headline-line2="managed carefully."
    subheadline="Internal platform oversight for user moderation, store compliance, delivery tariffs, and audit logs."
    tagline="ADMIN WORKSPACE  /  INTERNAL ACCESS ONLY"
  >
    <form class="flex flex-col gap-[18px] items-start w-full" novalidate @submit.prevent="handleAdminSignIn">
      <span class="px-3 py-1 rounded-full bg-[#edf5f6] text-[#007b93] text-[11px] font-bold uppercase tracking-wider">
        Admin Portal
      </span>
      <h2 class="text-[28px] lg:text-[32px] font-bold text-[#2e3539]">Admin Sign In</h2>
      <p class="text-[14px] text-[#68767b]">
        Authorized WiraWarga administrators only. Admin roles are assigned internally.
      </p>

      <div class="flex flex-col gap-[8px] w-full">
        <label for="admin-email" class="text-[13px] font-semibold text-[#2e3539]">Admin email</label>
        <input
          id="admin-email"
          v-model="email"
          type="email"
          autocomplete="email"
          placeholder="admin@wirawarga.com"
          required
          class="w-full bg-white border border-[#e2e8ea] rounded-[9px] p-[14px] text-[14px] text-[#2e3539] focus:outline-none focus:border-[#007b93]"
        />
      </div>

      <div class="flex flex-col gap-[8px] w-full">
        <label for="admin-password" class="text-[13px] font-semibold text-[#2e3539]">Password</label>
        <div class="w-full bg-white border border-[#e2e8ea] rounded-[9px] p-[14px] flex items-center gap-2 focus-within:border-[#007b93]">
          <input
            id="admin-password"
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="current-password"
            placeholder="••••••••••"
            required
            class="flex-1 min-w-0 bg-transparent text-[14px] text-[#2e3539] focus:outline-none"
          />
          <button
            type="button"
            class="shrink-0 bg-transparent border-0 p-0 cursor-pointer"
            :aria-label="showPassword ? 'Hide password' : 'Show password'"
            @click="showPassword = !showPassword"
          >
            <img :src="iconEye" alt="" width="20" height="20" />
          </button>
        </div>
      </div>

      <p
        v-if="errorMessage"
        role="alert"
        class="w-full text-[13px] text-[#dc2626] bg-[#fef2f2] border border-[#fecaca] rounded-[10px] px-3.5 py-2.5"
      >
        {{ errorMessage }}
      </p>

      <BaseButton type="submit" variant="primary" full-width :disabled="submitting">
        {{ submitting ? 'Verifying...' : 'Sign In as Admin' }}
      </BaseButton>

      <RouterLink to="/sign-in">
        <BaseButton variant="outline">Back to Consumer Sign In</BaseButton>
      </RouterLink>
    </form>
  </AuthLayout>
</template>
