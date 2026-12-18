<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { toast } from 'vue-sonner'
import { LocateFixed, Truck } from 'lucide-vue-next'
import SellerLayout from '../../layouts/SellerLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import StatusBadge from '../../components/common/StatusBadge.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import { catalogService } from '../../services/catalog.service'
import { storeService } from '../../services/store.service'
import { useAuthStore } from '../../stores/auth'
import { useGeolocation } from '../../composables/useGeolocation'
import { formatIDR } from '../../utils/currency'
import { reverseGeocode } from '../../utils/geocoding'
import { formatIndonesianPhone } from '../../utils/phone'
import { normalizeSupabaseError } from '../../utils/errors'

const auth = useAuthStore()
const geo = useGeolocation()

const loading = ref(true)
const saving = ref(false)
const resolvingAddress = ref(false)
const storeData = ref(null)
const adminFeePerKm = ref(null)
const logoFile = ref(null)
const coverFile = ref(null)

const form = reactive({
  store_name: '',
  slug: '',
  description: '',
  whatsapp_number: '',
  business_type: 'groceries',
  address_detail: '',
  province: '',
  city: '',
  district: '',
  postal_code: '',
  latitude: '',
  longitude: '',
  opening_time: '',
  closing_time: '',
  free_delivery_radius_km: 0,
  max_delivery_radius_km: 5,
})

const coverageSummary = computed(() => {
  const free = Number(form.free_delivery_radius_km || 0)
  const max = Number(form.max_delivery_radius_km || 0)
  const sampleExtraKm = Math.max(0, Math.ceil(max - free))
  const rate = adminFeePerKm.value !== null ? Number(adminFeePerKm.value) : null
  return {
    free,
    max,
    maxEdgeFee: rate !== null ? sampleExtraKm * rate : null,
  }
})

async function loadStore() {
  loading.value = true
  try {
    const [st, settings] = await Promise.all([
      storeService.getMyStore(auth.userId),
      catalogService.getPlatformSettings(),
    ])
    storeData.value = st
    adminFeePerKm.value = settings?.delivery_fee_per_km ?? null

    if (st) {
      form.store_name = st.store_name
      form.slug = st.slug
      form.description = st.description || ''
      form.whatsapp_number = st.whatsapp_number
      form.business_type = st.business_type
      form.address_detail = st.address_detail
      form.province = st.province || ''
      form.city = st.city || ''
      form.district = st.district || ''
      form.postal_code = st.postal_code || ''
      form.latitude = st.latitude ?? ''
      form.longitude = st.longitude ?? ''
      form.opening_time = st.opening_time ? st.opening_time.slice(0, 5) : ''
      form.closing_time = st.closing_time ? st.closing_time.slice(0, 5) : ''
      form.free_delivery_radius_km = st.free_delivery_radius_km ?? 0
      form.max_delivery_radius_km = st.max_delivery_radius_km ?? ''
    }
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  } finally {
    loading.value = false
  }
}

function applyResolvedAddress(place) {
  if (place.address_detail) form.address_detail = place.address_detail
  if (place.district) form.district = place.district
  if (place.city) form.city = place.city
  if (place.province) form.province = place.province
  if (place.postal_code) form.postal_code = place.postal_code
}

async function handleCaptureGps() {
  try {
    const coords = await geo.captureLocation()
    form.latitude = coords.latitude
    form.longitude = coords.longitude

    resolvingAddress.value = true
    try {
      const place = await reverseGeocode(coords.latitude, coords.longitude)
      applyResolvedAddress(place)
      toast.success('Store location filled from your current GPS.')
    } catch (lookupErr) {
      toast.error(lookupErr.message || 'GPS captured, but the street address could not be resolved.')
    } finally {
      resolvingAddress.value = false
    }
  } catch (err) {
    toast.error(err.message)
  }
}

async function handleSave() {
  if (!storeData.value) return
  const free = Number(form.free_delivery_radius_km)
  const max = Number(form.max_delivery_radius_km)
  if (free < 0) {
    toast.error('Free delivery radius must be 0 or greater.')
    return
  }
  if (!max || max <= 0) {
    toast.error('Maximum delivery radius must be greater than 0.')
    return
  }
  if (free > max) {
    toast.error('Free delivery radius cannot exceed maximum delivery radius.')
    return
  }

  saving.value = true
  try {
    let logoPath = storeData.value.logo_path
    let coverPath = storeData.value.cover_path

    if (logoFile.value) {
      logoPath = await storeService.uploadStoreAsset(storeData.value.id, 'logo', logoFile.value)
    }
    if (coverFile.value) {
      coverPath = await storeService.uploadStoreAsset(storeData.value.id, 'cover', coverFile.value)
    }

    await storeService.updateStore(storeData.value.id, {
      ...form,
      whatsapp_number: formatIndonesianPhone(form.whatsapp_number),
      logo_path: logoPath,
      cover_path: coverPath,
    })
    await auth.refreshAccount()
    await loadStore()
    toast.success('Store changes saved.')
  } catch (err) {
    toast.error(normalizeSupabaseError(err, 'Failed to save store settings.'))
  } finally {
    saving.value = false
  }
}

onMounted(loadStore)
</script>

<template>
  <SellerLayout>
    <div class="max-w-230 flex flex-col gap-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-[28px] lg:text-[32px] font-bold text-charcoal">My Store & Delivery Settings</h1>
          <p class="text-[14px] text-text-secondary">
            Manage store profile, WhatsApp contact, location, and delivery coverage radius.
          </p>
        </div>
        <StatusBadge v-if="storeData" :status="storeData.status" />
      </div>

      <LoadingSkeleton v-if="loading" variant="list" :rows="4" />

      <form
        v-else
        class="bg-white border border-border-subtle rounded-2xl p-6 sm:p-8 flex flex-col gap-6"
        @submit.prevent="handleSave"
      >
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div class="flex flex-col gap-1.5">
            <label class="text-[13px] font-semibold text-charcoal">Store Name *</label>
            <input v-model="form.store_name" type="text" required class="border border-border-subtle rounded-[9px] p-3 text-[14px]" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-[13px] font-semibold text-charcoal">WhatsApp Number *</label>
            <input v-model="form.whatsapp_number" type="tel" required class="border border-border-subtle rounded-[9px] p-3 text-[14px]" />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="flex flex-col gap-1.5">
            <label class="text-[13px] font-semibold text-charcoal">Business Type</label>
            <select v-model="form.business_type" class="border border-border-subtle rounded-[9px] p-3 text-[14px] bg-white">
              <option value="groceries">Groceries</option>
              <option value="food">Ready to Eat</option>
              <option value="both">Both</option>
            </select>
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-[13px] font-semibold text-charcoal">Opening Time</label>
            <input v-model="form.opening_time" type="time" class="border border-border-subtle rounded-[9px] p-3 text-[14px]" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-[13px] font-semibold text-charcoal">Closing Time</label>
            <input v-model="form.closing_time" type="time" class="border border-border-subtle rounded-[9px] p-3 text-[14px]" />
          </div>
        </div>

        <div class="flex flex-col gap-1.5">
          <label class="text-[13px] font-semibold text-charcoal">Description</label>
          <textarea v-model="form.description" rows="2" class="border border-border-subtle rounded-[9px] p-3 text-[14px]" />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div class="flex flex-col gap-1.5">
            <label class="text-[13px] font-semibold text-charcoal">Replace Store Logo</label>
            <input type="file" accept="image/jpeg,image/png,image/webp" class="text-[13px]" @change="(e) => (logoFile = e.target.files?.[0] || null)" />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-[13px] font-semibold text-charcoal">Replace Cover Image</label>
            <input type="file" accept="image/jpeg,image/png,image/webp" class="text-[13px]" @change="(e) => (coverFile = e.target.files?.[0] || null)" />
          </div>
        </div>

        <!-- Location -->
        <div class="border-t border-border-subtle pt-5 flex flex-col gap-4">
          <h2 class="text-[18px] font-bold text-charcoal">Store Location</h2>
          <input v-model="form.address_detail" type="text" required class="border border-border-subtle rounded-[9px] p-3 text-[14px]" />
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input v-model="form.district" type="text" placeholder="District" class="border border-border-subtle rounded-[9px] p-3 text-[13px]" />
            <input v-model="form.city" type="text" placeholder="City" class="border border-border-subtle rounded-[9px] p-3 text-[13px]" />
            <input v-model="form.province" type="text" placeholder="Province" class="border border-border-subtle rounded-[9px] p-3 text-[13px]" />
          </div>
          <div class="bg-light-teal/70 rounded-xl p-4 flex flex-col gap-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <p class="text-[13px] font-bold text-charcoal">GPS Coordinates</p>
              <BaseButton variant="secondary" size="sm" :disabled="geo.loading.value || resolvingAddress" @click="handleCaptureGps">
                <LocateFixed class="w-4 h-4" />
                {{ geo.loading.value ? 'Capturing...' : resolvingAddress ? 'Looking up address...' : 'Capture Current GPS' }}
              </BaseButton>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <input v-model="form.latitude" type="number" step="0.0000001" required class="bg-white border border-border-subtle rounded-[9px] p-2.5 text-[13px]" />
              <input v-model="form.longitude" type="number" step="0.0000001" required class="bg-white border border-border-subtle rounded-[9px] p-2.5 text-[13px]" />
            </div>
          </div>
        </div>

        <!-- Delivery Coverage -->
        <div class="border-t border-border-subtle pt-5 flex flex-col gap-4">
          <div class="flex items-center gap-2">
            <Truck class="w-5 h-5 text-teal" />
            <h2 class="text-[18px] font-bold text-charcoal">Delivery Coverage & Fee Preview</h2>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div class="flex flex-col gap-1.5">
              <label class="text-[13px] font-semibold text-charcoal">Free Delivery Radius (km)</label>
              <input v-model="form.free_delivery_radius_km" type="number" min="0" step="0.5" required class="border border-border-subtle rounded-[9px] p-3 text-[14px]" />
            </div>
            <div class="flex flex-col gap-1.5">
              <label class="text-[13px] font-semibold text-charcoal">Maximum Delivery Radius (km)</label>
              <input v-model="form.max_delivery_radius_km" type="number" min="0.5" step="0.5" required class="border border-border-subtle rounded-[9px] p-3 text-[14px]" />
            </div>
            <div class="flex flex-col gap-1.5">
              <label class="text-[13px] font-semibold text-charcoal">Admin Fee per km (read-only)</label>
              <div class="border border-border-subtle bg-bg-app rounded-[9px] p-3 text-[14px] text-text-secondary">
                {{ adminFeePerKm !== null ? `${formatIDR(adminFeePerKm)} / km` : 'Not configured by Admin' }}
              </div>
            </div>
          </div>

          <div class="bg-light-teal rounded-xl p-4 text-[13px] text-charcoal flex flex-col gap-1">
            <p class="font-semibold">Coverage Preview</p>
            <p class="text-text-secondary">
              • Orders within <strong>0 – {{ coverageSummary.free }} km</strong>: Consumer pays <strong>Rp0</strong> delivery fee.
            </p>
            <p class="text-text-secondary">
              • Orders between <strong>{{ coverageSummary.free }} – {{ coverageSummary.max }} km</strong>:
              <span v-if="coverageSummary.maxEdgeFee !== null">
                up to <strong>{{ formatIDR(coverageSummary.maxEdgeFee) }}</strong> ({{ formatIDR(adminFeePerKm) }} per extra started km).
              </span>
              <span v-else>waiting for Admin rate configuration.</span>
            </p>
            <p class="text-text-secondary">
              • Orders beyond <strong>{{ coverageSummary.max }} km</strong>: checkout blocked automatically.
            </p>
          </div>
        </div>

        <div class="flex justify-end">
          <BaseButton type="submit" variant="primary" :disabled="saving">
            {{ saving ? 'Saving...' : 'Save Store Changes' }}
          </BaseButton>
        </div>
      </form>
    </div>
  </SellerLayout>
</template>
