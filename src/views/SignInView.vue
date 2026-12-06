<script setup>
import { ref } from 'vue'
import BaseButton from '../components/BaseButton.vue'
import officialLogo from '../assets/official-logo.png'
import neighborhoodEssentials from '../assets/neighborhood-essentials.png'
import iconEye from '../assets/icon-eye.svg'

const email = ref('')
const password = ref('')
const showPassword = ref(false)
const feedbackMessage = ref('')
const feedbackType = ref('info')

function handleSignIn() {
  if (!email.value.trim() || !password.value) {
    feedbackType.value = 'error'
    feedbackMessage.value = 'Please enter both your email address and password.'
    return
  }
  feedbackType.value = 'success'
  feedbackMessage.value = `Signing in as ${email.value.trim()}...`
}

function handleForgotPassword() {
  feedbackType.value = 'info'
  feedbackMessage.value = 'Password reset instructions can be sent to your registered email.'
}

function handleCreateAccount() {
  feedbackType.value = 'info'
  feedbackMessage.value = 'Account registration page is not connected yet.'
}
</script>

<template>
  <main class="min-h-screen w-full bg-[#f8fafa] flex flex-col lg:flex-row">
    <!-- Brand story panel -->
    <section
      class="bg-[#edf5f6] flex flex-col gap-[26px] items-start justify-center p-8 sm:p-12 lg:p-[64px] lg:w-[650px] lg:min-h-screen shrink-0"
    >
      <img
        :src="officialLogo"
        alt="WiraWarga"
        class="w-[166px] h-[127.654px] object-contain"
      />

      <h1 class="text-[36px] sm:text-[42px] lg:text-[46px] font-bold leading-[1.5] text-[#2e3539]">
        <span class="block">Good neighbors.</span>
        <span class="block">Great everyday finds.</span>
      </h1>

      <p class="text-[16px] lg:text-[18px] font-normal leading-[1.5] text-[#68767b] max-w-[522px]">
        Shop from local favorites and support the small businesses that make your neighborhood home.
      </p>

      <div class="w-full max-w-[522px] h-[240px] sm:h-[300px] rounded-[20px] overflow-hidden shrink-0">
        <img
          :src="neighborhoodEssentials"
          alt="Fresh local groceries and neighborhood essentials"
          class="w-full h-full object-cover"
        />
      </div>

      <p class="text-[11px] font-semibold leading-[1.5] text-[#007b93] whitespace-pre-wrap">
        LOCAL STORES  /  EVERYDAY ESSENTIALS  /  COD
      </p>
    </section>

    <!-- Authentication form panel -->
    <section
      class="bg-white flex-1 flex flex-col items-start justify-center p-8 sm:p-12 lg:p-[80px] lg:min-h-screen"
    >
      <form
        class="flex flex-col gap-[18px] items-start w-full max-w-[630px]"
        novalidate
        @submit.prevent="handleSignIn"
      >
        <div class="flex flex-col gap-[18px] w-full">
          <h2 class="text-[28px] lg:text-[32px] font-bold leading-[1.5] text-[#2e3539]">
            Welcome back.
          </h2>
          <p class="text-[14px] font-normal leading-[1.5] text-[#68767b]">
            Sign in to discover good things nearby.
          </p>
        </div>

        <!-- Email address -->
        <div class="flex flex-col gap-[8px] items-start w-full">
          <label
            for="signin-email"
            class="text-[13px] font-semibold leading-[1.5] text-[#2e3539]"
          >
            Email address
          </label>
          <input
            id="signin-email"
            v-model="email"
            type="email"
            autocomplete="email"
            placeholder="nabila.putri@email.com"
            required
            class="w-full bg-white border border-[#e2e8ea] rounded-[9px] p-[14px] text-[14px] font-normal leading-[1.5] text-[#2e3539] placeholder:text-[#68767b] focus:outline-none focus:border-[#007b93] transition-colors"
          />
        </div>

        <!-- Password -->
        <div class="flex flex-col gap-[8px] items-start w-full">
          <label
            for="signin-password"
            class="text-[13px] font-semibold leading-[1.5] text-[#2e3539]"
          >
            Password
          </label>
          <div
            class="w-full bg-white border border-[#e2e8ea] rounded-[9px] p-[14px] flex items-center gap-[8px] focus-within:border-[#007b93] transition-colors"
          >
            <input
              id="signin-password"
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="current-password"
              placeholder="••••••••••"
              required
              class="flex-1 min-w-0 bg-transparent text-[14px] font-normal leading-[1.5] text-[#2e3539] placeholder:text-[#68767b] focus:outline-none"
            />
            <button
              type="button"
              class="shrink-0 cursor-pointer flex items-center justify-center p-0 bg-transparent border-0"
              :aria-label="showPassword ? 'Hide password' : 'Show password'"
              :aria-pressed="showPassword"
              @click="showPassword = !showPassword"
            >
              <img :src="iconEye" alt="" width="20" height="20" />
            </button>
          </div>
        </div>

        <BaseButton variant="outline" @click="handleForgotPassword">
          Forgot Password?
        </BaseButton>

        <BaseButton type="submit" variant="primary" full-width>
          Sign In
        </BaseButton>

        <BaseButton variant="outline" @click="handleCreateAccount">
          New to WiraWarga? Create Account
        </BaseButton>

        <p
          v-if="feedbackMessage"
          role="status"
          :class="[
            'text-[13px] font-normal leading-[1.5]',
            feedbackType === 'error'
              ? 'text-red-600'
              : feedbackType === 'success'
                ? 'text-[#007b93]'
                : 'text-[#68767b]',
          ]"
        >
          {{ feedbackMessage }}
        </p>

        <p class="text-[11px] font-normal leading-[1.5] text-[#68767b]">
          By continuing, you agree to our Terms and Privacy Policy.
        </p>
      </form>
    </section>
  </main>
</template>
