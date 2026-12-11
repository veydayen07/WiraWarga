<script setup>
import { computed, onMounted, ref } from 'vue'
import { toast } from 'vue-sonner'
import { Star } from 'lucide-vue-next'
import SellerLayout from '../../layouts/SellerLayout.vue'
import StarRating from '../../components/common/StarRating.vue'
import EmptyState from '../../components/common/EmptyState.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import { sellerService } from '../../services/seller.service'
import { useAuthStore } from '../../stores/auth'
import { formatDate } from '../../utils/currency'
import { normalizeSupabaseError } from '../../utils/errors'

const auth = useAuthStore()
const loading = ref(true)
const ratings = ref([])
const products = ref([])

const distribution = computed(() => {
  const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
  for (const r of ratings.value) {
    if (counts[r.rating] !== undefined) counts[r.rating] += 1
  }
  return counts
})

const overallAverage = computed(() => {
  if (!ratings.value.length) return '0.0'
  const sum = ratings.value.reduce((s, r) => s + Number(r.rating), 0)
  return (sum / ratings.value.length).toFixed(1)
})

const productSummaries = computed(() => {
  const map = new Map()
  for (const p of products.value) {
    map.set(p.id, { id: p.id, name: p.name, sum: 0, count: 0 })
  }
  for (const r of ratings.value) {
    const entry = map.get(r.product_id)
    if (entry) {
      entry.sum += Number(r.rating)
      entry.count += 1
    }
  }
  return Array.from(map.values()).map((e) => ({
    ...e,
    avg: e.count ? (e.sum / e.count).toFixed(1) : null,
  }))
})

onMounted(async () => {
  if (!auth.store?.id) return
  loading.value = true
  try {
    const prods = await sellerService.listSellerProducts(auth.store.id)
    products.value = prods
    ratings.value = await sellerService.listSellerRatings(prods.map((p) => p.id))
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <SellerLayout>
    <div class="flex flex-col gap-6">
      <div>
        <h1 class="text-[28px] lg:text-[32px] font-bold text-charcoal">Product Ratings</h1>
        <p class="text-[14px] text-text-secondary">
          Star-only ratings submitted by verified customers after order completion.
        </p>
      </div>

      <LoadingSkeleton v-if="loading" variant="list" :rows="3" />

      <template v-else>
        <section class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div class="lg:col-span-4 bg-white border border-border-subtle rounded-2xl p-6 flex flex-col gap-2">
            <p class="text-[12px] text-text-secondary">Overall Store Rating</p>
            <p class="text-[38px] font-bold text-golden-orange">★ {{ overallAverage }}</p>
            <p class="text-[13px] text-text-secondary">{{ ratings.length }} total rating(s)</p>
          </div>

          <div class="lg:col-span-8 bg-white border border-border-subtle rounded-2xl p-6 flex flex-col gap-2.5">
            <h2 class="text-[15px] font-bold text-charcoal">Rating Distribution</h2>
            <div v-for="star in [5, 4, 3, 2, 1]" :key="star" class="flex items-center gap-3 text-[13px]">
              <span class="w-12 font-semibold text-charcoal">{{ star }} ★</span>
              <div class="flex-1 h-2.5 bg-light-teal rounded-full overflow-hidden">
                <div
                  class="h-full bg-golden-orange rounded-full"
                  :style="{ width: `${ratings.length ? (distribution[star] / ratings.length) * 100 : 0}%` }"
                />
              </div>
              <span class="w-10 text-right text-text-secondary">{{ distribution[star] }}</span>
            </div>
          </div>
        </section>

        <section class="bg-white border border-border-subtle rounded-2xl p-6 flex flex-col gap-4">
          <h2 class="text-[18px] font-bold text-charcoal">Per-Product Summary</h2>
          <div v-if="productSummaries.length" class="divide-y divide-border-subtle">
            <div
              v-for="item in productSummaries"
              :key="item.id"
              class="py-3 flex flex-wrap items-center justify-between gap-2 text-[14px]"
            >
              <span class="font-semibold text-charcoal">{{ item.name }}</span>
              <span v-if="item.count > 0" class="font-bold text-golden-orange">
                ★ {{ item.avg }} ({{ item.count }} ratings)
              </span>
              <span v-else class="text-[12px] text-text-muted">No ratings yet</span>
            </div>
          </div>
          <EmptyState
            v-else
            :icon="Star"
            title="No ratings yet"
            description="Ratings from completed orders will appear here."
          />
        </section>

        <section v-if="ratings.length" class="bg-white border border-border-subtle rounded-2xl p-6 flex flex-col gap-3">
          <h2 class="text-[18px] font-bold text-charcoal">Recent Ratings</h2>
          <div class="divide-y divide-border-subtle">
            <div v-for="r in ratings" :key="r.id" class="py-3 flex items-center justify-between gap-4">
              <div>
                <p class="text-[14px] font-semibold text-charcoal">{{ r.products?.name }}</p>
                <p class="text-[11px] text-text-secondary">Updated {{ formatDate(r.updated_at, true) }}</p>
              </div>
              <StarRating :model-value="r.rating" readonly size="sm" />
            </div>
          </div>
        </section>
      </template>
    </div>
  </SellerLayout>
</template>
