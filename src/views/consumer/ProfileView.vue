<script setup>
import { ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { toast } from 'vue-sonner'
import { LogOut, MapPin, Shield, Store } from 'lucide-vue-next'
import ConsumerLayout from '../../layouts/ConsumerLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import StatusBadge from '../../components/common/StatusBadge.vue'
import { authService } from '../../services/auth.service'
import { useAuthStore } from '../../stores/auth'
import { useCartStore } from '../../stores/cart'
import { useNotificationsStore } from '../../stores/notifications'
import { formatIndonesianPhone } from '../../utils/phone'
import { normalizeSupabaseError } from '../../utils/errors'

const router = useRouter()
const auth = useAuthStore()
const cartStore = useCartStore()
const notificationsStore = useNotificationsStore()

const fullName = ref(auth.profile?.full_name || '')
const phone = ref(auth.profile?.phone || '')
const saving = ref(false)

watch(
  () => auth.profile,
  (p) => {
    if (p) {
      fullName.value = p.full_name || ''
      phone.value = p.phone || ''
    }
  },
  { immediate: true },
)

async function handleSaveProfile() {
  if (!fullName.value.trim()) {
    toast.error('Full name is required.')
    return
  }
  saving.value = true
  try {
    await authService.updateProfile(auth.userId, {
      fullName: fullName.value.trim(),
      phone: phone.value.trim() ? formatIndonesianPhone(phone.value) : null,
    })
    await auth.refreshAccount()
    toast.success('Profile updated.')
  } catch (err) {
    toast.error(normalizeSupabaseError(err, 'Failed to update profile.'))
  } finally {
    saving.value = false
  }
}

async function handleSignOut() {
  await auth.signOut()
  cartStore.reset()
  notificationsStore.reset()
  router.replace('/sign-in')
}
</script>

<template>
  <ConsumerLayout>
    <div class="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10 flex flex-col gap-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-[28px] lg:text-[32px] font-bold text-[#2e3539]">My Profile</h1>
          <p class="text-[14px] text-[#68767b]">Manage your WiraWarga account details and roles.</p>
        </div>
        <BaseButton variant="outline" size="sm" @click="handleSignOut">
          <LogOut class="w-4 h-4" />
          Sign Out
        </BaseButton>
      </div>

      <!-- Role & Shortcut Cards -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <RouterLink
          to="/addresses"
          class="bg-white border border-[#e2e8ea] rounded-[14px] p-5 flex items-center gap-3.5 hover:border-[#007b93]"
        >
          <div class="w-10 h-10 rounded-[10px] bg-[#edf5f6] text-[#007b93] flex items-center justify-center">
            <MapPin class="w-5 h-5" />
          </div>
          <div>
            <p class="text-[14px] font-bold text-[#2e3539]">My Addresses</p>
            <p class="text-[12px] text-[#68767b]">Delivery locations & GPS</p>
          </div>
        </RouterLink>

        <RouterLink
          :to="auth.isSeller ? '/seller/dashboard' : '/seller/register'"
          class="bg-white border border-[#e2e8ea] rounded-[14px] p-5 flex items-center gap-3.5 hover:border-[#007b93]"
        >
          <div class="w-10 h-10 rounded-[10px] bg-[#edf5f6] text-[#007b93] flex items-center justify-center">
            <Store class="w-5 h-5" />
          </div>
          <div>
            <p class="text-[14px] font-bold text-[#2e3539]">
              {{ auth.isSeller ? 'Seller Dashboard' : 'Start Selling' }}
            </p>
            <p class="text-[12px] text-[#68767b]">
              {{ auth.isSeller ? auth.store?.store_name : 'Open your local store' }}
            </p>
          </div>
        </RouterLink>

        <RouterLink
          to="/settings"
          class="bg-white border border-[#e2e8ea] rounded-[14px] p-5 flex items-center gap-3.5 hover:border-[#007b93]"
        >
          <div class="w-10 h-10 rounded-[10px] bg-[#edf5f6] text-[#007b93] flex items-center justify-center">
            <Shield class="w-5 h-5" />
          </div>
          <div>
            <p class="text-[14px] font-bold text-[#2e3539]">Account Settings</p>
            <p class="text-[12px] text-[#68767b]">Change password & security</p>
          </div>
        </RouterLink>
      </div>

      <!-- Profile Form -->
      <form
        class="bg-white border border-[#e2e8ea] rounded-[16px] p-6 sm:p-8 flex flex-col gap-5"
        @submit.prevent="handleSaveProfile"
      >
        <div class="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#e2e8ea]">
          <div>
            <h2 class="text-[18px] font-bold text-[#2e3539]">Account Information</h2>
            <p class="text-[12px] text-[#68767b]">{{ auth.userEmail }}</p>
          </div>
          <div class="flex items-center gap-2">
            <StatusBadge :status="auth.profile?.status || 'active'" />
            <span
              v-for="role in auth.roles"
              :key="role"
              class="px-2.5 py-1 rounded-full bg-[#edf5f6] text-[#007b93] text-[11px] font-semibold capitalize"
            >
              {{ role }}
            </span>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div class="flex flex-col gap-1.5">
            <label for="profile-name" class="text-[13px] font-semibold text-[#2e3539]">Full name</label>
            <input
              id="profile-name"
              v-model="fullName"
              type="text"
              required
              class="w-full bg-white border border-[#e2e8ea] rounded-[10px] p-3 text-[14px] text-[#2e3539] focus:outline-none focus:border-[#007b93]"
            />
          </div>

          <div class="flex flex-col gap-1.5">
            <label for="profile-phone" class="text-[13px] font-semibold text-[#2e3539]">Phone / WhatsApp</label>
            <input
              id="profile-phone"
              v-model="phone"
              type="tel"
              placeholder="+6281234567890"
              class="w-full bg-white border border-[#e2e8ea] rounded-[10px] p-3 text-[14px] text-[#2e3539] focus:outline-none focus:border-[#007b93]"
            />
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-3 pt-2">
          <RouterLink v-if="auth.isAdmin" to="/admin/dashboard">
            <BaseButton variant="secondary" size="sm">Open Admin Workspace</BaseButton>
          </RouterLink>
          <div class="ml-auto">
            <BaseButton type="submit" variant="primary" :disabled="saving">
              {{ saving ? 'Saving...' : 'Save Changes' }}
            </BaseButton>
          </div>
        </div>
      </form>
    </div>
  </ConsumerLayout>
</template>
