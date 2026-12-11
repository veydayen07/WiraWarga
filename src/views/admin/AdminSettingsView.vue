<script setup>
import { onMounted, reactive, ref } from 'vue'
import { toast } from 'vue-sonner'
import AdminLayout from '../../layouts/AdminLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import ConfirmDialog from '../../components/common/ConfirmDialog.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import { catalogService } from '../../services/catalog.service'
import { adminService } from '../../services/admin.service'
import { formatDate, formatIDR } from '../../utils/currency'
import { normalizeSupabaseError } from '../../utils/errors'

const loading = ref(true)
const confirmOpen = ref(false)
const saving = ref(false)
const meta = ref(null)

const form = reactive({
  delivery_fee_per_km: '',
  pending_order_timeout_minutes: 40,
  delivery_proof_tolerance_m: 100,
})

async function loadSettings() {
  loading.value = true
  try {
    const s = await catalogService.getPlatformSettings()
    meta.value = s
    form.delivery_fee_per_km = s.delivery_fee_per_km ?? ''
    form.pending_order_timeout_minutes = s.pending_order_timeout_minutes ?? 40
    form.delivery_proof_tolerance_m = s.delivery_proof_tolerance_m ?? 100
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  } finally {
    loading.value = false
  }
}

function requestSave() {
  const timeout = Number(form.pending_order_timeout_minutes)
  const tolerance = Number(form.delivery_proof_tolerance_m)
  const rate = form.delivery_fee_per_km === '' ? null : Number(form.delivery_fee_per_km)

  if (timeout < 1 || timeout > 40) {
    toast.error('Pending order confirmation timeout must be between 1 and 40 minutes.')
    return
  }
  if (tolerance < 0 || tolerance > 5000) {
    toast.error('GPS tolerance must be between 0 and 5000 meters.')
    return
  }
  if (rate !== null && rate < 0) {
    toast.error('Delivery fee per km cannot be negative.')
    return
  }
  confirmOpen.value = true
}

async function confirmSave() {
  saving.value = true
  try {
    const updated = await adminService.updatePlatformSettings({
      pendingOrderTimeoutMinutes: form.pending_order_timeout_minutes,
      deliveryFeePerKm: form.delivery_fee_per_km,
      deliveryProofToleranceM: form.delivery_proof_tolerance_m,
    })
    meta.value = updated
    confirmOpen.value = false
    toast.success('Platform settings saved.')
  } catch (err) {
    toast.error(normalizeSupabaseError(err, 'Failed to update platform settings.'))
  } finally {
    saving.value = false
  }
}

onMounted(loadSettings)
</script>

<template>
  <AdminLayout>
    <div class="max-w-205 flex flex-col gap-6">
      <div>
        <h1 class="text-[28px] lg:text-[32px] font-bold text-charcoal">Platform Settings</h1>
        <p class="text-[14px] text-text-secondary">
          Configure platform-wide delivery tariff, Pending confirmation deadline (max 40 min), and GPS proof tolerance.
        </p>
      </div>

      <LoadingSkeleton v-if="loading" variant="list" :rows="3" />

      <form
        v-else
        class="bg-white border border-border-subtle rounded-2xl p-6 sm:p-8 flex flex-col gap-5"
        @submit.prevent="requestSave"
      >
        <div class="flex flex-col gap-1.5">
          <label class="text-[13px] font-semibold text-charcoal">
            Delivery Fee per Kilometer (IDR / km)
          </label>
          <input
            v-model="form.delivery_fee_per_km"
            type="number"
            min="0"
            step="100"
            placeholder="e.g. 2000 (required for Consumer checkout)"
            class="border border-border-subtle rounded-[9px] p-3 text-[14px]"
          />
          <p class="text-[12px] text-text-secondary">
            Current stored tariff:
            <strong>
              {{
                meta?.delivery_fee_per_km !== null && meta?.delivery_fee_per_km !== undefined
                  ? `${formatIDR(meta.delivery_fee_per_km)} / km`
                  : 'Not configured (Consumer checkout blocked)'
              }}
            </strong>
          </p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div class="flex flex-col gap-1.5">
            <label class="text-[13px] font-semibold text-charcoal">
              Pending Order Timeout (1–40 minutes)
            </label>
            <input
              v-model="form.pending_order_timeout_minutes"
              type="number"
              min="1"
              max="40"
              required
              class="border border-border-subtle rounded-[9px] p-3 text-[14px]"
            />
            <p class="text-[11px] text-text-secondary">Maximum allowed by MVP rules is 40 minutes.</p>
          </div>

          <div class="flex flex-col gap-1.5">
            <label class="text-[13px] font-semibold text-charcoal">
              Delivery Proof GPS Tolerance (meters)
            </label>
            <input
              v-model="form.delivery_proof_tolerance_m"
              type="number"
              min="0"
              max="5000"
              required
              class="border border-border-subtle rounded-[9px] p-3 text-[14px]"
            />
            <p class="text-[11px] text-text-secondary">Allowed GPS radius from customer address (0–5000 m).</p>
          </div>
        </div>

        <div class="bg-bg-app border border-border-subtle rounded-xl p-4 text-[12px] text-text-secondary">
          Last updated: {{ formatDate(meta?.updated_at, true) }} · Historical orders preserve their checkout snapshots.
        </div>

        <div class="flex justify-end">
          <BaseButton type="submit" variant="primary">Save Platform Settings</BaseButton>
        </div>
      </form>

      <ConfirmDialog
        :open="confirmOpen"
        title="Save Platform Settings?"
        description="Updated delivery tariff, timeout, and GPS tolerance will apply to new orders immediately."
        confirm-label="Save Settings"
        :loading="saving"
        @close="confirmOpen = false"
        @confirm="confirmSave"
      />
    </div>
  </AdminLayout>
</template>
