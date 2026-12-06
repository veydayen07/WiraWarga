<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { toast } from 'vue-sonner'
import { Clock, MapPin, MessageCircle, Store, Truck } from 'lucide-vue-next'
import ConsumerLayout from '../../layouts/ConsumerLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import ProductCard from '../../components/common/ProductCard.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import EmptyState from '../../components/common/EmptyState.vue'
import { catalogService } from '../../services/catalog.service'
import { useAuthStore } from '../../stores/auth'
import { useCartStore } from '../../stores/cart'
import { buildWhatsAppUrl } from '../../utils/phone'
import { normalizeSupabaseError } from '../../utils/errors'

const route = useRoute()
const auth = useAuthStore()
const cartStore = useCartStore()

const loading = ref(true)
const store = ref(null)
const products = ref([])

const businessLabel = computed(() => {
  const t = store.value?.business_type
  if (t === 'groceries') return 'Groceries'
  if (t === 'food') return 'Ready to Eat'
  if (t === 'both') return 'Groceries & Ready to Eat'
  return 'Local Store'
})

const whatsappUrl = computed(() => {
  if (!store.value?.whatsapp_number) return '#'
  return buildWhatsAppUrl(
    store.value.whatsapp_number,
    `Halo ${store.value.store_name}, saya melihat toko Anda di WiraWarga.`,
  )
})

async function loadStore() {
  loading.value = true
  try {
    const found = await catalogService.getStoreBySlug(String(route.params.slug))
    store.value = found
    if (found) {
      products.value = await catalogService.listCatalogProducts({ storeId: found.id })
    }
  } catch (err) {
    toast.error(normalizeSupabaseError(err, 'Unable to load store details.'))
  } finally {
    loading.value = false
  }
}

async function handleToggleWishlist(productId) {
  if (!auth.isAuthenticated) {
    toast.info('Please sign in to save products to your wishlist.')
    return
  }
  try {
    const added = await cartStore.toggleWishlist(productId)
    toast.success(added ? 'Added to wishlist' : 'Removed from wishlist')
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  }
}

onMounted(loadStore)
</script>

<template>
  <ConsumerLayout>
    <div class="max-w-[1328px] mx-auto px-4 sm:px-6 lg:px-[56px] py-6 lg:py-10 flex flex-col gap-8">
      <LoadingSkeleton v-if="loading" variant="list" :rows="3" />

      <EmptyState
        v-else-if="!store"
        title="Store not found"
        description="This store may be inactive or unavailable."
      />

      <template v-else>
        <!-- Store Header Card -->
        <section class="bg-white border border-[#e2e8ea] rounded-[20px] overflow-hidden">
          <div v-if="store.coverUrl" class="h-[180px] sm:h-[220px] w-full bg-[#edf5f6]">
            <img :src="store.coverUrl" :alt="store.store_name" class="w-full h-full object-cover" />
          </div>
          <div class="p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div class="flex items-start gap-4">
              <div class="w-[72px] h-[72px] rounded-[14px] bg-[#edf5f6] border border-[#e2e8ea] overflow-hidden shrink-0 flex items-center justify-center">
                <img v-if="store.logoUrl" :src="store.logoUrl" :alt="store.store_name" class="w-full h-full object-cover" />
                <Store v-else class="w-8 h-8 text-[#007b93]" />
              </div>
              <div class="flex flex-col gap-1.5">
                <span class="inline-block w-fit px-2.5 py-0.5 rounded-full bg-[#edf5f6] text-[#007b93] text-[11px] font-semibold">
                  {{ businessLabel }}
                </span>
                <h1 class="text-[24px] sm:text-[28px] font-bold text-[#2e3539]">{{ store.store_name }}</h1>
                <p v-if="store.description" class="text-[13px] text-[#68767b] max-w-[600px]">
                  {{ store.description }}
                </p>
                <div class="flex flex-wrap items-center gap-4 text-[12px] text-[#68767b] pt-1">
                  <span class="inline-flex items-center gap-1">
                    <MapPin class="w-3.5 h-3.5 text-[#007b93]" />
                    {{ [store.address_detail, store.district, store.city].filter(Boolean).join(', ') }}
                  </span>
                  <span v-if="store.opening_time && store.closing_time" class="inline-flex items-center gap-1">
                    <Clock class="w-3.5 h-3.5 text-[#007b93]" />
                    {{ store.opening_time.slice(0, 5) }} – {{ store.closing_time.slice(0, 5) }}
                  </span>
                  <span class="inline-flex items-center gap-1 text-[#16845b] font-medium">
                    <Truck class="w-3.5 h-3.5" />
                    Free {{ store.free_delivery_radius_km ?? 0 }} km · Max {{ store.max_delivery_radius_km ?? '—' }} km · Seller delivery (COD)
                  </span>
                </div>
              </div>
            </div>

            <a :href="whatsappUrl" target="_blank" rel="noopener noreferrer" class="shrink-0">
              <BaseButton variant="primary">
                <MessageCircle class="w-4 h-4" />
                Contact Store via WhatsApp
              </BaseButton>
            </a>
          </div>
        </section>

        <!-- Catalog -->
        <section class="flex flex-col gap-4">
          <h2 class="text-[20px] font-bold text-[#2e3539]">
            Store Catalog ({{ products.length }})
          </h2>

          <div
            v-if="products.length"
            class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5"
          >
            <ProductCard
              v-for="product in products"
              :key="product.id"
              :product="product"
              :wishlisted="cartStore.isWishlisted(product.id)"
              @toggle-wishlist="handleToggleWishlist"
            />
          </div>
          <EmptyState
            v-else
            title="No active products in this store"
            description="This store has not published any active products yet."
          />
        </section>
      </template>
    </div>
  </ConsumerLayout>
</template>
