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
import { formatIndonesianPhone } from '../../utils/phone'
import { Eye } from 'lucide-vue-next'
import { EyeOff } from 'lucide-vue-next'

const router = useRouter()
const auth = useAuthStore()

const fullName = ref('')
const email = ref('')
const phone = ref('')
const password = ref('')
const confirmPassword = ref('')
const showPassword = ref(false)
const showConfirmPassword = ref(false)
const submitting = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

async function handleRegister() {
  errorMessage.value = ''
  successMessage.value = ''

  if (!fullName.value.trim() || !email.value.trim() || !password.value) {
    errorMessage.value = 'Full name, email address, and password are required.'
    return
  }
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
    const normalizedPhone = phone.value.trim() ? formatIndonesianPhone(phone.value) : null
    const data = await authService.signUp({
      email: email.value.trim(),
      password: password.value,
      fullName: fullName.value.trim(),
      phone: normalizedPhone,
    })

    if (data.session) {
      await auth.refreshAccount()
      toast.success('Account created! Welcome to WiraWarga.')
      router.replace('/')
    } else {
      successMessage.value =
        'Account created! Please check your email inbox to confirm your address before signing in.'
      toast.success('Account created! Check your email to verify.')
    }
  } catch (err) {
    errorMessage.value = normalizeSupabaseError(err, 'Unable to create account.')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <AuthLayout
    headline-line1="Join your local"
    headline-line2="neighborhood market."
    subheadline="Create one account to shop from nearby stores or start selling your own products."
  >
    <form class="flex flex-col gap-[16px] items-start w-full" novalidate @submit.prevent="handleRegister">
      <h2 class="text-[28px] lg:text-[32px] font-bold leading-[1.4] text-[#2e3539]">
        Create Account
      </h2>
      <p class="text-[14px] text-[#68767b]">
        New accounts receive Consumer access automatically. You can open a Seller store anytime.
      </p>

      <div class="flex flex-col gap-[6px] w-full">
        <label for="reg-name" class="text-[13px] font-semibold text-[#2e3539]">Full name</label>
        <input
          id="reg-name"
          v-model="fullName"
          type="text"
          autocomplete="name"
          placeholder="Example Name"
          required
          class="w-full bg-white border border-[#e2e8ea] rounded-[9px] p-[14px] text-[14px] text-[#2e3539] placeholder:text-[#98a5a9] focus:outline-none focus:border-[#007b93]"
        />
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
        <div class="flex flex-col gap-[6px]">
          <label for="reg-email" class="text-[13px] font-semibold text-[#2e3539]">Email address</label>
          <input
            id="reg-email"
            v-model="email"
            type="email"
            autocomplete="email"
            placeholder="example@email.com"
            required
            class="w-full bg-white border border-[#e2e8ea] rounded-[9px] p-[14px] text-[14px] text-[#2e3539] placeholder:text-[#98a5a9] focus:outline-none focus:border-[#007b93]"
          />
        </div>
        <div class="flex flex-col gap-[6px]">
          <label for="reg-phone" class="text-[13px] font-semibold text-[#2e3539]">Phone / WhatsApp (optional)</label>
          <input
            id="reg-phone"
            v-model="phone"
            type="tel"
            autocomplete="tel"
            placeholder="081234567890"
            class="w-full bg-white border border-[#e2e8ea] rounded-[9px] p-[14px] text-[14px] text-[#2e3539] placeholder:text-[#98a5a9] focus:outline-none focus:border-[#007b93]"
          />
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
        <div class="flex flex-col gap-[6px]">
          <label for="reg-password" class="text-[13px] font-semibold text-[#2e3539]">Password</label>
          <div class="w-full bg-white border border-[#e2e8ea] rounded-[9px] p-[14px] flex items-center gap-2 focus-within:border-[#007b93]">
            <input
              id="reg-password"
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="new-password"
              placeholder="Minimum 6 characters"
              required
              class="flex-1 min-w-0 bg-transparent text-[14px] text-[#2e3539] placeholder:text-[#98a5a9] focus:outline-none"
            />
            <button
              type="button"
              class="shrink-0 bg-transparent border-0 p-0 cursor-pointer"
              :aria-label="showPassword ? 'Hide password' : 'Show password'"
              @click="showPassword = !showPassword"
            >
              <!-- <img :src="iconEye" alt="" width="20" height="20" /> -->
               <EyeOff v-if="showPassword" /> <Eye v-else />
            </button>
          </div>
        </div>

        <div class="flex flex-col gap-[6px]">
          <label for="reg-confirm" class="text-[13px] font-semibold text-[#2e3539]">Confirm password</label>
          <div class="w-full bg-white border border-[#e2e8ea] rounded-[9px] p-[14px] flex items-center gap-2 focus-within:border-[#007b93]">
            <input
              id="reg-confirm"
              v-model="confirmPassword"
              :type="showConfirmPassword ? 'text' : 'password'"
              autocomplete="new-password"
              placeholder="Confirm password"
              required
              class="flex-1 min-w-0 bg-transparent text-[14px] text-[#2e3539] placeholder:text-[#98a5a9] focus:outline-none"
            />
            <button
              type="button"
              class="shrink-0 bg-transparent border-0 p-0 cursor-pointer"
              :aria-label="showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'"
              :aria-pressed="showConfirmPassword"
              @click="showConfirmPassword = !showConfirmPassword"
            >
              <!-- <img :src="iconEye" alt="" width="20" height="20" /> -->
               <EyeOff v-if="showConfirmPassword" /> <Eye v-else />
            </button>
          </div>
        </div>
      </div>

      <p
        v-if="errorMessage"
        role="alert"
        class="w-full text-[13px] text-[#dc2626] bg-[#fef2f2] border border-[#fecaca] rounded-[10px] px-3.5 py-2.5"
      >
        {{ errorMessage }}
      </p>

      <p
        v-if="successMessage"
        role="status"
        class="w-full text-[13px] text-[#16845b] bg-[#e8f6f0] border border-[#a7f3d0] rounded-[10px] px-3.5 py-2.5"
      >
        {{ successMessage }}
      </p>

      <BaseButton centered type="submit" variant="primary" full-width :disabled="submitting">
        {{ submitting ? 'Creating account...' : 'Create Account' }}
      </BaseButton>

      <!-- <RouterLink to="/sign-in">
        <BaseButton variant="outline">Already have an account? Sign In</BaseButton>
      </RouterLink> -->
      <p class="text-sm">Already have an account? <RouterLink to="/sign-in"><span class="text-blue-500 underline font-bold hover:opacity-80">Sign in</span></RouterLink></p>
    </form>
  </AuthLayout>
</template>
