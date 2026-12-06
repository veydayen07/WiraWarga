<script setup>
import { onMounted, reactive, ref } from 'vue'
import { toast } from 'vue-sonner'
import { Check, LocateFixed, MapPin, Pencil, Plus, Trash2 } from 'lucide-vue-next'
import ConsumerLayout from '../../layouts/ConsumerLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import ConfirmDialog from '../../components/common/ConfirmDialog.vue'
import EmptyState from '../../components/common/EmptyState.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import { addressService } from '../../services/address.service'
import { useAuthStore } from '../../stores/auth'
import { useGeolocation } from '../../composables/useGeolocation'
import { formatIndonesianPhone } from '../../utils/phone'
import { normalizeSupabaseError } from '../../utils/errors'

const auth = useAuthStore()
const geo = useGeolocation()

const loading = ref(true)
const addresses = ref([])
const formOpen = ref(false)
const editingId = ref(null)
const saving = ref(false)
const deleteTarget = ref(null)
const deleting = ref(false)

const form = reactive({
  label: 'Home',
  recipient_name: '',
  recipient_phone: '',
  address_detail: '',
  province: '',
  city: '',
  district: '',
  village: '',
  postal_code: '',
  latitude: '',
  longitude: '',
  is_default: false,
})

function resetForm() {
  editingId.value = null
  form.label = 'Home'
  form.recipient_name = auth.profile?.full_name || ''
  form.recipient_phone = auth.profile?.phone || ''
  form.address_detail = ''
  form.province = ''
  form.city = ''
  form.district = ''
  form.village = ''
  form.postal_code = ''
  form.latitude = ''
  form.longitude = ''
  form.is_default = addresses.value.length === 0
}

function openCreate() {
  resetForm()
  formOpen.value = true
}

function openEdit(addr) {
  editingId.value = addr.id
  form.label = addr.label || 'Home'
  form.recipient_name = addr.recipient_name
  form.recipient_phone = addr.recipient_phone
  form.address_detail = addr.address_detail
  form.province = addr.province
  form.city = addr.city
  form.district = addr.district
  form.village = addr.village || ''
  form.postal_code = addr.postal_code || ''
  form.latitude = addr.latitude ?? ''
  form.longitude = addr.longitude ?? ''
  form.is_default = Boolean(addr.is_default)
  formOpen.value = true
}

async function handleCaptureGps() {
  try {
    const coords = await geo.captureLocation()
    form.latitude = coords.latitude
    form.longitude = coords.longitude
    toast.success('GPS coordinates captured!')
  } catch (err) {
    toast.error(err.message)
  }
}

async function loadAddresses() {
  if (!auth.userId) return
  loading.value = true
  try {
    addresses.value = await addressService.listAddresses(auth.userId)
  } catch (err) {
    toast.error(normalizeSupabaseError(err, 'Unable to load addresses.'))
  } finally {
    loading.value = false
  }
}

async function handleSave() {
  if (
    !form.recipient_name.trim() ||
    !form.recipient_phone.trim() ||
    !form.address_detail.trim() ||
    !form.province.trim() ||
    !form.city.trim() ||
    !form.district.trim()
  ) {
    toast.error('Please fill in all required address fields.')
    return
  }
  if (form.latitude === '' || form.longitude === '') {
    toast.error('Please capture or enter delivery coordinates for distance verification.')
    return
  }

  saving.value = true
  try {
    const payload = {
      ...form,
      recipient_phone: formatIndonesianPhone(form.recipient_phone),
    }
    if (editingId.value) {
      await addressService.updateAddress(auth.userId, editingId.value, payload)
      toast.success('Address updated.')
    } else {
      await addressService.createAddress(auth.userId, payload)
      toast.success('Address saved.')
    }
    formOpen.value = false
    await loadAddresses()
  } catch (err) {
    toast.error(normalizeSupabaseError(err, 'Failed to save address.'))
  } finally {
    saving.value = false
  }
}

async function handleSetDefault(addr) {
  try {
    await addressService.setDefaultAddress(auth.userId, addr.id)
    toast.success(`${addr.label} set as default address.`)
    await loadAddresses()
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  }
}

async function confirmDelete() {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await addressService.deleteAddress(auth.userId, deleteTarget.value.id)
    deleteTarget.value = null
    toast.success('Address deleted.')
    await loadAddresses()
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  } finally {
    deleting.value = false
  }
}

onMounted(loadAddresses)
</script>

<template>
  <ConsumerLayout>
    <div class="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10 flex flex-col gap-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-[28px] lg:text-[32px] font-bold text-[#2e3539]">My Addresses</h1>
          <p class="text-[14px] text-[#68767b]">
            Save your delivery addresses with GPS coordinates for accurate distance and fee calculation.
          </p>
        </div>
        <BaseButton variant="primary" size="sm" @click="openCreate">
          <Plus class="w-4 h-4" />
          Add Address
        </BaseButton>
      </div>

      <!-- Add / Edit Form -->
      <form
        v-if="formOpen"
        class="bg-white border border-[#007b93]/40 rounded-[16px] p-6 flex flex-col gap-4"
        @submit.prevent="handleSave"
      >
        <div class="flex items-center justify-between">
          <h2 class="text-[18px] font-bold text-[#2e3539]">
            {{ editingId ? 'Edit Address' : 'Add New Address' }}
          </h2>
          <BaseButton variant="outline" size="sm" @click="formOpen = false">Cancel</BaseButton>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="flex flex-col gap-1">
            <label class="text-[12px] font-semibold text-[#2e3539]">Label</label>
            <input
              v-model="form.label"
              type="text"
              placeholder="Home / Office"
              class="border border-[#e2e8ea] rounded-[9px] p-3 text-[13px] focus:outline-none focus:border-[#007b93]"
            />
          </div>
          <div class="flex flex-col gap-1">
            <label class="text-[12px] font-semibold text-[#2e3539]">Recipient Name *</label>
            <input
              v-model="form.recipient_name"
              type="text"
              required
              class="border border-[#e2e8ea] rounded-[9px] p-3 text-[13px] focus:outline-none focus:border-[#007b93]"
            />
          </div>
          <div class="flex flex-col gap-1">
            <label class="text-[12px] font-semibold text-[#2e3539]">Recipient Phone *</label>
            <input
              v-model="form.recipient_phone"
              type="tel"
              required
              placeholder="081234567890"
              class="border border-[#e2e8ea] rounded-[9px] p-3 text-[13px] focus:outline-none focus:border-[#007b93]"
            />
          </div>
        </div>

        <div class="flex flex-col gap-1">
          <label class="text-[12px] font-semibold text-[#2e3539]">Street / Full Address Detail *</label>
          <textarea
            v-model="form.address_detail"
            rows="2"
            required
            placeholder="Jl. Ir. H. Juanda No. 120, RT 02 / RW 05"
            class="border border-[#e2e8ea] rounded-[9px] p-3 text-[13px] focus:outline-none focus:border-[#007b93]"
          />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div class="flex flex-col gap-1">
            <label class="text-[12px] font-semibold text-[#2e3539]">Province *</label>
            <input
              v-model="form.province"
              type="text"
              required
              placeholder="Jawa Barat"
              class="border border-[#e2e8ea] rounded-[9px] p-3 text-[13px] focus:outline-none focus:border-[#007b93]"
            />
          </div>
          <div class="flex flex-col gap-1">
            <label class="text-[12px] font-semibold text-[#2e3539]">City / Regency *</label>
            <input
              v-model="form.city"
              type="text"
              required
              placeholder="Bandung"
              class="border border-[#e2e8ea] rounded-[9px] p-3 text-[13px] focus:outline-none focus:border-[#007b93]"
            />
          </div>
          <div class="flex flex-col gap-1">
            <label class="text-[12px] font-semibold text-[#2e3539]">District *</label>
            <input
              v-model="form.district"
              type="text"
              required
              placeholder="Coblong"
              class="border border-[#e2e8ea] rounded-[9px] p-3 text-[13px] focus:outline-none focus:border-[#007b93]"
            />
          </div>
          <div class="flex flex-col gap-1">
            <label class="text-[12px] font-semibold text-[#2e3539]">Postal Code</label>
            <input
              v-model="form.postal_code"
              type="text"
              placeholder="40132"
              class="border border-[#e2e8ea] rounded-[9px] p-3 text-[13px] focus:outline-none focus:border-[#007b93]"
            />
          </div>
        </div>

        <!-- Coordinates -->
        <div class="bg-[#edf5f6]/70 rounded-[12px] p-4 flex flex-col gap-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p class="text-[13px] font-bold text-[#2e3539]">Delivery Coordinates (Required for Checkout)</p>
              <p class="text-[12px] text-[#68767b]">Used to calculate distance from Seller store and delivery fee.</p>
            </div>
            <BaseButton variant="secondary" size="sm" :disabled="geo.loading.value" @click="handleCaptureGps">
              <LocateFixed class="w-4 h-4" />
              {{ geo.loading.value ? 'Capturing GPS...' : 'Use Current GPS Location' }}
            </BaseButton>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              v-model="form.latitude"
              type="number"
              step="0.0000001"
              placeholder="Latitude (e.g. -6.8891234)"
              required
              class="bg-white border border-[#e2e8ea] rounded-[9px] p-2.5 text-[13px]"
            />
            <input
              v-model="form.longitude"
              type="number"
              step="0.0000001"
              placeholder="Longitude (e.g. 107.6145678)"
              required
              class="bg-white border border-[#e2e8ea] rounded-[9px] p-2.5 text-[13px]"
            />
          </div>
        </div>

        <label class="inline-flex items-center gap-2 text-[13px] font-medium text-[#2e3539] cursor-pointer">
          <input v-model="form.is_default" type="checkbox" class="accent-[#007b93]" />
          Set as my default delivery address
        </label>

        <div class="flex justify-end">
          <BaseButton type="submit" variant="primary" :disabled="saving">
            {{ saving ? 'Saving...' : editingId ? 'Update Address' : 'Save Address' }}
          </BaseButton>
        </div>
      </form>

      <LoadingSkeleton v-if="loading" variant="list" :rows="3" />

      <div v-else-if="addresses.length" class="flex flex-col gap-4">
        <article
          v-for="addr in addresses"
          :key="addr.id"
          class="bg-white border border-[#e2e8ea] rounded-[16px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div class="flex flex-col gap-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-[15px] font-bold text-[#2e3539]">{{ addr.label }}</span>
              <span v-if="addr.is_default" class="px-2.5 py-0.5 rounded-full bg-[#edf5f6] text-[#007b93] text-[11px] font-semibold">
                Default
              </span>
            </div>
            <p class="text-[13px] font-semibold text-[#2e3539]">
              {{ addr.recipient_name }} · {{ addr.recipient_phone }}
            </p>
            <p class="text-[13px] text-[#68767b]">
              {{ addr.address_detail }}, {{ addr.district }}, {{ addr.city }}, {{ addr.province }} {{ addr.postal_code }}
            </p>
            <p class="text-[11px] text-[#68767b]">
              GPS: {{ addr.latitude ?? '—' }}, {{ addr.longitude ?? '—' }}
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2 shrink-0">
            <BaseButton
              v-if="!addr.is_default"
              variant="secondary"
              size="sm"
              @click="handleSetDefault(addr)"
            >
              <Check class="w-3.5 h-3.5" />
              Set Default
            </BaseButton>
            <BaseButton variant="outline" size="sm" @click="openEdit(addr)">
              <Pencil class="w-3.5 h-3.5" />
              Edit
            </BaseButton>
            <BaseButton variant="outline" size="sm" @click="deleteTarget = addr">
              <Trash2 class="w-3.5 h-3.5 text-[#dc2626]" />
            </BaseButton>
          </div>
        </article>
      </div>

      <EmptyState
        v-else-if="!formOpen"
        :icon="MapPin"
        title="No addresses saved yet"
        description="Add your neighborhood delivery address to check store coverage and checkout."
      >
        <template #action>
          <BaseButton variant="primary" size="sm" @click="openCreate">Add Address</BaseButton>
        </template>
      </EmptyState>

      <ConfirmDialog
        :open="Boolean(deleteTarget)"
        title="Delete Address?"
        :description="`Delete ${deleteTarget?.label || 'this address'}?`"
        confirm-label="Delete"
        confirm-variant="danger"
        :loading="deleting"
        @close="deleteTarget = null"
        @confirm="confirmDelete"
      />
    </div>
  </ConsumerLayout>
</template>
