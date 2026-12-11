<script setup>
import { onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'
import { LocateFixed, Store } from 'lucide-vue-next'
import ConsumerLayout from '../../layouts/ConsumerLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import { catalogService } from '../../services/catalog.service'
import { storeService } from '../../services/store.service'
import { useAuthStore } from '../../stores/auth'
import { useGeolocation } from '../../composables/useGeolocation'
import { formatIDR } from '../../utils/currency'
import { formatIndonesianPhone } from '../../utils/phone'
import { slugify } from '../../utils/slug'
import { normalizeSupabaseError } from '../../utils/errors'

const router = useRouter()
const auth = useAuthStore()
const geo = useGeolocation()

const submitting = ref(false)
const adminFeePerKm = ref(null)
const logoFile = ref(null)
const coverFile = ref(null)
const errorMessage = ref('')

const form = reactive({
  store_name: '',
  slug: '',
  description: '',
  whatsapp_number: auth.profile?.phone || '',
  business_type: 'groceries',
  address_detail: '',
  province: '',
  city: '',
  district: '',
  village: '',
  postal_code: '',
  latitude: '',
  longitude: '',
  opening_time: '07:00',
  closing_time: '21:00',
  free_delivery_radius_km: 2,
  max_delivery_radius_km: 6,
})

watch(
  () => form.store_name,
  (val) => {
    form.slug = slugify(val)
  },
)

onMounted(async () => {
  if (auth.isSeller) {
    router.replace('/seller/dashboard')
    return
  }
  try {
    const settings = await catalogService.getPlatformSettings()
    adminFeePerKm.value = settings?.delivery_fee_per_km ?? null
  } catch {
    // ignore
  }
})

async function handleCaptureGps() {
  try {
    const coords = await geo.captureLocation()
    form.latitude = coords.latitude
    form.longitude = coords.longitude
    toast.success('Store GPS coordinates captured!')
  } catch (err) {
    toast.error(err.message)
  }
}

async function handleSubmit() {
  errorMessage.value = ''

  if (!form.store_name.trim() || !form.slug.trim()) {
    errorMessage.value = 'Store name is required.'
    return
  }
  if (!form.whatsapp_number.trim()) {
    errorMessage.value = 'WhatsApp number is required.'
    return
  }
  if (!form.address_detail.trim() || !form.city.trim() || !form.district.trim()) {
    errorMessage.value = 'Store address, city, and district are required.'
    return
  }
  if (form.latitude === '' || form.longitude === '') {
    errorMessage.value = 'Store latitude and longitude are required for delivery distance calculation.'
    return
  }

  const freeRadius = Number(form.free_delivery_radius_km)
  const maxRadius = Number(form.max_delivery_radius_km)
  if (freeRadius < 0) {
    errorMessage.value = 'Free delivery radius must be 0 or greater.'
    return
  }
  if (maxRadius <= 0) {
    errorMessage.value = 'Maximum delivery radius must be greater than 0.'
    return
  }
  if (freeRadius > maxRadius) {
    errorMessage.value = 'Free delivery radius cannot exceed maximum delivery radius.'
    return
  }

  submitting.value = true
  try {
    const storeId = await storeService.registerStore({
      ...form,
      whatsapp_number: formatIndonesianPhone(form.whatsapp_number),
    })

    let logoPath = null
    let coverPath = null
    if (logoFile.value) {
      logoPath = await storeService.uploadStoreAsset(storeId, 'logo', logoFile.value)
    }
    if (coverFile.value) {
      coverPath = await storeService.uploadStoreAsset(storeId, 'cover', coverFile.value)
    }

    await storeService.updateStore(storeId, {
      ...form,
      whatsapp_number: formatIndonesianPhone(form.whatsapp_number),
      logo_path: logoPath,
      cover_path: coverPath,
    })

    await auth.refreshAccount()
    toast.success('Your store is live! Welcome to Seller Workspace.')
    router.replace('/seller/dashboard')
  } catch (err) {
    errorMessage.value = normalizeSupabaseError(err, 'Failed to register store.')
    toast.error(errorMessage.value)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <ConsumerLayout>
    <div class="max-w-230 mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10 flex flex-col gap-6">
      <div class="flex items-start gap-3">
        <div class="w-11 h-11 rounded-xl bg-light-teal text-teal flex items-center justify-center shrink-0">
          <Store class="w-6 h-6" />
        </div>
        <div>
          <h1 class="text-[28px] lg:text-[32px] font-bold text-charcoal">Open Your Seller Store</h1>
          <p class="text-[14px] text-text-secondary">
            Register once with your existing WiraWarga account. Onboarding is immediate—no manual approval required.
          </p>
        </div>
      </div>

      <form class="bg-white border border-border-subtle rounded-[20px] p-6 sm:p-8 flex flex-col gap-6" @submit.prevent="handleSubmit">
        <!-- Store Basics -->
        <section class="flex flex-col gap-4">
          <h2 class="text-[18px] font-bold text-charcoal border-b border-border-subtle pb-2">
            1. Store Information
          </h2>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="flex flex-col gap-1.5">
              <label class="text-[13px] font-semibold text-charcoal">Store Name *</label>
              <input
                v-model="form.store_name"
                type="text"
                placeholder="Warung Bu Sari"
                required
                class="border border-border-subtle rounded-[9px] p-3 text-[14px] focus:outline-none focus:border-teal"
              />
            </div>
            <div class="flex flex-col gap-1.5">
              <label class="text-[13px] font-semibold text-charcoal">Store Slug *</label>
              <input
                v-model="form.slug"
                type="text"
                placeholder="warung-bu-sari"
                required
                class="border border-border-subtle rounded-[9px] p-3 text-[14px] bg-bg-app focus:outline-none focus:border-teal"
              />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="flex flex-col gap-1.5">
              <label class="text-[13px] font-semibold text-charcoal">Business Type *</label>
              <select
                v-model="form.business_type"
                class="border border-border-subtle rounded-[9px] p-3 text-[14px] bg-white focus:outline-none focus:border-teal"
              >
                <option value="groceries">Groceries</option>
                <option value="food">Ready to Eat</option>
                <option value="both">Both (Groceries & Ready to Eat)</option>
              </select>
            </div>
            <div class="flex flex-col gap-1.5">
              <label class="text-[13px] font-semibold text-charcoal">WhatsApp Number *</label>
              <input
                v-model="form.whatsapp_number"
                type="tel"
                placeholder="081234567890"
                required
                class="border border-border-subtle rounded-[9px] p-3 text-[14px] focus:outline-none focus:border-teal"
              />
            </div>
          </div>

          <div class="flex flex-col gap-1.5">
            <label class="text-[13px] font-semibold text-charcoal">Store Description</label>
            <textarea
              v-model="form.description"
              rows="2"
              placeholder="Everyday groceries and fresh neighborhood favorites..."
              class="border border-border-subtle rounded-[9px] p-3 text-[14px] focus:outline-none focus:border-teal"
            />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="flex flex-col gap-1.5">
              <label class="text-[13px] font-semibold text-charcoal">Store Logo (JPG/PNG/WEBP, max 5MB)</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                class="text-[13px] text-text-secondary"
                @change="(e) => (logoFile = e.target.files?.[0] || null)"
              />
            </div>
            <div class="flex flex-col gap-1.5">
              <label class="text-[13px] font-semibold text-charcoal">Store Cover Image (optional)</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                class="text-[13px] text-text-secondary"
                @change="(e) => (coverFile = e.target.files?.[0] || null)"
              />
            </div>
          </div>
        </section>

        <!-- Location & Hours -->
        <section class="flex flex-col gap-4">
          <h2 class="text-[18px] font-bold text-charcoal border-b border-border-subtle pb-2">
            2. Store Location & Operating Hours
          </h2>

          <div class="flex flex-col gap-1.5">
            <label class="text-[13px] font-semibold text-charcoal">Full Address *</label>
            <input
              v-model="form.address_detail"
              type="text"
              required
              placeholder="Jl. Tubagus Ismail No. 15"
              class="border border-border-subtle rounded-[9px] p-3 text-[14px] focus:outline-none focus:border-teal"
            />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <input
              v-model="form.province"
              type="text"
              placeholder="Province"
              class="border border-border-subtle rounded-[9px] p-3 text-[13px]"
            />
            <input
              v-model="form.city"
              type="text"
              placeholder="City *"
              required
              class="border border-border-subtle rounded-[9px] p-3 text-[13px]"
            />
            <input
              v-model="form.district"
              type="text"
              placeholder="District *"
              required
              class="border border-border-subtle rounded-[9px] p-3 text-[13px]"
            />
            <input
              v-model="form.postal_code"
              type="text"
              placeholder="Postal Code"
              class="border border-border-subtle rounded-[9px] p-3 text-[13px]"
            />
          </div>

          <div class="bg-light-teal/70 rounded-xl p-4 flex flex-col gap-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <p class="text-[13px] font-bold text-charcoal">Store GPS Coordinates *</p>
              <BaseButton variant="secondary" size="sm" :disabled="geo.loading.value" @click="handleCaptureGps">
                <LocateFixed class="w-4 h-4" />
                {{ geo.loading.value ? 'Capturing...' : 'Use Current GPS' }}
              </BaseButton>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                v-model="form.latitude"
                type="number"
                step="0.0000001"
                placeholder="Latitude (e.g. -6.8891234)"
                required
                class="bg-white border border-border-subtle rounded-[9px] p-2.5 text-[13px]"
              />
              <input
                v-model="form.longitude"
                type="number"
                step="0.0000001"
                placeholder="Longitude (e.g. 107.6145678)"
                required
                class="bg-white border border-border-subtle rounded-[9px] p-2.5 text-[13px]"
              />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="flex flex-col gap-1.5">
              <label class="text-[13px] font-semibold text-charcoal">Opening Time</label>
              <input v-model="form.opening_time" type="time" class="border border-border-subtle rounded-[9px] p-3 text-[14px]" />
            </div>
            <div class="flex flex-col gap-1.5">
              <label class="text-[13px] font-semibold text-charcoal">Closing Time</label>
              <input v-model="form.closing_time" type="time" class="border border-border-subtle rounded-[9px] p-3 text-[14px]" />
            </div>
          </div>
        </section>

        <!-- Delivery Radius -->
        <section class="flex flex-col gap-4">
          <h2 class="text-[18px] font-bold text-charcoal border-b border-border-subtle pb-2">
            3. Seller Delivery Coverage
          </h2>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div class="flex flex-col gap-1.5">
              <label class="text-[13px] font-semibold text-charcoal">Free Delivery Radius (km)</label>
              <input
                v-model="form.free_delivery_radius_km"
                type="number"
                min="0"
                step="0.5"
                required
                class="border border-border-subtle rounded-[9px] p-3 text-[14px]"
              />
            </div>
            <div class="flex flex-col gap-1.5">
              <label class="text-[13px] font-semibold text-charcoal">Maximum Delivery Radius (km)</label>
              <input
                v-model="form.max_delivery_radius_km"
                type="number"
                min="0.5"
                step="0.5"
                required
                class="border border-border-subtle rounded-[9px] p-3 text-[14px]"
              />
            </div>
            <div class="flex flex-col gap-1.5">
              <label class="text-[13px] font-semibold text-charcoal">Admin Rate per km (read-only)</label>
              <div class="border border-border-subtle bg-bg-app rounded-[9px] p-3 text-[14px] text-text-secondary">
                {{ adminFeePerKm !== null ? `${formatIDR(adminFeePerKm)} / km` : 'Pending Admin setup' }}
              </div>
            </div>
          </div>
        </section>

        <p
          v-if="errorMessage"
          role="alert"
          class="text-[13px] text-danger bg-[#fef2f2] border border-[#fecaca] rounded-[10px] p-3"
        >
          {{ errorMessage }}
        </p>

        <div class="flex justify-end">
          <BaseButton type="submit" variant="primary" :disabled="submitting">
            {{ submitting ? 'Creating Store...' : 'Launch My Store' }}
          </BaseButton>
        </div>
      </form>
    </div>
  </ConsumerLayout>
</template>
