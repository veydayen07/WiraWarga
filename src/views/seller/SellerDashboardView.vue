<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { toast } from 'vue-sonner'
import { AlertTriangle, Plus } from 'lucide-vue-next'
import SellerLayout from '../../layouts/SellerLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import TrendLineChart from '../../components/common/TrendLineChart.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import { sellerService } from '../../services/seller.service'
import { useAuthStore } from '../../stores/auth'
import { formatIDR } from '../../utils/currency'
import { normalizeSupabaseError } from '../../utils/errors'

const auth = useAuthStore()
const loading = ref(true)
const orders = ref([])
const products = ref([])
const period = ref('daily') // 'daily' | 'weekly' | 'monthly'

const completedPaidOrders = computed(() =>
  orders.value.filter(
    (o) => o.order_status === 'completed' && o.payment?.payment_status === 'paid',
  ),
)

const realizedRevenue = computed(() =>
  completedPaidOrders.value.reduce((sum, o) => sum + Number(o.total_amount || 0), 0),
)

const totalOrderValue = computed(() =>
  orders.value
    .filter((o) => !['cancelled', 'rejected'].includes(o.order_status))
    .reduce((sum, o) => sum + Number(o.total_amount || 0), 0),
)

const pendingCount = computed(() => orders.value.filter((o) => o.order_status === 'pending').length)
const processingCount = computed(() => orders.value.filter((o) => o.order_status === 'processing').length)
const completedCount = computed(() => orders.value.filter((o) => o.order_status === 'completed').length)
const cancelledCount = computed(() =>
  orders.value.filter((o) => ['cancelled', 'rejected'].includes(o.order_status)).length,
)

const activeProductsCount = computed(() => products.value.filter((p) => p.status === 'active').length)
const lowStockCount = computed(
  () => products.value.filter((p) => Number(p.available_stock) <= Number(p.low_stock_threshold)).length,
)

const revenueSeries = computed(() => {
  const buckets = new Map()
  for (const o of completedPaidOrders.value) {
    const d = new Date(o.completed_at || o.placed_at)
    if (Number.isNaN(d.getTime())) continue
    let key = ''
    if (period.value === 'monthly') {
      key = d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
    } else if (period.value === 'weekly') {
      const startOfWeek = new Date(d)
      startOfWeek.setDate(d.getDate() - d.getDay())
      key = startOfWeek.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
    } else {
      key = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
    }
    buckets.set(key, (buckets.get(key) || 0) + Number(o.total_amount || 0))
  }
  return {
    labels: Array.from(buckets.keys()),
    values: Array.from(buckets.values()),
  }
})

const bestSelling = computed(() => {
  const map = new Map()
  for (const o of orders.value) {
    if (o.order_status !== 'completed') continue
    for (const item of o.order_items || []) {
      const existing = map.get(item.product_id) || {
        name: item.product_name,
        units: 0,
        revenue: 0,
      }
      existing.units += Number(item.quantity || 0)
      existing.revenue += Number(item.subtotal || 0)
      map.set(item.product_id, existing)
    }
  }
  return Array.from(map.values())
    .sort((a, b) => b.units - a.units)
    .slice(0, 5)
})

onMounted(async () => {
  if (!auth.store?.id) return
  loading.value = true
  try {
    const [ords, prods] = await Promise.all([
      sellerService.listSellerOrders(auth.store.id),
      sellerService.listSellerProducts(auth.store.id),
    ])
    orders.value = ords
    products.value = prods
  } catch (err) {
    toast.error(normalizeSupabaseError(err, 'Failed to load seller dashboard.'))
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <SellerLayout>
    <div class="flex flex-col gap-6">
      <!-- Header -->
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 class="text-[28px] lg:text-[32px] font-bold text-[#2e3539]">Dashboard</h1>
          <p class="text-[14px] text-[#68767b]">A clear picture of your neighborhood business.</p>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <div class="inline-flex bg-white border border-[#e2e8ea] rounded-[10px] p-1">
            <button
              v-for="p in ['daily', 'weekly', 'monthly']"
              :key="p"
              type="button"
              :class="[
                'px-3 py-1.5 rounded-[8px] text-[12px] font-semibold capitalize border-0 cursor-pointer',
                period === p ? 'bg-[#edf5f6] text-[#007b93]' : 'bg-transparent text-[#68767b]',
              ]"
              @click="period = p"
            >
              {{ p }}
            </button>
          </div>

          <RouterLink to="/seller/products/new">
            <BaseButton variant="primary" size="sm">
              <Plus class="w-4 h-4" />
              Add Product
            </BaseButton>
          </RouterLink>
        </div>
      </div>

      <LoadingSkeleton v-if="loading" variant="list" :rows="4" />

      <template v-else>
        <!-- 6 Metric Cards -->
        <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div class="bg-white border border-[#e2e8ea] rounded-[14px] p-5">
            <p class="text-[12px] text-[#68767b]">Realized Revenue</p>
            <p class="text-[26px] font-bold text-[#2e3539] mt-1">{{ formatIDR(realizedRevenue) }}</p>
            <p class="text-[11px] font-semibold text-[#007b93] mt-1">
              Completed + Paid COD only (Gross pipeline: {{ formatIDR(totalOrderValue) }})
            </p>
          </div>

          <div class="bg-white border border-[#e2e8ea] rounded-[14px] p-5">
            <p class="text-[12px] text-[#68767b]">Total Orders</p>
            <p class="text-[26px] font-bold text-[#2e3539] mt-1">{{ orders.length }}</p>
            <p class="text-[11px] font-semibold text-[#007b93] mt-1">All-time store orders</p>
          </div>

          <div class="bg-white border border-[#e2e8ea] rounded-[14px] p-5">
            <p class="text-[12px] text-[#68767b]">Pending Orders</p>
            <p class="text-[26px] font-bold text-[#2e3539] mt-1">{{ pendingCount }}</p>
            <p class="text-[11px] font-semibold text-[#007b93] mt-1">Confirm before the deadline</p>
          </div>

          <div class="bg-white border border-[#e2e8ea] rounded-[14px] p-5">
            <p class="text-[12px] text-[#68767b]">Completed Orders</p>
            <p class="text-[26px] font-bold text-[#2e3539] mt-1">{{ completedCount }}</p>
            <p class="text-[11px] font-semibold text-[#007b93] mt-1">
              {{ orders.length ? Math.round((completedCount / orders.length) * 100) : 0 }}% completion rate
            </p>
          </div>

          <div class="bg-white border border-[#e2e8ea] rounded-[14px] p-5">
            <p class="text-[12px] text-[#68767b]">Active Products</p>
            <p class="text-[26px] font-bold text-[#2e3539] mt-1">{{ activeProductsCount }}</p>
            <p class="text-[11px] font-semibold text-[#007b93] mt-1">Available in your catalog</p>
          </div>

          <div class="bg-white border border-[#e2e8ea] rounded-[14px] p-5">
            <p class="text-[12px] text-[#68767b]">Low Stock Products</p>
            <p class="text-[26px] font-bold text-[#2e3539] mt-1">{{ lowStockCount }}</p>
            <RouterLink to="/seller/inventory" class="text-[11px] font-semibold text-[#007b93] mt-1 inline-block">
              Check your inventory →
            </RouterLink>
          </div>
        </section>

        <!-- Chart + Order Overview -->
        <section class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div class="lg:col-span-8 bg-white border border-[#e2e8ea] rounded-[16px] p-6 flex flex-col gap-3">
            <div>
              <h2 class="text-[18px] font-bold text-[#2e3539]">Revenue trend</h2>
              <p class="text-[12px] text-[#68767b] capitalize">{{ period }} realized revenue (Completed + Paid COD)</p>
            </div>
            <TrendLineChart
              :labels="revenueSeries.labels"
              :values="revenueSeries.values"
              dataset-label="Realized Revenue"
              is-currency
            />
          </div>

          <div class="lg:col-span-4 bg-white border border-[#e2e8ea] rounded-[16px] p-6 flex flex-col gap-4">
            <h2 class="text-[18px] font-bold text-[#2e3539]">Order overview</h2>
            <div class="flex flex-col gap-3 text-[14px]">
              <div class="flex justify-between">
                <span class="text-[#68767b]">Completed</span>
                <span class="font-bold text-[#007b93]">{{ completedCount }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-[#68767b]">Pending</span>
                <span class="font-bold text-[#a85d00]">{{ pendingCount }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-[#68767b]">Processing</span>
                <span class="font-bold text-[#2563eb]">{{ processingCount }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-[#68767b]">Cancelled / Rejected</span>
                <span class="font-bold text-[#dc2626]">{{ cancelledCount }}</span>
              </div>
            </div>
          </div>
        </section>

        <!-- Pending Orders Alert Banner -->
        <section
          v-if="pendingCount > 0"
          class="bg-[#fff4df] border border-[#df8200]/30 rounded-[16px] p-5 flex flex-wrap items-center justify-between gap-4"
        >
          <div class="flex items-start gap-3">
            <AlertTriangle class="w-5 h-5 text-[#a85d00] shrink-0 mt-0.5" />
            <div>
              <p class="text-[15px] font-bold text-[#2e3539]">
                {{ pendingCount }} {{ pendingCount === 1 ? 'order needs' : 'orders need' }} your confirmation
              </p>
              <p class="text-[12px] text-[#a85d00]">
                Expired pending orders are automatically cancelled and reserved stock is released.
              </p>
            </div>
          </div>
          <RouterLink to="/seller/orders">
            <BaseButton variant="primary" size="sm">Review Pending Orders</BaseButton>
          </RouterLink>
        </section>

        <!-- Best-selling products -->
        <section class="bg-white border border-[#e2e8ea] rounded-[16px] p-6 flex flex-col gap-4">
          <div class="flex items-center justify-between">
            <h2 class="text-[18px] font-bold text-[#2e3539]">Best-selling products</h2>
            <RouterLink to="/seller/reports">
              <BaseButton variant="outline" size="sm">View Sales Report</BaseButton>
            </RouterLink>
          </div>

          <div v-if="bestSelling.length" class="overflow-x-auto">
            <table class="w-full text-left text-[13px] border-collapse">
              <thead>
                <tr class="bg-[#edf5f6] text-[#68767b] text-[12px]">
                  <th class="p-3 rounded-l-[8px]">Product</th>
                  <th class="p-3">Units Sold</th>
                  <th class="p-3 rounded-r-[8px]">Product Revenue</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#e2e8ea]">
                <tr v-for="row in bestSelling" :key="row.name">
                  <td class="p-3 font-semibold text-[#2e3539]">{{ row.name }}</td>
                  <td class="p-3 text-[#68767b]">{{ row.units }}</td>
                  <td class="p-3 font-bold text-[#007b93]">{{ formatIDR(row.revenue) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p v-else class="text-[13px] text-[#68767b]">No completed sales recorded yet.</p>
        </section>
      </template>
    </div>
  </SellerLayout>
</template>
