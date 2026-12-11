<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { toast } from 'vue-sonner'
import { ShoppingBag, UtensilsCrossed } from 'lucide-vue-next'
import ConsumerLayout from '../../layouts/ConsumerLayout.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import { catalogService } from '../../services/catalog.service'
import { getCategoryLabel } from '../../utils/categories'
import { normalizeSupabaseError } from '../../utils/errors'

const route = useRoute()
const loading = ref(true)
const categories = ref([])
const activeGroup = ref(
  route.params.group === 'ready_to_eat' || route.params.group === 'groceries'
    ? route.params.group
    : 'all',
)

watch(
  () => route.params.group,
  (val) => {
    if (val === 'groceries' || val === 'ready_to_eat') {
      activeGroup.value = val
    } else {
      activeGroup.value = 'all'
    }
  },
)

const groceriesCategories = computed(() =>
  categories.value.filter((c) => c.category_group === 'groceries'),
)

const readyToEatCategories = computed(() =>
  categories.value.filter((c) => c.category_group === 'ready_to_eat'),
)

onMounted(async () => {
  loading.value = true
  try {
    categories.value = await catalogService.listCategories()
  } catch (err) {
    toast.error(normalizeSupabaseError(err, 'Unable to load categories.'))
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <ConsumerLayout>
    <div class="max-w-332 mx-auto px-4 sm:px-6 lg:px-14 py-6 lg:py-10 flex flex-col gap-8">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-[28px] lg:text-[32px] font-bold text-charcoal">Product Categories</h1>
          <p class="text-[14px] text-text-secondary">
            Explore 11 Groceries categories and 8 Ready to Eat categories from local stores.
          </p>
        </div>

        <div class="flex items-center gap-2 bg-white border border-border-subtle rounded-[10px] p-1">
          <button
            type="button"
            :class="[
              'px-3.5 py-2 rounded-lg text-[13px] font-semibold cursor-pointer border-0 transition-colors',
              activeGroup === 'all' ? 'bg-teal text-white' : 'bg-transparent text-text-secondary',
            ]"
            @click="activeGroup = 'all'"
          >
            All (19)
          </button>
          <button
            type="button"
            :class="[
              'px-3.5 py-2 rounded-lg text-[13px] font-semibold cursor-pointer border-0 transition-colors',
              activeGroup === 'groceries' ? 'bg-teal text-white' : 'bg-transparent text-text-secondary',
            ]"
            @click="activeGroup = 'groceries'"
          >
            Groceries (11)
          </button>
          <button
            type="button"
            :class="[
              'px-3.5 py-2 rounded-lg text-[13px] font-semibold cursor-pointer border-0 transition-colors',
              activeGroup === 'ready_to_eat' ? 'bg-teal text-white' : 'bg-transparent text-text-secondary',
            ]"
            @click="activeGroup = 'ready_to_eat'"
          >
            Ready to Eat (8)
          </button>
        </div>
      </div>

      <LoadingSkeleton v-if="loading" variant="list" :rows="4" />

      <template v-else>
        <section v-if="activeGroup === 'all' || activeGroup === 'groceries'" class="flex flex-col gap-4">
          <div class="flex items-center gap-2.5">
            <div class="w-9 h-9 rounded-[10px] bg-light-teal text-teal flex items-center justify-center">
              <ShoppingBag class="w-5 h-5" />
            </div>
            <div>
              <h2 class="text-[20px] font-bold text-charcoal">Groceries</h2>
              <p class="text-[12px] text-text-secondary">Everyday pantry & household staples</p>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            <RouterLink
              v-for="cat in groceriesCategories"
              :key="cat.id"
              :to="`/explore?category=${cat.id}`"
              class="bg-white border border-border-subtle rounded-[14px] p-5 flex flex-col gap-1.5 hover:border-teal transition-colors"
            >
              <span class="text-[11px] font-semibold text-teal uppercase">Groceries</span>
              <h3 class="text-[15px] font-semibold text-charcoal">{{ getCategoryLabel(cat) }}</h3>
              <span class="text-[12px] text-text-secondary">Browse products →</span>
            </RouterLink>
          </div>
        </section>

        <section v-if="activeGroup === 'all' || activeGroup === 'ready_to_eat'" class="flex flex-col gap-4">
          <div class="flex items-center gap-2.5">
            <div class="w-9 h-9 rounded-[10px] bg-warm-gold text-golden-orange flex items-center justify-center">
              <UtensilsCrossed class="w-5 h-5" />
            </div>
            <div>
              <h2 class="text-[20px] font-bold text-charcoal">Ready to Eat</h2>
              <p class="text-[12px] text-text-secondary">Freshly prepared meals & beverages</p>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            <RouterLink
              v-for="cat in readyToEatCategories"
              :key="cat.id"
              :to="`/explore?category=${cat.id}`"
              class="bg-white border border-border-subtle rounded-[14px] p-5 flex flex-col gap-1.5 hover:border-teal transition-colors"
            >
              <span class="text-[11px] font-semibold text-golden-orange uppercase">Ready to Eat</span>
              <h3 class="text-[15px] font-semibold text-charcoal">{{ getCategoryLabel(cat) }}</h3>
              <span class="text-[12px] text-text-secondary">Browse products →</span>
            </RouterLink>
          </div>
        </section>
      </template>
    </div>
  </ConsumerLayout>
</template>
