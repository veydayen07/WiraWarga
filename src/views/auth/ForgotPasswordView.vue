<script setup>
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { toast } from 'vue-sonner'
import AuthLayout from '../../layouts/AuthLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import { authService } from '../../services/auth.service'
import { normalizeSupabaseError } from '../../utils/errors'

const email = ref('')
const submitting = ref(false)
const errorMessage = ref('')
const sent = ref(false)

async function handleSubmit() {
  errorMessage.value = ''
  if (!email.value.trim()) {
    errorMessage.value = 'Please enter your account email address.'
    return
  }

  submitting.value = true
  try {
    await authService.sendPasswordReset(
      email.value.trim(),
      `${window.location.origin}/reset-password`,
    )
    sent.value = true
    toast.success('Password reset link sent!')
  } catch (err) {
    errorMessage.value = normalizeSupabaseError(err, 'Unable to send reset link.')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <AuthLayout>
    <form class="flex flex-col gap-[18px] items-start w-full" novalidate @submit.prevent="handleSubmit">
      <h2 class="text-[28px] lg:text-[32px] font-bold text-[#2e3539]">Forgot Password?</h2>
      <p class="text-[14px] text-[#68767b]">
        Enter your registered email address and we will send you a password reset link.
      </p>

      <div class="flex flex-col gap-[8px] w-full">
        <label for="forgot-email" class="text-[13px] font-semibold text-charcoal">Email address</label>
        <input
          id="forgot-email"
          v-model="email"
          type="email"
          autocomplete="email"
          placeholder="example@email.com"
          required
          class="w-full bg-white border border-border-subtle rounded-[9px] p-3.5 text-[14px] text-charcoal placeholder:text-text-muted focus:outline-none focus:border-teal"
        />
      </div>

      <p
        v-if="errorMessage"
        role="alert"
        class="w-full text-[13px] text-danger bg-[#fef2f2] border border-[#fecaca] rounded-[10px] px-3.5 py-2.5"
      >
        {{ errorMessage }}
      </p>

      <p
        v-if="sent"
        role="status"
        class="w-full text-[13px] text-success bg-[#e8f6f0] border border-[#a7f3d0] rounded-[10px] px-3.5 py-2.5"
      >
        Reset instructions have been sent to {{ email }}. Please check your inbox.
      </p>

      <BaseButton centered type="submit" variant="primary" full-width :disabled="submitting">
        {{ submitting ? 'Sending...' : 'Send Reset Link' }}
      </BaseButton>

      <span class=" text-sm">Back to <RouterLink class=" font-bold underline hover:opacity-95" to="/sign-in"> Sign In</RouterLink> ?</span>
      
    </form>
  </AuthLayout>
</template>
