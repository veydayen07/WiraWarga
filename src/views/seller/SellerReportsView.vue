<script setup>
import { computed, onMounted, ref } from 'vue'
import { toast } from 'vue-sonner'
import SellerLayout from '../../layouts/SellerLayout.vue'
import TrendLineChart from '../../components/common/TrendLineChart.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import { sellerService } from '../../services/seller.service'
import { useAuthStore } from '../../stores/auth'
import { formatIDR } from '../../utils/currency'
import { normalizeSupabaseError } from '../../utils/errors'

const auth = useAuthStore()
const loading = ref(true)
const orders = ref([])
const period = ref('daily')

const completedPaid = computed(() =>
  orders.value.filter(
    (o) => o.order_status === 'completed' && o.payment?.payment_status === 'paid',
  ),
)

const realizedRevenue = computed(() =>
  completedPaid.value.reduce((s, o) => s + Number(o.total_amount || 0), 0),
)
const productRevenue = computed(() =>
  completedPaid.value.reduce((s, o) => s + Number(o.subtotal || 0), 0),
)
const deliveryCollected = computed(() =>
  completedPaid.value.reduce((s, o) => s + Number(o.delivery_fee || 0), 0),
)
const grossOrderValue = computed(() =>
  orders.value
    .filter((o) => !['cancelled', 'rejected'].includes(o.order_status))
    .reduce((s, o) => s + Number(o.total_amount || 0), 0),
)

const chartSeries = computed(() => {
  const map = new Map()
  for (const o of completedPaid.value) {
    const d = new Date(o.completed_at || o.placed_at)
    if (Number.isNaN(d.getTime())) continue
    let key = ''
    if (period.value === 'monthly') {
      key = d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
    } else if (period.value === 'weekly') {
      const start = new Date(d)
      start.setDate(d.getDate() - d.getDay())
      key = start.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
    } else {
      key = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
    }
    map.set(key, (map.get(key) || 0) + Number(o.total_amount || 0))
  }
  return {
    labels: Array.from(map.keys()),
    values: Array.from(map.values()),
  }
})

const productBreakdown = computed(() => {
  const map = new Map()
  for (const o of completedPaid.value) {
    for (const item of o.order_items || []) {
      const cur = map.get(item.product_id) || { name: item.product_name, units: 0, revenue: 0 }
      cur.units += Number(item.quantity || 0)
      cur.revenue += Number(item.subtotal || 0)
      map.set(item.product_id, cur)
    }
  }
  return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue)
})

onMounted(async () => {
  if (!auth.store?.id) return
  loading.value = true
  try {
    orders.value = await sellerService.listSellerOrders(auth.store.id)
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
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-[28px] lg:text-[32px] font-bold text-charcoal">Sales Report</h1>
          <p class="text-[14px] text-text-secondary">
            Realized revenue reflects Completed orders with Paid COD only.
          </p>
        </div>

        <div class="inline-flex bg-white border border-border-subtle rounded-[10px] p-1">
          <button
            v-for="p in ['daily', 'weekly', 'monthly']"
            :key="p"
            type="button"
            :class="[
              'px-3 py-1.5 rounded-lg text-[12px] font-semibold capitalize border-0 cursor-pointer',
              period === p ? 'bg-light-teal text-teal' : 'bg-transparent text-text-secondary',
            ]"
            @click="period = p"
          >
            {{ p }}
          </button>
        </div>
      </div>

      <LoadingSkeleton v-if="loading" variant="list" :rows="3" />

      <template v-else>
        <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="bg-white border border-border-subtle rounded-[14px] p-5">
            <p class="text-[12px] text-text-secondary">Realized Revenue</p>
            <p class="text-[24px] font-bold text-teal mt-1">{{ formatIDR(realizedRevenue) }}</p>
            <p class="text-[11px] text-text-secondary mt-1">Completed + Paid COD</p>
          </div>
          <div class="bg-white border border-border-subtle rounded-[14px] p-5">
            <p class="text-[12px] text-text-secondary">Total Order Value (Active Pipeline)</p>
            <p class="text-[24px] font-bold text-charcoal mt-1">{{ formatIDR(grossOrderValue) }}</p>
            <p class="text-[11px] text-text-secondary mt-1">Excludes cancelled/rejected</p>
          </div>
          <div class="bg-white border border-border-subtle rounded-[14px] p-5">
            <p class="text-[12px] text-text-secondary">Realized Product Sales</p>
            <p class="text-[24px] font-bold text-charcoal mt-1">{{ formatIDR(productRevenue) }}</p>
          </div>
          <div class="bg-white border border-border-subtle rounded-[14px] p-5">
            <p class="text-[12px] text-text-secondary">Delivery Fees Collected</p>
            <p class="text-[24px] font-bold text-charcoal mt-1">{{ formatIDR(deliveryCollected) }}</p>
          </div>
        </section>

        <section class="bg-white border border-border-subtle rounded-2xl p-6 flex flex-col gap-3">
          <h2 class="text-[18px] font-bold text-charcoal capitalize">{{ period }} Realized Revenue Trend</h2>
          <TrendLineChart
            :labels="chartSeries.labels"
            :values="chartSeries.values"
            dataset-label="Realized Revenue"
            is-currency
          />
        </section>

        <section class="bg-white border border-border-subtle rounded-2xl p-6 flex flex-col gap-4">
          <h2 class="text-[18px] font-bold text-charcoal">Product Sales Breakdown</h2>
          <div v-if="productBreakdown.length" class="overflow-x-auto">
            <table class="w-full text-left text-[13px] border-collapse">
              <thead>
                <tr class="bg-light-teal text-text-secondary text-[12px]">
                  <th class="p-3 rounded-l-lg">Product</th>
                  <th class="p-3">Completed Units Sold</th>
                  <th class="p-3 rounded-r-lg">Subtotal Revenue</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border-subtle">
                <tr v-for="row in productBreakdown" :key="row.name">
                  <td class="p-3 font-semibold text-charcoal">{{ row.name }}</td>
                  <td class="p-3">{{ row.units }}</td>
                  <td class="p-3 font-bold text-teal">{{ formatIDR(row.revenue) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p v-else class="text-[13px] text-text-secondary">No completed & paid sales yet.</p>
        </section>
      </template>
    </div>
  </SellerLayout>
</template>
