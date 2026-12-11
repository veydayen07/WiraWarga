<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { toast } from 'vue-sonner'
import AdminLayout from '../../layouts/AdminLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import StatusBadge from '../../components/common/StatusBadge.vue'
import TrendLineChart from '../../components/common/TrendLineChart.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import { adminService } from '../../services/admin.service'
import { formatDate, formatIDR } from '../../utils/currency'
import { normalizeSupabaseError } from '../../utils/errors'

const loading = ref(true)
const users = ref([])
const stores = ref([])
const products = ref([])
const orders = ref([])
const reports = ref([])

const consumersCount = computed(() =>
  users.value.filter((u) => u.roles.includes('consumer')).length,
)
const sellersCount = computed(() =>
  users.value.filter((u) => u.roles.includes('seller')).length,
)
const activeStoresCount = computed(() =>
  stores.value.filter((s) => s.status === 'active').length,
)
const suspendedStoresCount = computed(() =>
  stores.value.filter((s) => s.status === 'suspended').length,
)
const completedOrdersCount = computed(() =>
  orders.value.filter((o) => o.order_status === 'completed').length,
)
const cancelledOrdersCount = computed(() =>
  orders.value.filter((o) => ['cancelled', 'rejected'].includes(o.order_status)).length,
)
const pendingReportsCount = computed(() =>
  reports.value.filter((r) => ['pending', 'reviewing'].includes(r.status)).length,
)

const todayOrdersCount = computed(() => {
  const today = new Date().toDateString()
  return orders.value.filter((o) => new Date(o.placed_at).toDateString() === today).length
})

const completedPaidVolume = computed(() =>
  orders.value
    .filter((o) => o.order_status === 'completed' && o.payment?.payment_status === 'paid')
    .reduce((sum, o) => sum + Number(o.total_amount || 0), 0),
)

const categoryDistribution = computed(() => {
  const active = products.value.filter((p) => !p.deleted_at)
  const total = active.length
  if (!total) return { groceries: 0, readyToEat: 0 }
  const g = active.filter((p) => p.categories?.category_group === 'groceries').length
  const r = active.filter((p) => p.categories?.category_group === 'ready_to_eat').length
  return {
    groceries: Math.round((g / total) * 100),
    readyToEat: Math.round((r / total) * 100),
  }
})

const userGrowthSeries = computed(() => {
  const map = new Map()
  const sorted = users.value
    .slice()
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
  for (const u of sorted) {
    const label = new Date(u.created_at).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
    })
    map.set(label, (map.get(label) || 0) + 1)
  }
  return {
    labels: Array.from(map.keys()).slice(-14),
    values: Array.from(map.values()).slice(-14),
  }
})

const recentActivity = computed(() => orders.value.slice(0, 6))

onMounted(async () => {
  loading.value = true
  try {
    const [u, s, p, o, r] = await Promise.all([
      adminService.listUsers(),
      adminService.listStores(),
      adminService.listProducts(),
      adminService.listOrders(),
      adminService.listReports(),
    ])
    users.value = u
    stores.value = s
    products.value = p
    orders.value = o
    reports.value = r
  } catch (err) {
    toast.error(normalizeSupabaseError(err, 'Failed to load admin overview.'))
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <AdminLayout>
    <div class="flex flex-col gap-6">
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 class="text-[28px] lg:text-[32px] font-bold text-charcoal">Overview</h1>
          <p class="text-[14px] text-text-secondary">A healthy marketplace starts with clear oversight.</p>
        </div>
        <RouterLink to="/admin/settings">
          <BaseButton variant="primary" size="sm">Platform Settings</BaseButton>
        </RouterLink>
      </div>

      <LoadingSkeleton v-if="loading" variant="list" :rows="4" />

      <template v-else>
        <!-- 9 Metric Cards -->
        <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div class="bg-white border border-border-subtle rounded-[14px] p-5">
            <p class="text-[12px] text-text-secondary">Total Users</p>
            <p class="text-[26px] font-bold text-charcoal mt-1">{{ users.length }}</p>
            <p class="text-[11px] font-semibold text-teal mt-1">All registered accounts</p>
          </div>

          <div class="bg-white border border-border-subtle rounded-[14px] p-5">
            <p class="text-[12px] text-text-secondary">Consumers</p>
            <p class="text-[26px] font-bold text-charcoal mt-1">{{ consumersCount }}</p>
            <p class="text-[11px] font-semibold text-teal mt-1">Active marketplace shoppers</p>
          </div>

          <div class="bg-white border border-border-subtle rounded-[14px] p-5">
            <p class="text-[12px] text-text-secondary">Sellers</p>
            <p class="text-[26px] font-bold text-charcoal mt-1">{{ sellersCount }}</p>
            <p class="text-[11px] font-semibold text-teal mt-1">Subset of shared accounts</p>
          </div>

          <div class="bg-white border border-border-subtle rounded-[14px] p-5">
            <p class="text-[12px] text-text-secondary">Active / Suspended Stores</p>
            <p class="text-[26px] font-bold text-charcoal mt-1">
              {{ activeStoresCount }}
              <span class="text-[14px] font-semibold text-danger">/ {{ suspendedStoresCount }} susp.</span>
            </p>
            <p class="text-[11px] font-semibold text-teal mt-1">Total {{ stores.length }} stores</p>
          </div>

          <div class="bg-white border border-border-subtle rounded-[14px] p-5">
            <p class="text-[12px] text-text-secondary">Total Products</p>
            <p class="text-[26px] font-bold text-charcoal mt-1">{{ products.length }}</p>
            <p class="text-[11px] font-semibold text-teal mt-1">Across all neighborhood stores</p>
          </div>

          <div class="bg-white border border-border-subtle rounded-[14px] p-5">
            <p class="text-[12px] text-text-secondary">Total Orders</p>
            <p class="text-[26px] font-bold text-charcoal mt-1">{{ orders.length }}</p>
            <p class="text-[11px] font-semibold text-teal mt-1">All-time marketplace orders</p>
          </div>

          <div class="bg-white border border-border-subtle rounded-[14px] p-5">
            <p class="text-[12px] text-text-secondary">Completed Orders</p>
            <p class="text-[26px] font-bold text-charcoal mt-1">{{ completedOrdersCount }}</p>
            <p class="text-[11px] font-semibold text-success mt-1">Verified proof + Paid COD</p>
          </div>

          <div class="bg-white border border-border-subtle rounded-[14px] p-5">
            <p class="text-[12px] text-text-secondary">Cancelled / Rejected Orders</p>
            <p class="text-[26px] font-bold text-charcoal mt-1">{{ cancelledOrdersCount }}</p>
            <p class="text-[11px] font-semibold text-text-secondary mt-1">Stock released cleanly</p>
          </div>

          <div class="bg-white border border-border-subtle rounded-[14px] p-5">
            <p class="text-[12px] text-text-secondary">Open Reports</p>
            <p class="text-[26px] font-bold text-charcoal mt-1">{{ pendingReportsCount }}</p>
            <RouterLink to="/admin/reports" class="text-[11px] font-semibold text-teal mt-1 inline-block">
              Review reports →
            </RouterLink>
          </div>
        </section>

        <!-- User Growth + Marketplace Activity -->
        <section class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div class="lg:col-span-8 bg-white border border-border-subtle rounded-2xl p-6 flex flex-col gap-3">
            <div>
              <h2 class="text-[18px] font-bold text-charcoal">User growth</h2>
              <p class="text-[12px] text-text-secondary">New account registrations by date</p>
            </div>
            <TrendLineChart
              :labels="userGrowthSeries.labels"
              :values="userGrowthSeries.values"
              dataset-label="New Users"
            />
          </div>

          <div class="lg:col-span-4 bg-white border border-border-subtle rounded-2xl p-6 flex flex-col gap-4">
            <h2 class="text-[18px] font-bold text-charcoal">Marketplace activity</h2>
            <div class="flex flex-col gap-3 text-[13px]">
              <div class="flex justify-between">
                <span class="text-text-secondary">Orders today</span>
                <span class="font-bold text-charcoal">{{ todayOrdersCount }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-text-secondary">Completed + Paid COD</span>
                <span class="font-bold text-teal">{{ formatIDR(completedPaidVolume) }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-text-secondary">Groceries share</span>
                <span class="font-bold text-charcoal">{{ categoryDistribution.groceries }}%</span>
              </div>
              <div class="flex justify-between">
                <span class="text-text-secondary">Ready to Eat share</span>
                <span class="font-bold text-charcoal">{{ categoryDistribution.readyToEat }}%</span>
              </div>
            </div>
          </div>
        </section>

        <!-- Recent Orders Activity -->
        <section class="bg-white border border-border-subtle rounded-2xl p-6 flex flex-col gap-4">
          <div class="flex items-center justify-between">
            <h2 class="text-[18px] font-bold text-charcoal">Recent Order Activity</h2>
            <RouterLink to="/admin/orders">
              <BaseButton variant="outline" size="sm">View All Orders</BaseButton>
            </RouterLink>
          </div>
          <div v-if="recentActivity.length" class="overflow-x-auto">
            <table class="w-full text-left text-[13px] border-collapse">
              <thead>
                <tr class="bg-light-teal text-text-secondary text-[12px]">
                  <th class="p-3 rounded-l-lg">Order</th>
                  <th class="p-3">Store</th>
                  <th class="p-3">Customer</th>
                  <th class="p-3">Total (COD)</th>
                  <th class="p-3 rounded-r-lg">Status</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border-subtle">
                <tr v-for="o in recentActivity" :key="o.id">
                  <td class="p-3 font-semibold text-charcoal">
                    {{ o.order_number }}
                    <span class="block text-[11px] font-normal text-text-secondary">{{ formatDate(o.placed_at, true) }}</span>
                  </td>
                  <td class="p-3">{{ o.seller_stores?.store_name }}</td>
                  <td class="p-3">{{ o.users?.full_name || o.recipient_name }}</td>
                  <td class="p-3 font-bold text-teal">{{ formatIDR(o.total_amount) }}</td>
                  <td class="p-3"><StatusBadge :status="o.order_status" /></td>
                </tr>
              </tbody>
            </table>
          </div>
          <p v-else class="text-[13px] text-text-secondary">No marketplace orders recorded yet.</p>
        </section>
      </template>
    </div>
  </AdminLayout>
</template>
