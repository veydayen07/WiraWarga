<script setup>
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { toast } from 'vue-sonner'
import AuthLayout from '../../layouts/AuthLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import iconEye from '../../assets/icon-eye.svg'
import { authService } from '../../services/auth.service'
import { normalizeSupabaseError } from '../../utils/errors'

const router = useRouter()

const password = ref('')
const confirmPassword = ref('')
const showPassword = ref(false)
const submitting = ref(false)
const errorMessage = ref('')

async function handleReset() {
  errorMessage.value = ''
  if (password.value.length < 6) {
    errorMessage.value = 'Password must be at least 6 characters.'
    return
  }
  if (password.value !== confirmPassword.value) {
    errorMessage.value = 'Passwords do not match.'
    return
  }

  submitting.value = true
  try {
    await authService.updatePassword(password.value)
    toast.success('Your password has been updated.')
    router.replace('/sign-in')
  } catch (err) {
    errorMessage.value = normalizeSupabaseError(err, 'Unable to update password. Please open the reset link again.')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <AuthLayout>
    <form class="flex flex-col gap-[18px] items-start w-full" novalidate @submit.prevent="handleReset">
      <h2 class="text-[28px] lg:text-[32px] font-bold text-[#2e3539]">Reset Password</h2>
      <p class="text-[14px] text-[#68767b]">Choose a strong new password for your WiraWarga account.</p>

      <div class="flex flex-col gap-[8px] w-full">
        <label for="new-password" class="text-[13px] font-semibold text-[#2e3539]">New password</label>
        <div class="w-full bg-white border border-[#e2e8ea] rounded-[9px] p-[14px] flex items-center gap-2 focus-within:border-[#007b93]">
          <input
            id="new-password"
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="new-password"
            placeholder="Minimum 6 characters"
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

      <div class="flex flex-col gap-[8px] w-full">
        <label for="confirm-new-password" class="text-[13px] font-semibold text-[#2e3539]">Confirm new password</label>
        <input
          id="confirm-new-password"
          v-model="confirmPassword"
          :type="showPassword ? 'text' : 'password'"
          autocomplete="new-password"
          placeholder="Confirm new password"
          required
          class="w-full bg-white border border-[#e2e8ea] rounded-[9px] p-[14px] text-[14px] text-[#2e3539] focus:outline-none focus:border-[#007b93]"
        />
      </div>

      <p
        v-if="errorMessage"
        role="alert"
        class="w-full text-[13px] text-[#dc2626] bg-[#fef2f2] border border-[#fecaca] rounded-[10px] px-3.5 py-2.5"
      >
        {{ errorMessage }}
      </p>

      <BaseButton type="submit" variant="primary" full-width :disabled="submitting">
        {{ submitting ? 'Updating...' : 'Update Password' }}
      </BaseButton>

      <RouterLink to="/sign-in">
        <BaseButton variant="outline">Back to Sign In</BaseButton>
      </RouterLink>
    </form>
  </AuthLayout>
</template>
