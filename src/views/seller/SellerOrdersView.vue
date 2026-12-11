<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { toast } from 'vue-sonner'
import { ClipboardList } from 'lucide-vue-next'
import SellerLayout from '../../layouts/SellerLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import StatusBadge from '../../components/common/StatusBadge.vue'
import EmptyState from '../../components/common/EmptyState.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import { sellerService } from '../../services/seller.service'
import { useAuthStore } from '../../stores/auth'
import { formatDate, formatIDR } from '../../utils/currency'
import { normalizeSupabaseError } from '../../utils/errors'

const auth = useAuthStore()
const loading = ref(true)
const orders = ref([])
const filter = ref('all')

const tabs = [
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
  if (filter.value === 'all') return orders.value
  return orders.value.filter((o) => o.order_status === filter.value)
})

onMounted(async () => {
  if (!auth.store?.id) return
  loading.value = true
  try {
    orders.value = await sellerService.listSellerOrders(auth.store.id)
  } catch (err) {
    toast.error(normalizeSupabaseError(err, 'Unable to load store orders.'))
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <SellerLayout>
    <div class="flex flex-col gap-6">
      <div>
        <h1 class="text-[28px] lg:text-[32px] font-bold text-charcoal">Orders</h1>
        <p class="text-[14px] text-text-secondary">Confirm incoming orders before deadline, process stock, and manage delivery.</p>
      </div>

      <div class="flex flex-wrap gap-2">
        <button
          v-for="t in tabs"
          :key="t.value"
          type="button"
          :class="[
            'px-3.5 py-2 rounded-[10px] text-[12px] font-semibold border cursor-pointer',
            filter === t.value
              ? 'bg-teal border-teal text-white'
              : 'bg-white border-border-subtle text-text-secondary',
          ]"
          @click="filter = t.value"
        >
          {{ t.label }}
        </button>
      </div>

      <LoadingSkeleton v-if="loading" variant="list" :rows="4" />

      <div v-else-if="filteredOrders.length" class="flex flex-col gap-3">
        <article
          v-for="o in filteredOrders"
          :key="o.id"
          class="bg-white border border-border-subtle rounded-[14px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <p class="text-[15px] font-bold text-charcoal">{{ o.order_number }}</p>
              <StatusBadge :status="o.order_status" />
              <StatusBadge :status="o.payment?.payment_status || 'unpaid'" />
            </div>
            <p class="text-[13px] text-charcoal mt-1">
              {{ o.recipient_name }} · {{ o.district }}, {{ o.city }}
            </p>
            <p class="text-[12px] text-text-secondary">
              Placed {{ formatDate(o.placed_at, true) }} · {{ o.order_items?.length || 0 }} item(s)
              <span v-if="o.order_status === 'pending' && o.pending_expires_at" class="text-warning font-semibold">
                · Expires {{ formatDate(o.pending_expires_at, true) }}
              </span>
            </p>
          </div>

          <div class="flex items-center justify-between sm:justify-end gap-4 shrink-0">
            <div class="text-right">
              <p class="text-[11px] text-text-secondary">COD Total</p>
              <p class="text-[17px] font-bold text-teal">{{ formatIDR(o.total_amount) }}</p>
            </div>
            <RouterLink :to="`/seller/orders/${o.id}`">
              <BaseButton variant="primary" size="sm">Manage Order</BaseButton>
            </RouterLink>
          </div>
        </article>
      </div>

      <EmptyState
        v-else
        :icon="ClipboardList"
        title="No orders in this status"
        description="Incoming customer orders will appear here."
      />
    </div>
  </SellerLayout>
</template>
