<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { toast } from 'vue-sonner'
import { Package } from 'lucide-vue-next'
import ConsumerLayout from '../../layouts/ConsumerLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import StatusBadge from '../../components/common/StatusBadge.vue'
import EmptyState from '../../components/common/EmptyState.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import { orderService } from '../../services/order.service'
import { useAuthStore } from '../../stores/auth'
import { formatDate, formatIDR } from '../../utils/currency'
import { normalizeSupabaseError } from '../../utils/errors'

const auth = useAuthStore()
const loading = ref(true)
const orders = ref([])
const activeFilter = ref('all')

const statusFilters = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'processing', label: 'Processing' },
  { value: 'ready', label: 'Ready' },
  { value: 'on_delivery', label: 'On Delivery' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'rejected', label: 'Rejected' },
]

const filteredOrders = computed(() => {
  if (activeFilter.value === 'all') return orders.value
  return orders.value.filter((o) => o.order_status === activeFilter.value)
})

onMounted(async () => {
  if (!auth.userId) return
  loading.value = true
  try {
    orders.value = await orderService.listMyOrders(auth.userId)
  } catch (err) {
    toast.error(normalizeSupabaseError(err, 'Unable to load your orders.'))
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <ConsumerLayout>
    <div class="max-w-[1328px] mx-auto px-4 sm:px-6 lg:px-[56px] py-6 lg:py-10 flex flex-col gap-6">
      <div>
        <h1 class="text-[28px] lg:text-[32px] font-bold text-[#2e3539]">My Orders</h1>
        <p class="text-[14px] text-[#68767b]">Track your neighborhood COD orders and rate completed purchases.</p>
      </div>

      <!-- Status filter pills -->
      <div class="flex flex-wrap gap-2">
        <button
          v-for="tab in statusFilters"
          :key="tab.value"
          type="button"
          :class="[
            'px-3.5 py-2 rounded-[10px] text-[12px] font-semibold border cursor-pointer transition-colors',
            activeFilter === tab.value
              ? 'bg-[#007b93] border-[#007b93] text-white'
              : 'bg-white border-[#e2e8ea] text-[#68767b] hover:text-[#2e3539]',
          ]"
          @click="activeFilter = tab.value"
        >
          {{ tab.label }}
        </button>
      </div>

      <LoadingSkeleton v-if="loading" variant="list" :rows="4" />

      <div v-else-if="filteredOrders.length" class="flex flex-col gap-4">
        <article
          v-for="order in filteredOrders"
          :key="order.id"
          class="bg-white border border-[#e2e8ea] rounded-[16px] p-5 sm:p-6 flex flex-col gap-4"
        >
          <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#e2e8ea]">
            <div>
              <p class="text-[14px] font-bold text-[#2e3539]">{{ order.order_number }}</p>
              <p class="text-[12px] text-[#68767b]">
                {{ order.seller_stores?.store_name }} · Placed {{ formatDate(order.placed_at, true) }}
              </p>
            </div>
            <div class="flex items-center gap-2">
              <StatusBadge :status="order.payments?.[0]?.payment_status || order.payments?.payment_status || 'unpaid'" />
              <StatusBadge :status="order.order_status" />
            </div>
          </div>

          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div class="text-[13px] text-[#68767b]">
              <p>
                {{ order.order_items?.length || 0 }} item(s):
                <span class="text-[#2e3539] font-medium">
                  {{ (order.order_items || []).map((i) => `${i.product_name} ×${i.quantity}`).join(', ') }}
                </span>
              </p>
            </div>
            <div class="flex items-center justify-between sm:justify-end gap-4 shrink-0">
              <div class="text-right">
                <p class="text-[11px] text-[#68767b]">Total (COD)</p>
                <p class="text-[18px] font-bold text-[#007b93]">{{ formatIDR(order.total_amount) }}</p>
              </div>
              <RouterLink :to="`/orders/${order.id}`">
                <BaseButton variant="outline" size="sm">View Details</BaseButton>
              </RouterLink>
            </div>
          </div>
        </article>
      </div>

      <EmptyState
        v-else
        :icon="Package"
        title="No orders found"
        description="You haven't placed any orders in this status yet."
      >
        <template #action>
          <RouterLink to="/explore">
            <BaseButton variant="primary" size="sm">Explore Products</BaseButton>
          </RouterLink>
        </template>
      </EmptyState>
    </div>
  </ConsumerLayout>
</template>
