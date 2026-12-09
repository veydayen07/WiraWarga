<script setup>
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { toast } from 'vue-sonner'
import ConsumerLayout from '../../layouts/ConsumerLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import { authService } from '../../services/auth.service'
import { normalizeSupabaseError } from '../../utils/errors'

const newPassword = ref('')
const confirmPassword = ref('')
const saving = ref(false)
const errorMessage = ref('')

async function handleChangePassword() {
  errorMessage.value = ''
  if (newPassword.value.length < 6) {
    errorMessage.value = 'New password must be at least 6 characters.'
    return
  }
  if (newPassword.value !== confirmPassword.value) {
    errorMessage.value = 'Passwords do not match.'
    return
  }

  saving.value = true
  try {
    await authService.updatePassword(newPassword.value)
    newPassword.value = ''
    confirmPassword.value = ''
    toast.success('Password updated successfully.')
  } catch (err) {
    errorMessage.value = normalizeSupabaseError(err, 'Unable to update password.')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <ConsumerLayout>
    <div class="max-w-[760px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10 flex flex-col gap-6">
      <div>
        <RouterLink to="/profile" class="text-[12px] font-semibold text-[#007b93] hover:underline">
          ← Back to Profile
        </RouterLink>
        <h1 class="text-[28px] lg:text-[32px] font-bold text-[#2e3539] mt-1">Account Settings</h1>
        <p class="text-[14px] text-[#68767b]">Update your password and account security settings.</p>
      </div>

      <form
        class="bg-white border border-[#e2e8ea] rounded-[16px] p-6 sm:p-8 flex flex-col gap-4"
        @submit.prevent="handleChangePassword"
      >
        <h2 class="text-[18px] font-bold text-[#2e3539]">Change Password</h2>

        <div class="flex flex-col gap-1.5">
          <label for="chg-pw" class="text-[13px] font-semibold text-[#2e3539]">New password</label>
          <input
            id="chg-pw"
            v-model="newPassword"
            type="password"
            autocomplete="new-password"
            placeholder="Minimum 6 characters"
            class="w-full bg-white border border-[#e2e8ea] rounded-[10px] p-3 text-[14px] text-[#2e3539] focus:outline-none focus:border-[#007b93]"
          />
        </div>

        <div class="flex flex-col gap-1.5">
          <label for="chg-pw2" class="text-[13px] font-semibold text-[#2e3539]">Confirm new password</label>
          <input
            id="chg-pw2"
            v-model="confirmPassword"
            type="password"
            autocomplete="new-password"
            placeholder="Confirm new password"
            class="w-full bg-white border border-[#e2e8ea] rounded-[10px] p-3 text-[14px] text-[#2e3539] focus:outline-none focus:border-[#007b93]"
          />
        </div>

        <p v-if="errorMessage" class="text-[13px] text-[#dc2626]">{{ errorMessage }}</p>

        <div class="pt-2">
          <BaseButton type="submit" variant="primary" :disabled="saving">
            {{ saving ? 'Updating...' : 'Update Password' }}
          </BaseButton>
        </div>
      </form>
    </div>
  </ConsumerLayout>
</template>
