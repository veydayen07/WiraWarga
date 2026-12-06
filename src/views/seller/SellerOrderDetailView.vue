<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { toast } from 'vue-sonner'
import {
  Camera,
  CheckCircle2,
  Clock,
  LocateFixed,
  MapPin,
  MessageCircle,
  Truck,
} from 'lucide-vue-next'
import SellerLayout from '../../layouts/SellerLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import StatusBadge from '../../components/common/StatusBadge.vue'
import ConfirmDialog from '../../components/common/ConfirmDialog.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import EmptyState from '../../components/common/EmptyState.vue'
import { sellerService } from '../../services/seller.service'
import { orderService } from '../../services/order.service'
import { catalogService } from '../../services/catalog.service'
import { useAuthStore } from '../../stores/auth'
import { useCountdown } from '../../composables/useCountdown'
import { useGeolocation } from '../../composables/useGeolocation'
import { formatDate, formatIDR } from '../../utils/currency'
import { buildWhatsAppUrl } from '../../utils/phone'
import { normalizeSupabaseError } from '../../utils/errors'

const route = useRoute()
const auth = useAuthStore()
const geo = useGeolocation()

const loading = ref(true)
const order = ref(null)
const platformSettings = ref(null)
const proofSignedUrl = ref('')

// Dialog states
const confirmDialog = ref(false)
const rejectDialog = ref(false)
const processDialog = ref(false)
const readyDialog = ref(false)
const codDialog = ref(false)
const actionBusy = ref(false)

// Delivery start fields
const courierName = ref('')
const courierPhone = ref('')
const deliveryNotes = ref('')

// Delivery proof completion fields
const proofFile = ref(null)
const proofPreviewUrl = ref('')
const proofLatitude = ref(null)
const proofLongitude = ref(null)
const proofError = ref('')
const completingDelivery = ref(false)

const pendingExpiresAt = computed(() =>
  order.value?.order_status === 'pending' ? order.value.pending_expires_at : null,
)
const { formatted: countdownText, isExpired, isUrgent } = useCountdown(pendingExpiresAt)

const whatsappCustomerUrl = computed(() => {
  if (!order.value?.recipient_phone) return '#'
  return buildWhatsAppUrl(
    order.value.recipient_phone,
    `Halo ${order.value.recipient_name}, ini dari ${auth.store?.store_name} terkait pesanan ${order.value.order_number}.`,
  )
})

async function loadOrder() {
  if (!auth.store?.id) return
  loading.value = true
  try {
    const [detail, settings] = await Promise.all([
      sellerService.getSellerOrderDetail(auth.store.id, String(route.params.id)),
      catalogService.getPlatformSettings(),
    ])
    order.value = detail
    platformSettings.value = settings
    proofSignedUrl.value = ''

    if (detail?.delivery?.proof_photo_path) {
      proofSignedUrl.value = await orderService
        .getDeliveryProofSignedUrl(detail.delivery.proof_photo_path)
        .catch(() => '')
    }
  } catch (err) {
    toast.error(normalizeSupabaseError(err, 'Failed to load order details.'))
  } finally {
    loading.value = false
  }
}

watch(isExpired, (expired) => {
  if (expired && order.value?.order_status === 'pending') {
    loadOrder()
  }
})

async function handleConfirmOrder() {
  actionBusy.value = true
  try {
    await sellerService.confirmOrder(order.value.id)
    confirmDialog.value = false
    toast.success('Order confirmed!')
    await loadOrder()
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  } finally {
    actionBusy.value = false
  }
}

async function handleRejectOrder(reason) {
  actionBusy.value = true
  try {
    await sellerService.rejectOrder(order.value.id, reason)
    rejectDialog.value = false
    toast.success('Order rejected and stock reservation released.')
    await loadOrder()
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  } finally {
    actionBusy.value = false
  }
}

async function handleStartProcessing() {
  actionBusy.value = true
  try {
    await sellerService.startProcessing(order.value.id)
    processDialog.value = false
    toast.success('Processing started and physical stock deducted.')
    await loadOrder()
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  } finally {
    actionBusy.value = false
  }
}

async function handleMarkReady() {
  actionBusy.value = true
  try {
    await sellerService.updateDeliveryStatus(order.value.id, 'ready')
    readyDialog.value = false
    toast.success('Order marked Ready for delivery.')
    await loadOrder()
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  } finally {
    actionBusy.value = false
  }
}

async function handleStartDelivery() {
  actionBusy.value = true
  try {
    await sellerService.updateDeliveryStatus(order.value.id, 'on_delivery', {
      courierName: courierName.value.trim(),
      courierPhone: courierPhone.value.trim(),
      deliveryNotes: deliveryNotes.value.trim(),
    })
    toast.success('Order is now On Delivery.')
    await loadOrder()
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  } finally {
    actionBusy.value = false
  }
}

async function handleMarkCodPaid() {
  actionBusy.value = true
  try {
    await sellerService.markCodPaid(order.value.id)
    codDialog.value = false
    toast.success('COD cash payment recorded as Paid.')
    await loadOrder()
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  } finally {
    actionBusy.value = false
  }
}

function handleProofFileChange(e) {
  const file = e.target.files?.[0] || null
  proofFile.value = file
  if (proofPreviewUrl.value) {
    URL.revokeObjectURL(proofPreviewUrl.value)
  }
  proofPreviewUrl.value = file ? URL.createObjectURL(file) : ''
}

async function handleCaptureDeliveryGps() {
  proofError.value = ''
  try {
    const coords = await geo.captureLocation()
    proofLatitude.value = coords.latitude
    proofLongitude.value = coords.longitude
    toast.success('Delivery GPS coordinates captured!')
  } catch (err) {
    proofError.value = err.message
    toast.error(err.message)
  }
}

async function handleSubmitDeliveryProof() {
  proofError.value = ''
  if (order.value?.payment?.payment_status !== 'paid') {
    proofError.value = 'Please record COD payment as Paid after receiving cash before completing delivery.'
    return
  }
  if (!proofFile.value) {
    proofError.value = 'Please attach a delivery proof photo.'
    return
  }
  if (proofLatitude.value === null || proofLongitude.value === null) {
    proofError.value = 'Please capture your current GPS coordinates at the delivery destination.'
    return
  }

  completingDelivery.value = true
  try {
    const photoPath = await sellerService.uploadDeliveryProof(order.value.id, proofFile.value)
    await sellerService.confirmDelivery({
      orderId: order.value.id,
      proofPhotoPath: photoPath,
      sellerLatitude: proofLatitude.value,
      sellerLongitude: proofLongitude.value,
      deliveryNotes: deliveryNotes.value.trim(),
    })
    toast.success('Delivery verified and order marked Completed!')
    await loadOrder()
  } catch (err) {
    proofError.value = normalizeSupabaseError(err, 'Delivery verification failed.')
    toast.error(proofError.value)
  } finally {
    completingDelivery.value = false
  }
}

onMounted(loadOrder)
</script>

<template>
  <SellerLayout>
    <div class="flex flex-col gap-6">
      <LoadingSkeleton v-if="loading" variant="list" :rows="4" />

      <EmptyState
        v-else-if="!order"
        title="Order not found"
        description="This order does not belong to your store."
      >
        <template #action>
          <RouterLink to="/seller/orders">
            <BaseButton variant="primary" size="sm">Back to Orders</BaseButton>
          </RouterLink>
        </template>
      </EmptyState>

      <template v-else>
        <!-- Header -->
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div>
            <RouterLink to="/seller/orders" class="text-[12px] font-semibold text-[#007b93] hover:underline">
              ← Back to Store Orders
            </RouterLink>
            <h1 class="text-[26px] sm:text-[30px] font-bold text-[#2e3539] mt-1">
              {{ order.order_number }}
            </h1>
            <p class="text-[13px] text-[#68767b]">
              Placed {{ formatDate(order.placed_at, true) }} · Customer: {{ order.recipient_name }}
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <StatusBadge :status="order.payment?.payment_status || 'unpaid'" />
            <StatusBadge :status="order.order_status" />
            <a :href="whatsappCustomerUrl" target="_blank" rel="noopener noreferrer">
              <BaseButton variant="outline" size="sm">
                <MessageCircle class="w-4 h-4" />
                WhatsApp Customer
              </BaseButton>
            </a>
          </div>
        </div>

        <!-- Pending Deadline Banner -->
        <div
          v-if="order.order_status === 'pending' && order.pending_expires_at"
          :class="[
            'rounded-[14px] p-4 border flex flex-wrap items-center justify-between gap-3',
            isUrgent ? 'bg-[#fef2f2] border-[#fecaca] text-[#dc2626]' : 'bg-[#fff4df] border-[#df8200]/30 text-[#a85d00]',
          ]"
        >
          <div class="flex items-center gap-2.5">
            <Clock class="w-5 h-5" />
            <div>
              <p class="text-[14px] font-bold">
                {{ isExpired ? 'Confirmation deadline expired' : 'Confirm this order before deadline' }}
              </p>
              <p class="text-[12px]">Confirming keeps stock reserved; rejecting releases reservation.</p>
            </div>
          </div>
          <p class="text-[20px] font-bold tabular-nums">{{ isExpired ? '00:00' : countdownText }}</p>
        </div>

        <!-- Workflow Action Panel -->
        <section class="bg-white border border-[#e2e8ea] rounded-[16px] p-6 flex flex-col gap-4">
          <h2 class="text-[18px] font-bold text-[#2e3539]">Order Actions</h2>

          <!-- Pending -->
          <div v-if="order.order_status === 'pending'" class="flex flex-wrap gap-3">
            <BaseButton variant="primary" :disabled="isExpired" @click="confirmDialog = true">
              Confirm Order
            </BaseButton>
            <BaseButton variant="danger" @click="rejectDialog = true">Reject Order</BaseButton>
          </div>

          <!-- Confirmed -->
          <div v-else-if="order.order_status === 'confirmed'" class="flex flex-wrap gap-3">
            <BaseButton variant="primary" @click="processDialog = true">
              Start Processing (Deduct Physical Stock)
            </BaseButton>
            <BaseButton variant="danger" @click="rejectDialog = true">Reject Order</BaseButton>
          </div>

          <!-- Processing -->
          <div v-else-if="order.order_status === 'processing'" class="flex flex-wrap gap-3">
            <BaseButton variant="primary" @click="readyDialog = true">Mark Order as Ready</BaseButton>
          </div>

          <!-- Ready -> Start Delivery -->
          <div v-else-if="order.order_status === 'ready'" class="flex flex-col gap-4">
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                v-model="courierName"
                type="text"
                placeholder="Courier name (optional)"
                class="border border-[#e2e8ea] rounded-[9px] p-3 text-[13px]"
              />
              <input
                v-model="courierPhone"
                type="tel"
                placeholder="Courier phone (optional)"
                class="border border-[#e2e8ea] rounded-[9px] p-3 text-[13px]"
              />
              <input
                v-model="deliveryNotes"
                type="text"
                placeholder="Delivery notes (optional)"
                class="border border-[#e2e8ea] rounded-[9px] p-3 text-[13px]"
              />
            </div>
            <div>
              <BaseButton variant="primary" :disabled="actionBusy" @click="handleStartDelivery">
                <Truck class="w-4 h-4" />
                {{ actionBusy ? 'Starting...' : 'Start Delivery' }}
              </BaseButton>
            </div>
          </div>

          <!-- On Delivery: Record COD Paid + Submit Photo & GPS Proof -->
          <div v-else-if="order.order_status === 'on_delivery'" class="flex flex-col gap-5">
            <div class="bg-[#f8fafa] border border-[#e2e8ea] rounded-[12px] p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p class="text-[14px] font-bold text-[#2e3539]">
                  Step 1: Record COD Cash Payment ({{ formatIDR(order.total_amount) }})
                </p>
                <p class="text-[12px] text-[#68767b]">
                  Mark COD Paid only after collecting cash from the customer.
                </p>
              </div>
              <BaseButton
                v-if="order.payment?.payment_status !== 'paid'"
                variant="primary"
                size="sm"
                @click="codDialog = true"
              >
                Record COD Paid
              </BaseButton>
              <span v-else class="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#16845b]">
                <CheckCircle2 class="w-4 h-4" /> COD Recorded as Paid
              </span>
            </div>

            <div class="border border-[#e2e8ea] rounded-[12px] p-4 flex flex-col gap-4">
              <div>
                <p class="text-[14px] font-bold text-[#2e3539]">
                  Step 2: Delivery Photo & GPS Verification
                </p>
                <p class="text-[12px] text-[#68767b]">
                  Tolerance configured by Admin: {{ platformSettings?.delivery_proof_tolerance_m ?? 100 }} meters from customer coordinates ({{ order.latitude }}, {{ order.longitude }}).
                </p>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div class="flex flex-col gap-2">
                  <label class="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#edf5f6] text-[#007b93] text-[13px] font-semibold cursor-pointer w-fit">
                    <Camera class="w-4 h-4" />
                    Choose / Capture Delivery Photo
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      capture="environment"
                      class="hidden"
                      @change="handleProofFileChange"
                    />
                  </label>
                  <img
                    v-if="proofPreviewUrl"
                    :src="proofPreviewUrl"
                    alt="Delivery proof preview"
                    class="w-full max-h-[200px] object-cover rounded-[10px] border border-[#e2e8ea]"
                  />
                </div>

                <div class="flex flex-col gap-2">
                  <BaseButton
                    variant="secondary"
                    size="sm"
                    :disabled="geo.loading.value"
                    @click="handleCaptureDeliveryGps"
                  >
                    <LocateFixed class="w-4 h-4" />
                    {{ geo.loading.value ? 'Capturing GPS...' : 'Capture Delivery GPS' }}
                  </BaseButton>
                  <div class="grid grid-cols-2 gap-2">
                    <input
                      v-model="proofLatitude"
                      type="number"
                      step="0.0000001"
                      placeholder="Latitude"
                      class="border border-[#e2e8ea] rounded-[9px] p-2.5 text-[12px]"
                    />
                    <input
                      v-model="proofLongitude"
                      type="number"
                      step="0.0000001"
                      placeholder="Longitude"
                      class="border border-[#e2e8ea] rounded-[9px] p-2.5 text-[12px]"
                    />
                  </div>
                </div>
              </div>

              <p
                v-if="proofError"
                role="alert"
                class="text-[13px] text-[#dc2626] bg-[#fef2f2] border border-[#fecaca] rounded-[10px] p-3"
              >
                {{ proofError }}
              </p>

              <div>
                <BaseButton
                  variant="primary"
                  :disabled="completingDelivery"
                  @click="handleSubmitDeliveryProof"
                >
                  {{ completingDelivery ? 'Verifying & Completing...' : 'Confirm Delivery & Complete Order' }}
                </BaseButton>
              </div>
            </div>
          </div>

          <!-- Completed -->
          <div v-else-if="order.order_status === 'completed'" class="flex flex-col gap-3">
            <p class="text-[14px] font-semibold text-[#16845b]">
              This order is Completed with verified delivery proof and Paid COD.
            </p>
            <img
              v-if="proofSignedUrl"
              :src="proofSignedUrl"
              alt="Submitted delivery proof"
              class="max-w-[360px] rounded-[12px] border border-[#e2e8ea]"
            />
          </div>

          <p v-else class="text-[13px] text-[#68767b]">
            No further actions available for status: <strong class="capitalize">{{ order.order_status }}</strong>.
          </p>
        </section>

        <!-- Items + Address + Timeline -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section class="lg:col-span-7 bg-white border border-[#e2e8ea] rounded-[16px] p-6 flex flex-col gap-4">
            <h2 class="text-[18px] font-bold text-[#2e3539]">Order Items</h2>
            <div class="divide-y divide-[#e2e8ea]">
              <div v-for="item in order.order_items" :key="item.id" class="py-3 flex justify-between text-[14px]">
                <div>
                  <p class="font-semibold text-[#2e3539]">{{ item.product_name }}</p>
                  <p class="text-[12px] text-[#68767b]">{{ item.quantity }} × {{ formatIDR(item.product_price) }}</p>
                </div>
                <p class="font-bold text-[#2e3539]">{{ formatIDR(item.subtotal) }}</p>
              </div>
            </div>
            <div class="border-t border-[#e2e8ea] pt-3 flex flex-col gap-1.5 text-[13px]">
              <div class="flex justify-between">
                <span class="text-[#68767b]">Subtotal</span>
                <span>{{ formatIDR(order.subtotal) }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-[#68767b]">Delivery Fee ({{ order.delivery_distance_km }} km)</span>
                <span>{{ formatIDR(order.delivery_fee) }}</span>
              </div>
              <div class="flex justify-between text-[17px] font-bold text-[#007b93] pt-1">
                <span>Total COD</span>
                <span>{{ formatIDR(order.total_amount) }}</span>
              </div>
            </div>
          </section>

          <section class="lg:col-span-5 bg-white border border-[#e2e8ea] rounded-[16px] p-6 flex flex-col gap-3">
            <div class="flex items-center gap-2">
              <MapPin class="w-5 h-5 text-[#007b93]" />
              <h2 class="text-[18px] font-bold text-[#2e3539]">Customer Destination</h2>
            </div>
            <p class="text-[14px] font-semibold text-[#2e3539]">
              {{ order.recipient_name }} · {{ order.recipient_phone }}
            </p>
            <p class="text-[13px] text-[#68767b]">
              {{ order.address_detail }}, {{ order.district }}, {{ order.city }}, {{ order.province }}
            </p>
            <p class="text-[11px] text-[#68767b]">
              Target GPS: {{ order.latitude }}, {{ order.longitude }}
            </p>
            <p v-if="order.notes" class="text-[12px] bg-[#f8fafa] p-3 rounded-[10px] text-[#68767b]">
              Customer note: {{ order.notes }}
            </p>
          </section>
        </div>
      </template>

      <ConfirmDialog
        :open="confirmDialog"
        title="Confirm Order?"
        description="Accept this order? Stock remains reserved until you start Processing."
        confirm-label="Confirm Order"
        :loading="actionBusy"
        @close="confirmDialog = false"
        @confirm="handleConfirmOrder"
      />

      <ConfirmDialog
        :open="rejectDialog"
        title="Reject Order?"
        description="Rejecting releases all reserved stock and notifies the customer."
        confirm-label="Reject Order"
        confirm-variant="danger"
        require-reason
        reason-label="Rejection reason *"
        reason-placeholder="e.g., Item sold out in physical store..."
        :loading="actionBusy"
        @close="rejectDialog = false"
        @confirm="handleRejectOrder"
      />

      <ConfirmDialog
        :open="processDialog"
        title="Start Processing?"
        description="Starting Processing immediately deducts physical stock and releases the reservation."
        confirm-label="Start Processing"
        :loading="actionBusy"
        @close="processDialog = false"
        @confirm="handleStartProcessing"
      />

      <ConfirmDialog
        :open="readyDialog"
        title="Mark as Ready?"
        description="Confirm that the order is packed and ready for delivery."
        confirm-label="Mark Ready"
        :loading="actionBusy"
        @close="readyDialog = false"
        @confirm="handleMarkReady"
      />

      <ConfirmDialog
        :open="codDialog"
        title="Record COD Payment?"
        :description="`Confirm that you have collected ${formatIDR(order?.total_amount)} in cash from the customer.`"
        confirm-label="Mark COD Paid"
        :loading="actionBusy"
        @close="codDialog = false"
        @confirm="handleMarkCodPaid"
      />
    </div>
  </SellerLayout>
</template>
