<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { toast } from 'vue-sonner'
import { SlidersHorizontal } from 'lucide-vue-next'
import ConsumerLayout from '../../layouts/ConsumerLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import ProductCard from '../../components/common/ProductCard.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import EmptyState from '../../components/common/EmptyState.vue'
import { catalogService } from '../../services/catalog.service'
import { useAuthStore } from '../../stores/auth'
import { useCartStore } from '../../stores/cart'
import { getCategoryLabel } from '../../utils/categories'
import { normalizeSupabaseError } from '../../utils/errors'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const cartStore = useCartStore()

const loading = ref(true)
const products = ref([])
const categories = ref([])
const stores = ref([])

const search = ref(typeof route.query.q === 'string' ? route.query.q : '')
const categoryGroup = ref(typeof route.query.group === 'string' ? route.query.group : '')
const categoryId = ref(typeof route.query.category === 'string' ? route.query.category : '')
const storeId = ref(typeof route.query.store === 'string' ? route.query.store : '')
const minPrice = ref('')
const maxPrice = ref('')
const sort = ref(typeof route.query.sort === 'string' ? route.query.sort : 'highest_rated')

const filteredCategories = computed(() => {
  if (!categoryGroup.value) return categories.value
  return categories.value.filter((c) => c.category_group === categoryGroup.value)
})

async function fetchMeta() {
  const [cats, st] = await Promise.all([
    catalogService.listCategories(),
    catalogService.listStores(),
  ])
  categories.value = cats
  stores.value = st
}

async function fetchProducts() {
  loading.value = true
  try {
    products.value = await catalogService.listCatalogProducts({
      search: search.value,
      categoryGroup: categoryGroup.value,
      categoryId: categoryId.value,
      storeId: storeId.value,
      minPrice: minPrice.value,
      maxPrice: maxPrice.value,
      sort: sort.value,
    })
  } catch (err) {
    toast.error(normalizeSupabaseError(err, 'Failed to load products.'))
  } finally {
    loading.value = false
  }
}

function resetFilters() {
  search.value = ''
  categoryGroup.value = ''
  categoryId.value = ''
  storeId.value = ''
  minPrice.value = ''
  maxPrice.value = ''
  sort.value = 'highest_rated'
  router.replace({ path: '/explore', query: {} })
  fetchProducts()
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

watch(
  () => route.query,
  (q) => {
    if (typeof q.q === 'string') search.value = q.q
    if (typeof q.group === 'string') categoryGroup.value = q.group
    if (typeof q.category === 'string') categoryId.value = q.category
    if (typeof q.store === 'string') storeId.value = q.store
    if (typeof q.sort === 'string') sort.value = q.sort
    fetchProducts()
  },
)

onMounted(async () => {
  await fetchMeta().catch(() => {})
  await fetchProducts()
})
</script>

<template>
  <ConsumerLayout>
    <div class="max-w-[1328px] mx-auto px-4 sm:px-6 lg:px-[56px] py-6 lg:py-10 flex flex-col gap-6">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="text-[28px] lg:text-[32px] font-bold text-[#2e3539]">Explore Products</h1>
          <p class="text-[14px] text-[#68767b]">
            Browse active groceries and ready-to-eat meals from neighborhood stores.
          </p>
        </div>
        <p class="text-[13px] font-medium text-[#68767b]">
          {{ products.length }} {{ products.length === 1 ? 'product' : 'products' }} found
        </p>
      </div>

      <!-- Filter Bar -->
      <section class="bg-white border border-[#e2e8ea] rounded-[16px] p-4 sm:p-5 flex flex-col gap-4">
        <div class="flex items-center gap-2 text-[13px] font-semibold text-[#2e3539]">
          <SlidersHorizontal class="w-4 h-4 text-[#007b93]" />
          <span>Filters & Sorting</span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <input
            v-model="search"
            type="search"
            placeholder="Keyword..."
            class="bg-[#f8fafa] border border-[#e2e8ea] rounded-[9px] px-3 py-2.5 text-[13px] text-[#2e3539] focus:outline-none focus:border-[#007b93]"
            @keyup.enter="fetchProducts"
          />

          <select
            v-model="categoryGroup"
            class="bg-[#f8fafa] border border-[#e2e8ea] rounded-[9px] px-3 py-2.5 text-[13px] text-[#2e3539] focus:outline-none focus:border-[#007b93]"
            @change="categoryId = ''; fetchProducts()"
          >
            <option value="">All Groups</option>
            <option value="groceries">Groceries</option>
            <option value="ready_to_eat">Ready to Eat</option>
          </select>

          <select
            v-model="categoryId"
            class="bg-[#f8fafa] border border-[#e2e8ea] rounded-[9px] px-3 py-2.5 text-[13px] text-[#2e3539] focus:outline-none focus:border-[#007b93]"
            @change="fetchProducts"
          >
            <option value="">All Categories</option>
            <option v-for="cat in filteredCategories" :key="cat.id" :value="cat.id">
              {{ getCategoryLabel(cat) }}
            </option>
          </select>

          <select
            v-model="storeId"
            class="bg-[#f8fafa] border border-[#e2e8ea] rounded-[9px] px-3 py-2.5 text-[13px] text-[#2e3539] focus:outline-none focus:border-[#007b93]"
            @change="fetchProducts"
          >
            <option value="">All Stores</option>
            <option v-for="st in stores" :key="st.id" :value="st.id">
              {{ st.store_name }}
            </option>
          </select>

          <div class="flex items-center gap-2">
            <input
              v-model="minPrice"
              type="number"
              min="0"
              placeholder="Min Rp"
              class="w-full bg-[#f8fafa] border border-[#e2e8ea] rounded-[9px] px-2.5 py-2.5 text-[13px] text-[#2e3539] focus:outline-none focus:border-[#007b93]"
            />
            <input
              v-model="maxPrice"
              type="number"
              min="0"
              placeholder="Max Rp"
              class="w-full bg-[#f8fafa] border border-[#e2e8ea] rounded-[9px] px-2.5 py-2.5 text-[13px] text-[#2e3539] focus:outline-none focus:border-[#007b93]"
            />
          </div>

          <select
            v-model="sort"
            class="bg-[#f8fafa] border border-[#e2e8ea] rounded-[9px] px-3 py-2.5 text-[13px] text-[#2e3539] focus:outline-none focus:border-[#007b93]"
            @change="fetchProducts"
          >
            <option value="highest_rated">Highest Rated (All-Time)</option>
            <option value="best_selling">Best Selling (All-Time)</option>
            <option value="lowest_price">Lowest Price</option>
            <option value="highest_price">Highest Price</option>
            <option value="newest">Newest</option>
          </select>
        </div>

        <div class="flex items-center justify-end gap-2">
          <BaseButton variant="outline" size="sm" @click="resetFilters">Reset</BaseButton>
          <BaseButton variant="primary" size="sm" @click="fetchProducts">Apply Filters</BaseButton>
        </div>
      </section>

      <!-- Results -->
      <LoadingSkeleton v-if="loading" :rows="10" />
      <div
        v-else-if="products.length"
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
        title="No matching products"
        description="Try clearing some filters or searching for another neighborhood item."
      >
        <template #action>
          <BaseButton variant="outline" size="sm" @click="resetFilters">Reset Filters</BaseButton>
        </template>
      </EmptyState>
    </div>
  </ConsumerLayout>
</template>
