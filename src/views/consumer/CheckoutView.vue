<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { toast } from 'vue-sonner'
import { AlertTriangle, CheckCircle2, MapPin, ShieldCheck, Truck } from 'lucide-vue-next'
import ConsumerLayout from '../../layouts/ConsumerLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import EmptyState from '../../components/common/EmptyState.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import { addressService } from '../../services/address.service'
import { catalogService } from '../../services/catalog.service'
import { checkoutService } from '../../services/checkout.service'
import { useAuthStore } from '../../stores/auth'
import { useCartStore } from '../../stores/cart'
import { formatIDR } from '../../utils/currency'
import { calculateDeliveryPreview } from '../../utils/distance'
import { normalizeSupabaseError } from '../../utils/errors'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const cartStore = useCartStore()

const loading = ref(true)
const submitting = ref(false)
const addresses = ref([])
const selectedAddressId = ref('')
const platformSettings = ref(null)
const notes = ref('')
const checkoutError = ref('')

const activeCart = computed(() => {
  const id = typeof route.query.cartId === 'string' ? route.query.cartId : ''
  if (id) {
    return cartStore.carts.find((c) => c.id === id) || null
  }
  return cartStore.carts[0] || null
})

const selectedAddress = computed(
  () => addresses.value.find((a) => a.id === selectedAddressId.value) || null,
)

const deliveryPreview = computed(() => {
  if (!activeCart.value || !selectedAddress.value || !platformSettings.value) {
    return {
      status: 'incomplete',
      canCheckout: false,
      message: 'Please select a delivery address with coordinates.',
      distanceKm: null,
      billableKm: 0,
      deliveryFee: null,
    }
  }
  const store = activeCart.value.seller_stores
  return calculateDeliveryPreview({
    storeLat: store?.latitude,
    storeLon: store?.longitude,
    addressLat: selectedAddress.value.latitude,
    addressLon: selectedAddress.value.longitude,
    freeRadiusKm: store?.free_delivery_radius_km,
    maxRadiusKm: store?.max_delivery_radius_km,
    adminFeePerKm: platformSettings.value.delivery_fee_per_km,
  })
})

const totalCodAmount = computed(() => {
  if (!activeCart.value) return 0
  const fee = deliveryPreview.value.deliveryFee ?? 0
  return Math.round(activeCart.value.subtotal + fee)
})

async function loadCheckout() {
  loading.value = true
  checkoutError.value = ''
  try {
    await cartStore.fetchAll()
    const [addrList, settings] = await Promise.all([
      addressService.listAddresses(auth.userId),
      catalogService.getPlatformSettings(),
    ])
    addresses.value = addrList
    platformSettings.value = settings
    const def = addrList.find((a) => a.is_default) || addrList[0]
    selectedAddressId.value = def?.id || ''
  } catch (err) {
    toast.error(normalizeSupabaseError(err, 'Failed to load checkout details.'))
  } finally {
    loading.value = false
  }
}

async function handlePlaceOrder() {
  checkoutError.value = ''
  if (!activeCart.value || !selectedAddressId.value || !deliveryPreview.value.canCheckout) {
    return
  }
  submitting.value = true
  try {
    const orderId = await checkoutService.checkoutCart({
      cartId: activeCart.value.id,
      addressId: selectedAddressId.value,
      notes: notes.value.trim() || null,
    })
    await cartStore.fetchAll()
    toast.success('Order placed! Stock reserved for your order.')
    router.replace(`/orders/${orderId}/success`)
  } catch (err) {
    const msg = normalizeSupabaseError(err, 'Checkout failed. Please review your cart and address.')
    checkoutError.value = msg
    toast.error(msg)
    await cartStore.fetchAll().catch(() => {})
  } finally {
    submitting.value = false
  }
}

onMounted(loadCheckout)
</script>

<template>
  <ConsumerLayout>
    <div class="max-w-[1328px] mx-auto px-4 sm:px-6 lg:px-[56px] py-6 lg:py-10 flex flex-col gap-6">
      <div>
        <h1 class="text-[28px] lg:text-[32px] font-bold text-[#2e3539]">Checkout</h1>
        <p class="text-[14px] text-[#68767b]">
          Fulfillment is handled by the Seller with Cash on Delivery (COD) only.
        </p>
      </div>

      <LoadingSkeleton v-if="loading" variant="list" :rows="3" />

      <EmptyState
        v-else-if="!activeCart"
        title="No active cart selected"
        description="Add items from a store to your cart before checking out."
      >
        <template #action>
          <RouterLink to="/cart">
            <BaseButton variant="primary" size="sm">Back to Cart</BaseButton>
          </RouterLink>
        </template>
      </EmptyState>

      <div v-else class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <!-- Left column: Address, Items, Notes -->
        <div class="lg:col-span-7 flex flex-col gap-5">
          <!-- Delivery Address -->
          <section class="bg-white border border-[#e2e8ea] rounded-[16px] p-6 flex flex-col gap-4">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="flex items-center gap-2">
                <MapPin class="w-5 h-5 text-[#007b93]" />
                <h2 class="text-[18px] font-bold text-[#2e3539]">Delivery Address</h2>
              </div>
              <RouterLink to="/addresses">
                <BaseButton variant="outline" size="sm">Manage Addresses</BaseButton>
              </RouterLink>
            </div>

            <div v-if="addresses.length" class="flex flex-col gap-3">
              <label
                v-for="addr in addresses"
                :key="addr.id"
                :class="[
                  'border rounded-[12px] p-4 flex items-start gap-3 cursor-pointer transition-colors',
                  selectedAddressId === addr.id
                    ? 'border-[#007b93] bg-[#edf5f6]/50'
                    : 'border-[#e2e8ea] hover:bg-[#f8fafa]',
                ]"
              >
                <input
                  v-model="selectedAddressId"
                  type="radio"
                  :value="addr.id"
                  class="mt-1 accent-[#007b93]"
                />
                <div class="flex-1 min-w-0">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-[14px] font-bold text-[#2e3539]">{{ addr.label }}</span>
                    <span v-if="addr.is_default" class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#edf5f6] text-[#007b93]">
                      Default
                    </span>
                    <span
                      v-if="addr.latitude === null || addr.longitude === null"
                      class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#fef2f2] text-[#dc2626]"
                    >
                      Missing coordinates
                    </span>
                  </div>
                  <p class="text-[13px] font-medium text-[#2e3539] mt-0.5">
                    {{ addr.recipient_name }} · {{ addr.recipient_phone }}
                  </p>
                  <p class="text-[12px] text-[#68767b] mt-0.5">
                    {{ addr.address_detail }}, {{ addr.district }}, {{ addr.city }}, {{ addr.province }} {{ addr.postal_code }}
                  </p>
                </div>
              </label>
            </div>

            <EmptyState
              v-else
              title="No saved delivery address"
              description="Add a delivery address with GPS coordinates so we can verify store delivery coverage."
            >
              <template #action>
                <RouterLink to="/addresses">
                  <BaseButton variant="primary" size="sm">Add Delivery Address</BaseButton>
                </RouterLink>
              </template>
            </EmptyState>
          </section>

          <!-- Order Items -->
          <section class="bg-white border border-[#e2e8ea] rounded-[16px] p-6 flex flex-col gap-4">
            <h2 class="text-[18px] font-bold text-[#2e3539]">
              Items from {{ activeCart.seller_stores?.store_name }}
            </h2>
            <div class="divide-y divide-[#e2e8ea]">
              <div
                v-for="item in activeCart.items"
                :key="item.id"
                class="py-3 flex items-center justify-between gap-4"
              >
                <div>
                  <p class="text-[14px] font-semibold text-[#2e3539]">{{ item.product?.name }}</p>
                  <p class="text-[12px] text-[#68767b]">
                    {{ item.quantity }} × {{ formatIDR(item.product?.price) }}
                  </p>
                </div>
                <p class="text-[14px] font-bold text-[#2e3539]">
                  {{ formatIDR(Number(item.product?.price || 0) * item.quantity) }}
                </p>
              </div>
            </div>

            <div class="flex flex-col gap-1.5 pt-2">
              <label for="checkout-notes" class="text-[13px] font-semibold text-[#2e3539]">
                Order Notes (optional)
              </label>
              <textarea
                id="checkout-notes"
                v-model="notes"
                rows="2"
                placeholder="Landmark, gate instructions, or preparation notes..."
                class="w-full bg-[#f8fafa] border border-[#e2e8ea] rounded-[10px] p-3 text-[13px] text-[#2e3539] focus:outline-none focus:border-[#007b93]"
              />
            </div>
          </section>
        </div>

        <!-- Right column: Fee Breakdown & COD Summary -->
        <aside class="lg:col-span-5 bg-white border border-[#e2e8ea] rounded-[16px] p-6 flex flex-col gap-4">
          <div class="flex items-center gap-2">
            <Truck class="w-5 h-5 text-[#007b93]" />
            <h2 class="text-[18px] font-bold text-[#2e3539]">Delivery & Payment Summary</h2>
          </div>

          <div class="bg-[#edf5f6]/70 rounded-[12px] p-4 flex flex-col gap-2 text-[13px]">
            <div class="flex justify-between">
              <span class="text-[#68767b]">Fulfillment</span>
              <span class="font-semibold text-[#2e3539]">Seller-managed delivery</span>
            </div>
            <div class="flex justify-between">
              <span class="text-[#68767b]">Payment Method</span>
              <span class="font-semibold text-[#2e3539]">Cash on Delivery (COD)</span>
            </div>
            <div class="flex justify-between">
              <span class="text-[#68767b]">Distance from Store</span>
              <span class="font-semibold text-[#2e3539]">
                {{ deliveryPreview.distanceKm !== null ? `${deliveryPreview.distanceKm} km` : '—' }}
              </span>
            </div>
            <div class="flex justify-between">
              <span class="text-[#68767b]">Seller Free Delivery Radius</span>
              <span class="font-semibold text-[#2e3539]">
                {{ activeCart.seller_stores?.free_delivery_radius_km ?? 0 }} km
              </span>
            </div>
            <div class="flex justify-between">
              <span class="text-[#68767b]">Seller Max Radius</span>
              <span class="font-semibold text-[#2e3539]">
                {{ activeCart.seller_stores?.max_delivery_radius_km ?? 'Not set' }} km
              </span>
            </div>
            <div class="flex justify-between">
              <span class="text-[#68767b]">Additional Billable Distance</span>
              <span class="font-semibold text-[#2e3539]">{{ deliveryPreview.billableKm }} km</span>
            </div>
            <div class="flex justify-between">
              <span class="text-[#68767b]">Admin Rate per km</span>
              <span class="font-semibold text-[#2e3539]">
                {{
                  platformSettings?.delivery_fee_per_km !== null &&
                  platformSettings?.delivery_fee_per_km !== undefined
                    ? `${formatIDR(platformSettings.delivery_fee_per_km)} / km`
                    : 'Not configured'
                }}
              </span>
            </div>
          </div>

          <!-- Coverage / Tariff Status Banner -->
          <div
            v-if="deliveryPreview.status === 'free'"
            class="bg-[#e8f6f0] border border-[#16845b]/30 rounded-[12px] p-3.5 flex items-center gap-2.5 text-[13px] font-semibold text-[#16845b]"
          >
            <CheckCircle2 class="w-4 h-4 shrink-0" />
            <span>{{ deliveryPreview.message }}</span>
          </div>

          <div
            v-else-if="!deliveryPreview.canCheckout"
            class="bg-[#fef2f2] border border-[#fecaca] rounded-[12px] p-3.5 flex items-start gap-2.5 text-[13px] text-[#dc2626]"
          >
            <AlertTriangle class="w-4 h-4 shrink-0 mt-0.5" />
            <span>{{ deliveryPreview.message }}</span>
          </div>

          <div class="border-t border-[#e2e8ea] pt-4 flex flex-col gap-2 text-[14px]">
            <div class="flex justify-between">
              <span class="text-[#68767b]">Product Subtotal</span>
              <span class="font-semibold text-[#2e3539]">{{ formatIDR(activeCart.subtotal) }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-[#68767b]">Delivery Fee</span>
              <span class="font-semibold text-[#2e3539]">
                {{ deliveryPreview.deliveryFee !== null ? formatIDR(deliveryPreview.deliveryFee) : '—' }}
              </span>
            </div>
            <div class="flex justify-between text-[18px] font-bold text-[#007b93] pt-2 border-t border-[#e2e8ea]">
              <span>Total Payment (COD)</span>
              <span>{{ formatIDR(totalCodAmount) }}</span>
            </div>
          </div>

          <p
            v-if="checkoutError"
            role="alert"
            class="text-[13px] text-[#dc2626] bg-[#fef2f2] border border-[#fecaca] rounded-[10px] p-3"
          >
            {{ checkoutError }}
          </p>

          <BaseButton
            variant="primary"
            full-width
            centered
            :disabled="!deliveryPreview.canCheckout || submitting"
            @click="handlePlaceOrder"
          >
            <ShieldCheck class="w-4 h-4" />
            {{ submitting ? 'Placing COD Order...' : 'Place COD Order' }}
          </BaseButton>

          <p class="text-[11px] text-[#68767b] leading-[1.45]">
            By placing this order, stock is reserved atomically and the Seller must confirm within
            {{ platformSettings?.pending_order_timeout_minutes ?? 40 }} minutes.
          </p>
        </aside>
      </div>
    </div>
  </ConsumerLayout>
</template>
