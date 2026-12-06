<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { toast } from 'vue-sonner'
import { ArrowRight, MapPin, ShieldCheck, Store, Truck } from 'lucide-vue-next'
import ConsumerLayout from '../../layouts/ConsumerLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import ProductCard from '../../components/common/ProductCard.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import EmptyState from '../../components/common/EmptyState.vue'
import neighborhoodEssentials from '../../assets/neighborhood-essentials.png'
import { catalogService } from '../../services/catalog.service'
import { useAuthStore } from '../../stores/auth'
import { useCartStore } from '../../stores/cart'
import { getCategoryLabel } from '../../utils/categories'
import { normalizeSupabaseError } from '../../utils/errors'

const auth = useAuthStore()
const cartStore = useCartStore()

const loading = ref(true)
const categories = ref([])
const stores = ref([])
const topRatedProducts = ref([])
const bestSellingProducts = ref([])
const recentProducts = ref([])

const greetingText = computed(() => {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
})

const firstName = computed(() => {
  const full = auth.profile?.full_name || ''
  return full.split(' ')[0] || 'Neighbor'
})

const highlightedCategories = computed(() => {
  const preferredSlugs = [
    'kebutuhan-pokok',
    'buah-sayuran',
    'protein-bahan-segar',
    'nasi-lauk',
    'mie-bakso-soto',
    'kopi-minuman',
  ]
  const bySlug = new Map(categories.value.map((c) => [c.slug, c]))
  const picked = preferredSlugs.map((s) => bySlug.get(s)).filter(Boolean)
  return picked.length ? picked : categories.value.slice(0, 6)
})

async function loadHome() {
  loading.value = true
  try {
    const [cats, st, topRated, bestSelling, newest] = await Promise.all([
      catalogService.listCategories(),
      catalogService.listStores(),
      catalogService.listCatalogProducts({ sort: 'highest_rated' }),
      catalogService.listCatalogProducts({ sort: 'best_selling' }),
      catalogService.listCatalogProducts({ sort: 'newest' }),
    ])
    categories.value = cats
    stores.value = st.slice(0, 3)
    topRatedProducts.value = topRated.slice(0, 5)
    bestSellingProducts.value = bestSelling.slice(0, 5)
    recentProducts.value = newest.slice(0, 5)
  } catch (err) {
    toast.error(normalizeSupabaseError(err, 'Failed to load marketplace data.'))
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

onMounted(loadHome)
</script>

<template>
  <ConsumerLayout>
    <div class="max-w-[1328px] mx-auto px-4 sm:px-6 lg:px-[56px] py-6 lg:py-[40px] flex flex-col gap-8">
      <!-- Hero Banner -->
      <section class="bg-[#edf5f6] rounded-[20px] p-6 sm:p-8 lg:p-[40px] flex flex-col lg:flex-row items-center gap-8">
        <div class="flex-1 flex flex-col gap-4 items-start">
          <p class="text-[11px] font-bold tracking-wider text-[#007b93] uppercase">
            YOUR NEIGHBORHOOD MARKETPLACE
          </p>
          <h1 class="text-[28px] sm:text-[36px] lg:text-[42px] font-bold leading-[1.3] text-[#2e3539]">
            <template v-if="auth.isAuthenticated">
              <span class="block">{{ greetingText }}, {{ firstName }}.</span>
              <span class="block">Fresh finds, close by.</span>
            </template>
            <template v-else>
              <span class="block">Everything You Need,</span>
              <span class="block">Closer to Home.</span>
            </template>
          </h1>
          <p class="text-[15px] lg:text-[16px] text-[#68767b] leading-[1.5] max-w-[600px]">
            Discover everyday essentials, fresh food, and local favorites from neighborhood stores.
          </p>
          <div class="flex flex-wrap items-center gap-3 pt-1">
            <RouterLink to="/explore">
              <BaseButton variant="primary">Explore Products</BaseButton>
            </RouterLink>
            <RouterLink :to="auth.isSeller ? '/seller/dashboard' : '/seller/register'">
              <BaseButton variant="outline">
                {{ auth.isSeller ? 'Seller Dashboard' : 'Start Selling' }}
              </BaseButton>
            </RouterLink>
            <RouterLink v-if="!auth.isAuthenticated" to="/register">
              <BaseButton variant="outline">Create Account</BaseButton>
            </RouterLink>
          </div>
        </div>

        <div class="w-full lg:w-[440px] h-[220px] sm:h-[280px] rounded-[14px] overflow-hidden shrink-0">
          <img
            :src="neighborhoodEssentials"
            alt="Fresh neighborhood groceries"
            class="w-full h-full object-cover"
          />
        </div>
      </section>

      <!-- Value Props -->
      <section class="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div class="bg-white border border-[#e2e8ea] rounded-[12px] p-5 flex items-start gap-3.5">
          <div class="w-9 h-9 rounded-[10px] bg-[#edf5f6] text-[#007b93] flex items-center justify-center shrink-0">
            <Store class="w-5 h-5" />
          </div>
          <div>
            <h2 class="text-[15px] font-semibold text-[#2e3539]">Neighborhood favorites</h2>
            <p class="text-[12px] text-[#68767b] mt-0.5">Shop from trusted local stores</p>
          </div>
        </div>

        <div class="bg-white border border-[#e2e8ea] rounded-[12px] p-5 flex items-start gap-3.5">
          <div class="w-9 h-9 rounded-[10px] bg-[#edf5f6] text-[#007b93] flex items-center justify-center shrink-0">
            <ShieldCheck class="w-5 h-5" />
          </div>
          <div>
            <h2 class="text-[15px] font-semibold text-[#2e3539]">Simple cash payments</h2>
            <p class="text-[12px] text-[#68767b] mt-0.5">Pay directly with COD when delivered</p>
          </div>
        </div>

        <div class="bg-white border border-[#e2e8ea] rounded-[12px] p-5 flex items-start gap-3.5">
          <div class="w-9 h-9 rounded-[10px] bg-[#edf5f6] text-[#007b93] flex items-center justify-center shrink-0">
            <Truck class="w-5 h-5" />
          </div>
          <div>
            <h2 class="text-[15px] font-semibold text-[#2e3539]">Delivered by your Seller</h2>
            <p class="text-[12px] text-[#68767b] mt-0.5">Clear fees, no hidden surprises</p>
          </div>
        </div>
      </section>

      <!-- Shop Your Everyday Categories -->
      <section class="flex flex-col gap-4">
        <div class="flex items-center justify-between gap-4">
          <div>
            <h2 class="text-[22px] lg:text-[26px] font-bold text-[#2e3539]">Shop your everyday</h2>
            <p class="text-[13px] text-[#68767b]">From pantry staples to a freshly cooked lunch.</p>
          </div>
          <RouterLink to="/categories">
            <BaseButton variant="outline" size="sm">All Categories</BaseButton>
          </RouterLink>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <RouterLink
            v-for="cat in highlightedCategories"
            :key="cat.id"
            :to="`/explore?category=${cat.id}`"
            class="bg-white border border-[#e2e8ea] rounded-[14px] p-4 flex flex-col gap-2 hover:border-[#007b93] transition-colors"
          >
            <span class="text-[10px] font-bold uppercase tracking-wider text-[#007b93]">
              {{ cat.category_group === 'groceries' ? 'Groceries' : 'Ready to Eat' }}
            </span>
            <span class="text-[14px] font-semibold text-[#2e3539] leading-snug">
              {{ getCategoryLabel(cat) }}
            </span>
          </RouterLink>
        </div>
      </section>

      <!-- Delivery Coverage Notice Banner -->
      <section class="bg-[#fff4df] border border-[#df8200]/25 rounded-[14px] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <p class="text-[15px] font-bold text-[#2e3539]">
          Closer stores. Lighter delivery fees.
        </p>
        <p class="text-[12px] font-semibold text-[#a85d00]">
          Free within each store's free delivery radius.
        </p>
      </section>

      <!-- Top Rated Products -->
      <section class="flex flex-col gap-4">
        <div class="flex items-center justify-between gap-4">
          <div>
            <h2 class="text-[22px] lg:text-[26px] font-bold text-[#2e3539]">Top Rated Products</h2>
            <p class="text-[13px] text-[#68767b]">Loved by your neighbors, rated by real purchases (all-time).</p>
          </div>
          <RouterLink to="/explore?sort=highest_rated">
            <BaseButton variant="outline" size="sm">Explore Products</BaseButton>
          </RouterLink>
        </div>

        <LoadingSkeleton v-if="loading" :rows="5" />
        <div
          v-else-if="topRatedProducts.length"
          class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5"
        >
          <ProductCard
            v-for="product in topRatedProducts"
            :key="product.id"
            :product="product"
            :wishlisted="cartStore.isWishlisted(product.id)"
            @toggle-wishlist="handleToggleWishlist"
          />
        </div>
        <EmptyState
          v-else
          title="No active products yet"
          description="Local sellers haven't published products yet. Start selling or check back soon!"
        >
          <template #action>
            <RouterLink :to="auth.isSeller ? '/seller/products/new' : '/seller/register'">
              <BaseButton variant="primary" size="sm">
                {{ auth.isSeller ? 'Add Your First Product' : 'Register a Store' }}
              </BaseButton>
            </RouterLink>
          </template>
        </EmptyState>
      </section>

      <!-- Best-Selling Products -->
      <section v-if="bestSellingProducts.length" class="flex flex-col gap-4">
        <div class="flex items-center justify-between gap-4">
          <div>
            <h2 class="text-[22px] lg:text-[26px] font-bold text-[#2e3539]">Best-Selling Products</h2>
            <p class="text-[13px] text-[#68767b]">Everyday staples your neighborhood comes back for.</p>
          </div>
          <RouterLink to="/explore?sort=best_selling">
            <BaseButton variant="outline" size="sm">View All</BaseButton>
          </RouterLink>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5">
          <ProductCard
            v-for="product in bestSellingProducts"
            :key="product.id"
            :product="product"
            :wishlisted="cartStore.isWishlisted(product.id)"
            @toggle-wishlist="handleToggleWishlist"
          />
        </div>
      </section>

      <!-- Meet Your Neighborhood Stores -->
      <section class="flex flex-col gap-4">
        <div class="flex items-center justify-between gap-4">
          <div>
            <h2 class="text-[22px] lg:text-[26px] font-bold text-[#2e3539]">Meet your neighborhood stores</h2>
            <p class="text-[13px] text-[#68767b]">Familiar faces. Everyday favorites.</p>
          </div>
          <RouterLink to="/explore">
            <BaseButton variant="outline" size="sm">Browse Products</BaseButton>
          </RouterLink>
        </div>

        <div v-if="stores.length" class="grid grid-cols-1 md:grid-cols-3 gap-5">
          <RouterLink
            v-for="store in stores"
            :key="store.id"
            :to="`/stores/${store.slug}`"
            class="bg-white border border-[#e2e8ea] rounded-[12px] p-4 flex items-center gap-4 hover:border-[#007b93] transition-colors"
          >
            <div class="w-[78px] h-[78px] rounded-[12px] bg-[#edf5f6] overflow-hidden shrink-0 flex items-center justify-center">
              <img
                v-if="store.logoUrl"
                :src="store.logoUrl"
                :alt="store.store_name"
                class="w-full h-full object-cover"
              />
              <Store v-else class="w-8 h-8 text-[#007b93]" />
            </div>
            <div class="min-w-0 flex-1 flex flex-col gap-1">
              <h3 class="text-[15px] font-semibold text-[#2e3539] truncate">{{ store.store_name }}</h3>
              <p class="text-[12px] text-[#68767b] flex items-center gap-1 truncate">
                <MapPin class="w-3.5 h-3.5 shrink-0" />
                <span>{{ [store.district, store.city].filter(Boolean).join(', ') || 'Local store' }}</span>
              </p>
              <p class="text-[11px] font-medium text-[#16845b]">
                Free radius {{ store.free_delivery_radius_km ?? 0 }} km • Seller delivery
              </p>
            </div>
            <ArrowRight class="w-4 h-4 text-[#68767b] shrink-0" />
          </RouterLink>
        </div>
        <EmptyState
          v-else
          title="No neighborhood stores open yet"
          description="Be the first local merchant to open a store on WiraWarga."
        />
      </section>

      <!-- Recently Added Products -->
      <section v-if="recentProducts.length" class="flex flex-col gap-4">
        <div class="flex items-center justify-between gap-4">
          <div>
            <h2 class="text-[22px] lg:text-[26px] font-bold text-[#2e3539]">Recently Added Products</h2>
            <p class="text-[13px] text-[#68767b]">New arrivals from nearby businesses.</p>
          </div>
          <RouterLink to="/explore?sort=newest">
            <BaseButton variant="outline" size="sm">See Newest</BaseButton>
          </RouterLink>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5">
          <ProductCard
            v-for="product in recentProducts"
            :key="product.id"
            :product="product"
            :wishlisted="cartStore.isWishlisted(product.id)"
            @toggle-wishlist="handleToggleWishlist"
          />
        </div>
      </section>
    </div>
  </ConsumerLayout>
</template>
