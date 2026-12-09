<script setup>
import { ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { toast } from 'vue-sonner'
import AuthLayout from '../../layouts/AuthLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import iconEye from '../../assets/icon-eye.svg'
import { authService } from '../../services/auth.service'
import { useAuthStore } from '../../stores/auth'
import { normalizeSupabaseError } from '../../utils/errors'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const email = ref('')
const password = ref('')
const showPassword = ref(false)
const submitting = ref(false)
const errorMessage = ref('')

async function handleSignIn() {
  errorMessage.value = ''
  if (!email.value.trim() || !password.value) {
    errorMessage.value = 'Please enter both your email address and password.'
    return
  }

  submitting.value = true
  try {
    await authService.signIn({
      email: email.value.trim(),
      password: password.value,
    })
    await auth.refreshAccount()
    if (auth.isSuspended) {
      router.replace('/suspended')
      return
    }
    toast.success('Welcome back to WiraWarga!')
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/'
    router.replace(redirect)
  } catch (err) {
    errorMessage.value = normalizeSupabaseError(err, 'Unable to sign in. Please check your credentials.')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <AuthLayout>
    <form class="flex flex-col gap-[18px] items-start w-full" novalidate @submit.prevent="handleSignIn">
      <h2 class="text-[28px] lg:text-[32px] font-bold leading-[1.4] text-[#2e3539]">
        Welcome back.
      </h2>
      <p class="text-[14px] font-normal leading-[1.5] text-[#68767b]">
        Sign in to discover good things nearby.
      </p>

      <div class="flex flex-col gap-[8px] items-start w-full">
        <label for="signin-email" class="text-[13px] font-semibold text-[#2e3539]">
          Email address
        </label>
        <input
          id="signin-email"
          v-model="email"
          type="email"
          autocomplete="email"
          placeholder="example@email.com"
          required
          class="w-full bg-white border border-[#e2e8ea] rounded-[9px] p-3.5 text-[14px] text-[#2e3539] placeholder:text-[#98a5a9] focus:outline-none focus:border-[#007b93]"
        />
      </div>

      <div class="flex flex-col gap-[8px] items-start w-full">
        <label for="signin-password" class="text-[13px] font-semibold text-[#2e3539]">
          Password
        </label>
        <div
          class="w-full bg-white border border-[#e2e8ea] rounded-[9px] p-[14px] flex items-center gap-[8px] focus-within:border-[#007b93]"
        >
          <input
            id="signin-password"
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="current-password"
            placeholder="••••••••••"
            required
            class="flex-1 min-w-0 bg-transparent text-[14px] text-[#2e3539] placeholder:text-[#98a5a9] focus:outline-none"
          />
          <button
            type="button"
            class="shrink-0 cursor-pointer flex items-center justify-center p-0 bg-transparent border-0"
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

      <!-- <RouterLink to="/forgot-password">
        <BaseButton variant="outline">Forgot Password? Hello</BaseButton>
      </RouterLink> -->

      <div class="px- w-full"><BaseButton centered type="submit" variant="primary" full-width :disabled="submitting">
        {{ submitting ? 'Signing in...' : 'Sign In' }}
      </BaseButton></div>

      <div class="flex flex-wrap items-center gap-3">
        <!-- <RouterLink to="/register">
          <BaseButton variant="outline">New to WiraWarga? Create Account</BaseButton>
        </RouterLink> -->
        <p class="text-sm">New to WiraWarga? <RouterLink to="/register"><span class="text-blue-500 underline font-bold hover:opacity-80">Create your account</span></RouterLink></p>
        <!-- <RouterLink to="/admin/login" class="text-[12px] font-semibold text-text-secondary hover:text-teal">
          Admin Sign In
        </RouterLink> -->
      </div>

      <p class="text-[11px] font-normal leading-normal text-text-secondary">
        By continuing, you agree to our Terms and Privacy Policy.
      </p>
    </form>
  </AuthLayout>
</template>
