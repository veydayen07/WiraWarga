<script setup>
import { onMounted, ref } from 'vue'
import { toast } from 'vue-sonner'
import { Camera, Truck } from 'lucide-vue-next'
import AdminLayout from '../../layouts/AdminLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import StatusBadge from '../../components/common/StatusBadge.vue'
import EmptyState from '../../components/common/EmptyState.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import { adminService } from '../../services/admin.service'
import { orderService } from '../../services/order.service'
import { formatDate, formatIDR } from '../../utils/currency'
import { normalizeSupabaseError } from '../../utils/errors'

const loading = ref(true)
const deliveries = ref([])
const previewProof = ref(null) // { orderNumber, url, delivery }
const loadingProof = ref(false)

async function openProof(del) {
  if (!del.proof_photo_path) return
  loadingProof.value = true
  try {
    const url = await orderService.getDeliveryProofSignedUrl(del.proof_photo_path)
    previewProof.value = {
      orderNumber: del.orders?.order_number || 'Order',
      url,
      delivery: del,
    }
  } catch (err) {
    toast.error(normalizeSupabaseError(err, 'Unable to load private delivery proof.'))
  } finally {
    loadingProof.value = false
  }
}

onMounted(async () => {
  loading.value = true
  try {
    deliveries.value = await adminService.listDeliveries()
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <AdminLayout>
    <div class="flex flex-col gap-6">
      <div>
        <h1 class="text-[28px] lg:text-[32px] font-bold text-charcoal">Delivery Monitoring</h1>
        <p class="text-[14px] text-text-secondary">
          Inspect Seller-managed deliveries, GPS verification offsets, and private proof photos.
        </p>
      </div>

      <LoadingSkeleton v-if="loading" variant="list" :rows="4" />

      <div v-else-if="deliveries.length" class="flex flex-col gap-3">
        <article
          v-for="d in deliveries"
          :key="d.id"
          class="bg-white border border-border-subtle rounded-[14px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <p class="text-[15px] font-bold text-charcoal">{{ d.orders?.order_number }}</p>
              <StatusBadge :status="d.delivery_status" />
              <StatusBadge :status="d.orders?.payments?.[0]?.payment_status || d.orders?.payments?.payment_status || 'unpaid'" />
            </div>
            <p class="text-[13px] text-charcoal mt-1">
              Store: <strong>{{ d.orders?.seller_stores?.store_name }}</strong> → {{ d.orders?.recipient_name }}
            </p>
            <p class="text-[12px] text-text-secondary">
              Distance: {{ d.orders?.delivery_distance_km ?? '—' }} km · Fee: {{ formatIDR(d.orders?.delivery_fee) }}
              <span v-if="d.proof_distance_m !== null && d.proof_distance_m !== undefined">
                · Proof GPS Offset: {{ d.proof_distance_m }} m
              </span>
            </p>
            <p v-if="d.courier_name" class="text-[11px] text-text-secondary">
              Courier: {{ d.courier_name }} ({{ d.courier_phone || '—' }})
            </p>
          </div>

          <div class="shrink-0">
            <BaseButton
              v-if="d.proof_photo_path"
              variant="secondary"
              size="sm"
              :disabled="loadingProof"
              @click="openProof(d)"
            >
              <Camera class="w-4 h-4" />
              View Proof
            </BaseButton>
            <span v-else class="text-[12px] text-text-muted">No proof uploaded yet</span>
          </div>
        </article>
      </div>

      <EmptyState
        v-else
        :icon="Truck"
        title="No deliveries recorded"
        description="Delivery records appear here once orders are placed."
      />

      <Teleport to="body">
        <div
          v-if="previewProof"
          class="fixed inset-0 z-50 bg-charcoal/40 flex items-center justify-center p-4"
          @click.self="previewProof = null"
        >
          <div class="w-full max-w-120 bg-white border border-border-subtle rounded-2xl p-6 flex flex-col gap-4">
            <div class="flex items-center justify-between">
              <h3 class="text-[18px] font-bold text-charcoal">Proof: {{ previewProof.orderNumber }}</h3>
              <BaseButton variant="outline" size="sm" @click="previewProof = null">Close</BaseButton>
            </div>
            <img
              :src="previewProof.url"
              alt="Delivery proof"
              class="w-full max-h-80 object-contain rounded-xl border border-border-subtle bg-bg-app"
            />
            <div class="text-[12px] text-text-secondary flex flex-col gap-1">
              <p>GPS Coordinates: {{ previewProof.delivery.proof_latitude }}, {{ previewProof.delivery.proof_longitude }}</p>
              <p>Offset from Destination: {{ previewProof.delivery.proof_distance_m }} m</p>
              <p>Confirmed At: {{ formatDate(previewProof.delivery.seller_confirmed_at, true) }}</p>
            </div>
          </div>
        </div>
      </Teleport>
    </div>
  </AdminLayout>
</template>
