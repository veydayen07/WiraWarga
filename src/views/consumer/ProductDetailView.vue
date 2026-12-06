<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { toast } from 'vue-sonner'
import {
  Flag,
  Heart,
  MapPin,
  MessageCircle,
  Minus,
  Package,
  Plus,
  ShoppingCart,
  Store,
  Truck,
} from 'lucide-vue-next'
import ConsumerLayout from '../../layouts/ConsumerLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import ConfirmDialog from '../../components/common/ConfirmDialog.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import EmptyState from '../../components/common/EmptyState.vue'
import { catalogService, getPublicStorageUrl } from '../../services/catalog.service'
import { useAuthStore } from '../../stores/auth'
import { useCartStore } from '../../stores/cart'
import { formatIDR } from '../../utils/currency'
import { getCategoryGroupLabel, getCategoryLabel } from '../../utils/categories'
import { buildWhatsAppUrl } from '../../utils/phone'
import { normalizeSupabaseError } from '../../utils/errors'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const cartStore = useCartStore()

const loading = ref(true)
const product = ref(null)
const selectedImageIndex = ref(0)
const quantity = ref(1)
const addingToCart = ref(false)
const reportDialogOpen = ref(false)
const reporting = ref(false)

const availableStock = computed(() =>
  product.value
    ? Math.max(0, Number(product.value.stock_on_hand) - Number(product.value.reserved_stock))
    : 0,
)

const activeImageUrl = computed(() => {
  const imgs = product.value?.images || []
  const img = imgs[selectedImageIndex.value] || imgs[0]
  return img ? getPublicStorageUrl('product-images', img.image_path) : ''
})

const whatsappUrl = computed(() => {
  if (!product.value?.seller_stores?.whatsapp_number) return '#'
  const msg = `Halo ${product.value.seller_stores.store_name}, saya ingin bertanya tentang produk "${product.value.name}" di WiraWarga.`
  return buildWhatsAppUrl(product.value.seller_stores.whatsapp_number, msg)
})

async function loadProduct() {
  loading.value = true
  try {
    product.value = await catalogService.getProductBySlug(String(route.params.slug))
    selectedImageIndex.value = 0
    quantity.value = 1
  } catch (err) {
    toast.error(normalizeSupabaseError(err, 'Unable to load product details.'))
  } finally {
    loading.value = false
  }
}

async function handleAddToCart() {
  if (!auth.isAuthenticated) {
    router.push({ path: '/sign-in', query: { redirect: route.fullPath } })
    return
  }
  if (!product.value || availableStock.value <= 0) return

  addingToCart.value = true
  try {
    await cartStore.addItem(product.value.store_id, product.value.id, quantity.value)
    toast.success('Added to your shopping cart!')
  } catch (err) {
    toast.error(normalizeSupabaseError(err, 'Could not add product to cart.'))
  } finally {
    addingToCart.value = false
  }
}

async function handleWishlist() {
  if (!auth.isAuthenticated) {
    router.push({ path: '/sign-in', query: { redirect: route.fullPath } })
    return
  }
  try {
    const added = await cartStore.toggleWishlist(product.value.id)
    toast.success(added ? 'Saved to wishlist' : 'Removed from wishlist')
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  }
}

async function handleReportSubmit(reason) {
  if (!auth.userId || !product.value) return
  reporting.value = true
  try {
    await catalogService.submitReport({
      reporterId: auth.userId,
      targetType: 'product',
      targetId: product.value.id,
      reason: 'Product report',
      description: reason,
    })
    reportDialogOpen.value = false
    toast.success('Report submitted to WiraWarga Admin.')
  } catch (err) {
    toast.error(normalizeSupabaseError(err, 'Failed to submit report.'))
  } finally {
    reporting.value = false
  }
}

onMounted(loadProduct)
</script>

<template>
  <ConsumerLayout>
    <div class="max-w-[1328px] mx-auto px-4 sm:px-6 lg:px-[56px] py-6 lg:py-10">
      <LoadingSkeleton v-if="loading" variant="list" :rows="3" />

      <EmptyState
        v-else-if="!product"
        title="Product not found"
        description="This product may have been removed or is currently unavailable."
      >
        <template #action>
          <RouterLink to="/explore">
            <BaseButton variant="primary" size="sm">Back to Explore</BaseButton>
          </RouterLink>
        </template>
      </EmptyState>

      <div v-else class="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <!-- Images -->
        <div class="lg:col-span-5 flex flex-col gap-3">
          <div class="aspect-[4/3] w-full bg-white border border-[#e2e8ea] rounded-[16px] overflow-hidden flex items-center justify-center">
            <img
              v-if="activeImageUrl"
              :src="activeImageUrl"
              :alt="product.name"
              class="w-full h-full object-cover"
            />
            <Package v-else class="w-16 h-16 text-[#98a5a9]" />
          </div>

          <div v-if="product.images?.length > 1" class="flex gap-2.5 overflow-x-auto">
            <button
              v-for="(img, idx) in product.images"
              :key="img.id"
              type="button"
              :class="[
                'w-16 h-16 rounded-[10px] overflow-hidden border-2 shrink-0 cursor-pointer',
                selectedImageIndex === idx ? 'border-[#007b93]' : 'border-[#e2e8ea]',
              ]"
              @click="selectedImageIndex = idx"
            >
              <img
                :src="getPublicStorageUrl('product-images', img.image_path)"
                alt=""
                class="w-full h-full object-cover"
              />
            </button>
          </div>
        </div>

        <!-- Product Info & Actions -->
        <div class="lg:col-span-7 flex flex-col gap-5">
          <div class="bg-white border border-[#e2e8ea] rounded-[16px] p-6 sm:p-8 flex flex-col gap-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="px-3 py-1 rounded-full bg-[#edf5f6] text-[#007b93] text-[11px] font-semibold">
                {{ getCategoryGroupLabel(product.categories?.category_group) }} · {{ getCategoryLabel(product.categories) }}
              </span>
              <button
                v-if="auth.isAuthenticated"
                type="button"
                class="inline-flex items-center gap-1.5 text-[12px] text-[#68767b] hover:text-[#dc2626] bg-transparent border-0 cursor-pointer"
                @click="reportDialogOpen = true"
              >
                <Flag class="w-3.5 h-3.5" />
                Report product
              </button>
            </div>

            <h1 class="text-[26px] sm:text-[32px] font-bold text-[#2e3539] leading-tight">
              {{ product.name }}
            </h1>

            <div class="flex flex-wrap items-center gap-4 text-[13px]">
              <span v-if="product.rating_count > 0" class="font-semibold text-[#df8200]">
                ★ {{ Number(product.average_rating).toFixed(1) }} ({{ product.rating_count }} ratings)
              </span>
              <span v-else class="text-[#98a5a9]">No ratings yet</span>
              <span class="text-[#68767b]">• {{ product.completed_units_sold }} sold (all-time)</span>
              <span v-if="product.weight_gram" class="text-[#68767b]">• {{ product.weight_gram }} g</span>
            </div>

            <p class="text-[28px] font-bold text-[#007b93]">{{ formatIDR(product.price) }}</p>

            <p
              :class="[
                'text-[13px] font-semibold',
                availableStock > 0 ? 'text-[#16845b]' : 'text-[#dc2626]',
              ]"
            >
              {{ availableStock > 0 ? `${availableStock} units available` : 'Out of Stock' }}
            </p>

            <p v-if="product.description" class="text-[14px] text-[#68767b] leading-[1.6] whitespace-pre-line">
              {{ product.description }}
            </p>

            <!-- Quantity & Cart -->
            <div class="pt-3 border-t border-[#e2e8ea] flex flex-wrap items-center gap-4">
              <div class="inline-flex items-center border border-[#e2e8ea] rounded-[10px] bg-[#f8fafa]">
                <button
                  type="button"
                  class="p-3 text-[#2e3539] bg-transparent border-0 cursor-pointer disabled:opacity-40"
                  :disabled="quantity <= 1 || availableStock <= 0"
                  @click="quantity = Math.max(1, quantity - 1)"
                >
                  <Minus class="w-4 h-4" />
                </button>
                <span class="px-4 text-[14px] font-semibold text-[#2e3539]">{{ quantity }}</span>
                <button
                  type="button"
                  class="p-3 text-[#2e3539] bg-transparent border-0 cursor-pointer disabled:opacity-40"
                  :disabled="quantity >= availableStock || availableStock <= 0"
                  @click="quantity = Math.min(availableStock, quantity + 1)"
                >
                  <Plus class="w-4 h-4" />
                </button>
              </div>

              <BaseButton
                variant="primary"
                :disabled="availableStock <= 0 || addingToCart"
                @click="handleAddToCart"
              >
                <ShoppingCart class="w-4 h-4" />
                {{ availableStock <= 0 ? 'Out of Stock' : addingToCart ? 'Adding...' : 'Add to Cart' }}
              </BaseButton>

              <BaseButton variant="outline" @click="handleWishlist">
                <Heart
                  :class="[
                    'w-4 h-4',
                    cartStore.isWishlisted(product.id) ? 'fill-[#dc2626] text-[#dc2626]' : '',
                  ]"
                />
                {{ cartStore.isWishlisted(product.id) ? 'Wishlisted' : 'Save' }}
              </BaseButton>
            </div>
          </div>

          <!-- Store Info Card -->
          <div class="bg-white border border-[#e2e8ea] rounded-[16px] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div class="flex items-start gap-3.5">
              <div class="w-12 h-12 rounded-[12px] bg-[#edf5f6] text-[#007b93] flex items-center justify-center shrink-0">
                <Store class="w-6 h-6" />
              </div>
              <div>
                <RouterLink
                  :to="`/stores/${product.seller_stores?.slug}`"
                  class="text-[16px] font-bold text-[#2e3539] hover:text-[#007b93]"
                >
                  {{ product.seller_stores?.store_name }}
                </RouterLink>
                <p class="text-[12px] text-[#68767b] flex items-center gap-1 mt-0.5">
                  <MapPin class="w-3.5 h-3.5" />
                  {{ [product.seller_stores?.district, product.seller_stores?.city].filter(Boolean).join(', ') }}
                </p>
                <p class="text-[12px] text-[#16845b] flex items-center gap-1 mt-1">
                  <Truck class="w-3.5 h-3.5" />
                  Free delivery within {{ product.seller_stores?.free_delivery_radius_km ?? 0 }} km • Max {{ product.seller_stores?.max_delivery_radius_km ?? '—' }} km • COD
                </p>
              </div>
            </div>

            <div class="flex flex-wrap gap-2">
              <a
                :href="whatsappUrl"
                target="_blank"
                rel="noopener noreferrer"
              >
                <BaseButton variant="secondary" size="sm">
                  <MessageCircle class="w-4 h-4" />
                  WhatsApp Seller
                </BaseButton>
              </a>
              <RouterLink :to="`/stores/${product.seller_stores?.slug}`">
                <BaseButton variant="outline" size="sm">Visit Store</BaseButton>
              </RouterLink>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        :open="reportDialogOpen"
        title="Report Product"
        description="Tell WiraWarga administrators why this product violates marketplace guidelines."
        confirm-label="Submit Report"
        confirm-variant="danger"
        require-reason
        reason-label="Report details"
        reason-placeholder="Describe the issue (e.g., wrong category, misleading listing)..."
        :loading="reporting"
        @close="reportDialogOpen = false"
        @confirm="handleReportSubmit"
      />
    </div>
  </ConsumerLayout>
</template>
