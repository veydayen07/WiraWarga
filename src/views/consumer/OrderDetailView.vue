<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { toast } from 'vue-sonner'
import { Camera, Clock, MapPin, MessageCircle, ShieldCheck } from 'lucide-vue-next'
import ConsumerLayout from '../../layouts/ConsumerLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import StatusBadge from '../../components/common/StatusBadge.vue'
import StarRating from '../../components/common/StarRating.vue'
import ConfirmDialog from '../../components/common/ConfirmDialog.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import EmptyState from '../../components/common/EmptyState.vue'
import { orderService } from '../../services/order.service'
import { useCountdown } from '../../composables/useCountdown'
import { formatDate, formatIDR } from '../../utils/currency'
import { buildWhatsAppUrl } from '../../utils/phone'
import { normalizeSupabaseError } from '../../utils/errors'

const route = useRoute()
const loading = ref(true)
const order = ref(null)
const proofSignedUrl = ref('')
const cancelOpen = ref(false)
const cancelling = ref(false)

const ratingDrafts = reactive({})
const savingRatingId = ref('')

const pendingExpiresAt = computed(() =>
  order.value?.order_status === 'pending' ? order.value.pending_expires_at : null,
)
const { formatted: countdownText, isExpired, isUrgent } = useCountdown(pendingExpiresAt)

const canCancel = computed(() =>
  ['pending', 'confirmed'].includes(order.value?.order_status || ''),
)

const whatsappUrl = computed(() => {
  if (!order.value?.seller_stores?.whatsapp_number) return '#'
  return buildWhatsAppUrl(
    order.value.seller_stores.whatsapp_number,
    `Halo ${order.value.seller_stores.store_name}, saya ingin menanyakan pesanan ${order.value.order_number} di WiraWarga.`,
  )
})

async function loadOrder() {
  loading.value = true
  try {
    const detail = await orderService.getOrderDetail(String(route.params.id))
    order.value = detail
    proofSignedUrl.value = ''

    if (detail?.order_items) {
      for (const item of detail.order_items) {
        ratingDrafts[item.id] = item.review?.rating || 0
      }
    }

    if (detail?.delivery?.proof_photo_path) {
      proofSignedUrl.value = await orderService
        .getDeliveryProofSignedUrl(detail.delivery.proof_photo_path)
        .catch(() => '')
    }
  } catch (err) {
    toast.error(normalizeSupabaseError(err, 'Unable to load order details.'))
  } finally {
    loading.value = false
  }
}

watch(isExpired, (expired) => {
  if (expired && order.value?.order_status === 'pending') {
    loadOrder()
  }
})

async function handleCancelOrder(reason) {
  if (!order.value) return
  cancelling.value = true
  try {
    await orderService.cancelOrder(order.value.id, reason || 'Cancelled by Consumer')
    cancelOpen.value = false
    toast.success('Order cancelled and stock reservation released.')
    await loadOrder()
  } catch (err) {
    toast.error(normalizeSupabaseError(err, 'Unable to cancel order.'))
  } finally {
    cancelling.value = false
  }
}

async function handleSaveRating(item) {
  const stars = Number(ratingDrafts[item.id] || 0)
  if (stars < 1 || stars > 5) {
    toast.error('Please select a rating from 1 to 5 stars.')
    return
  }
  savingRatingId.value = item.id
  try {
    const isEdit = Boolean(item.review)
    await orderService.submitProductRating(item.id, stars)
    toast.success(isEdit ? 'Rating updated.' : 'Rating submitted! Thank you.')
    await loadOrder()
  } catch (err) {
    toast.error(normalizeSupabaseError(err, 'Unable to save rating.'))
  } finally {
    savingRatingId.value = ''
  }
}

onMounted(loadOrder)
</script>

<template>
  <ConsumerLayout>
    <div class="max-w-290 mx-auto px-4 sm:px-6 lg:px-14 py-6 lg:py-10 flex flex-col gap-6">
      <LoadingSkeleton v-if="loading" variant="list" :rows="4" />

      <EmptyState
        v-else-if="!order"
        title="Order not found"
        description="This order does not exist or you do not have access to view it."
      >
        <template #action>
          <RouterLink to="/orders">
            <BaseButton variant="primary" size="sm">Back to My Orders</BaseButton>
          </RouterLink>
        </template>
      </EmptyState>

      <template v-else>
        <!-- Header -->
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div>
            <RouterLink to="/orders" class="text-[12px] font-semibold text-teal hover:underline">
              ← Back to My Orders
            </RouterLink>
            <h1 class="text-[26px] sm:text-[30px] font-bold text-charcoal mt-1">
              Order {{ order.order_number }}
            </h1>
            <p class="text-[13px] text-text-secondary">
              Placed {{ formatDate(order.placed_at, true) }} · Store:
              <RouterLink :to="`/stores/${order.seller_stores?.slug}`" class="font-semibold text-teal">
                {{ order.seller_stores?.store_name }}
              </RouterLink>
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2.5">
            <StatusBadge :status="order.payment?.payment_status || 'unpaid'" />
            <StatusBadge :status="order.order_status" />
            <a :href="whatsappUrl" target="_blank" rel="noopener noreferrer">
              <BaseButton variant="secondary" size="sm">
                <MessageCircle class="w-4 h-4" />
                WhatsApp Seller
              </BaseButton>
            </a>
            <BaseButton
              v-if="canCancel"
              variant="danger"
              size="sm"
              @click="cancelOpen = true"
            >
              Cancel Order
            </BaseButton>
          </div>
        </div>

        <!-- Pending Countdown Banner -->
        <div
          v-if="order.order_status === 'pending' && order.pending_expires_at"
          :class="[
            'rounded-[14px] p-4 border flex flex-wrap items-center justify-between gap-3',
            isUrgent ? 'bg-[#fef2f2] border-[#fecaca] text-danger' : 'bg-warm-gold border-golden-orange/30 text-warning',
          ]"
        >
          <div class="flex items-center gap-2.5">
            <Clock class="w-5 h-5 shrink-0" />
            <div>
              <p class="text-[14px] font-bold">
                {{ isExpired ? 'Confirmation deadline reached' : 'Awaiting Seller confirmation' }}
              </p>
              <p class="text-[12px]">
                Expired pending orders are automatically cancelled and reserved stock is released.
              </p>
            </div>
          </div>
          <p class="text-[20px] font-bold tabular-nums">
            {{ isExpired ? '00:00' : countdownText }}
          </p>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <!-- Items + Ratings + Delivery Proof -->
          <div class="lg:col-span-7 flex flex-col gap-6">
            <section class="bg-white border border-border-subtle rounded-2xl p-6 flex flex-col gap-4">
              <h2 class="text-[18px] font-bold text-charcoal">Ordered Items</h2>
              <div class="divide-y divide-border-subtle">
                <div
                  v-for="item in order.order_items"
                  :key="item.id"
                  class="py-4 flex flex-col gap-3"
                >
                  <div class="flex items-center justify-between gap-4">
                    <div>
                      <p class="text-[14px] font-semibold text-charcoal">{{ item.product_name }}</p>
                      <p class="text-[12px] text-text-secondary">
                        {{ item.quantity }} × {{ formatIDR(item.product_price) }}
                      </p>
                    </div>
                    <p class="text-[15px] font-bold text-charcoal">{{ formatIDR(item.subtotal) }}</p>
                  </div>

                  <!-- Star-only Rating (only when order is Completed) -->
                  <div
                    v-if="order.order_status === 'completed'"
                    class="bg-bg-app border border-border-subtle rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p class="text-[12px] font-semibold text-charcoal">
                        {{ item.review ? 'Your Star Rating (editable anytime)' : 'Rate this product (star-only)' }}
                      </p>
                      <p v-if="item.review" class="text-[11px] text-text-secondary">
                        Created {{ formatDate(item.review.created_at, true) }} · Updated {{ formatDate(item.review.updated_at, true) }}
                      </p>
                    </div>
                    <div class="flex items-center gap-3">
                      <StarRating v-model="ratingDrafts[item.id]" />
                      <BaseButton
                        variant="primary"
                        size="sm"
                        :disabled="savingRatingId === item.id || !ratingDrafts[item.id]"
                        @click="handleSaveRating(item)"
                      >
                        {{
                          savingRatingId === item.id
                            ? 'Saving...'
                            : item.review
                              ? 'Update Rating'
                              : 'Submit Rating'
                        }}
                      </BaseButton>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <!-- Delivery Proof Section -->
            <section
              v-if="order.delivery?.proof_photo_path || order.order_status === 'completed'"
              class="bg-white border border-border-subtle rounded-2xl p-6 flex flex-col gap-4"
            >
              <div class="flex items-center gap-2">
                <Camera class="w-5 h-5 text-success" />
                <h2 class="text-[18px] font-bold text-charcoal">Seller Delivery Proof</h2>
              </div>

              <div v-if="proofSignedUrl" class="rounded-xl overflow-hidden border border-border-subtle max-h-80 bg-bg-app">
                <img :src="proofSignedUrl" alt="Delivery proof" class="w-full h-full object-contain max-h-80" />
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px] bg-[#e8f6f0]/60 rounded-xl p-4">
                <div>
                  <p class="text-text-secondary">GPS Verification Distance</p>
                  <p class="font-semibold text-charcoal">
                    {{ order.delivery?.proof_distance_m !== null ? `${order.delivery.proof_distance_m} m from destination` : 'Verified' }}
                  </p>
                </div>
                <div>
                  <p class="text-text-secondary">Confirmed By Seller</p>
                  <p class="font-semibold text-charcoal">
                    {{ formatDate(order.delivery?.seller_confirmed_at, true) }}
                  </p>
                </div>
                <div>
                  <p class="text-text-secondary">COD Payment Status</p>
                  <p class="font-semibold text-success">
                    {{ (order.payment?.payment_status || '').toUpperCase() }}
                  </p>
                </div>
                <div>
                  <p class="text-text-secondary">Completion State</p>
                  <p class="font-semibold text-success">Completed</p>
                </div>
              </div>
            </section>

            <!-- Status Timeline -->
            <section class="bg-white border border-border-subtle rounded-2xl p-6 flex flex-col gap-4">
              <h2 class="text-[18px] font-bold text-charcoal">Order Timeline</h2>
              <div class="flex flex-col gap-3">
                <div
                  v-for="entry in order.order_status_histories"
                  :key="entry.id"
                  class="flex items-start gap-3 text-[13px]"
                >
                  <span class="w-2.5 h-2.5 rounded-full bg-teal mt-1.5 shrink-0" />
                  <div class="flex-1">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                      <span class="font-semibold text-charcoal capitalize">
                        {{ entry.new_status.replace('_', ' ') }}
                      </span>
                      <span class="text-[11px] text-text-secondary">
                        {{ formatDate(entry.created_at, true) }}
                      </span>
                    </div>
                    <p v-if="entry.note" class="text-[12px] text-text-secondary">{{ entry.note }}</p>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <!-- Right column: Address & Fee Snapshot -->
          <div class="lg:col-span-5 flex flex-col gap-6">
            <section class="bg-white border border-border-subtle rounded-2xl p-6 flex flex-col gap-3">
              <div class="flex items-center gap-2">
                <MapPin class="w-5 h-5 text-teal" />
                <h2 class="text-[18px] font-bold text-charcoal">Delivery Address Snapshot</h2>
              </div>
              <p class="text-[14px] font-semibold text-charcoal">
                {{ order.recipient_name }} · {{ order.recipient_phone }}
              </p>
              <p class="text-[13px] text-text-secondary leading-normal">
                {{ order.address_detail }}, {{ order.district }}, {{ order.city }}, {{ order.province }} {{ order.postal_code }}
              </p>
              <p v-if="order.notes" class="text-[12px] text-text-secondary bg-bg-app p-3 rounded-[10px]">
                Note: {{ order.notes }}
              </p>
            </section>

            <section class="bg-white border border-border-subtle rounded-2xl p-6 flex flex-col gap-3">
              <div class="flex items-center gap-2">
                <ShieldCheck class="w-5 h-5 text-teal" />
                <h2 class="text-[18px] font-bold text-charcoal">Fee Snapshot (COD)</h2>
              </div>
              <div class="flex flex-col gap-2 text-[13px]">
                <div class="flex justify-between">
                  <span class="text-text-secondary">Measured Distance</span>
                  <span class="font-semibold">{{ order.delivery_distance_km ?? '—' }} km</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-text-secondary">Free Radius Snapshot</span>
                  <span class="font-semibold">{{ order.free_delivery_radius_snapshot_km ?? 0 }} km</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-text-secondary">Max Radius Snapshot</span>
                  <span class="font-semibold">{{ order.max_delivery_radius_snapshot_km ?? '—' }} km</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-text-secondary">Admin Rate Snapshot</span>
                  <span class="font-semibold">{{ formatIDR(order.delivery_fee_rate_snapshot) }}/km</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-text-secondary">Billable Extra km</span>
                  <span class="font-semibold">{{ order.billable_extra_km }} km</span>
                </div>
                <div class="border-t border-border-subtle pt-2 flex justify-between">
                  <span class="text-text-secondary">Subtotal</span>
                  <span class="font-semibold">{{ formatIDR(order.subtotal) }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-text-secondary">Delivery Fee</span>
                  <span class="font-semibold">{{ formatIDR(order.delivery_fee) }}</span>
                </div>
                <div class="border-t border-border-subtle pt-2 flex justify-between text-[17px] font-bold text-teal">
                  <span>Total COD</span>
                  <span>{{ formatIDR(order.total_amount) }}</span>
                </div>
              </div>
            </section>
          </div>
        </div>
      </template>

      <ConfirmDialog
        :open="cancelOpen"
        title="Cancel Order?"
        description="You can cancel only before the Seller starts Processing. Reserved stock will be released immediately."
        confirm-label="Cancel Order"
        confirm-variant="danger"
        require-reason
        reason-label="Cancellation reason"
        reason-placeholder="Optional or brief reason..."
        :loading="cancelling"
        @close="cancelOpen = false"
        @confirm="handleCancelOrder"
      />
    </div>
  </ConsumerLayout>
</template>
