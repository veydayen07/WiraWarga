<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { toast } from 'vue-sonner'
import { Truck } from 'lucide-vue-next'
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

const deliveryQueue = computed(() =>
  orders.value.filter((o) =>
    ['processing', 'ready', 'on_delivery', 'completed'].includes(o.order_status),
  ),
)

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
      <div>
        <h1 class="text-[28px] lg:text-[32px] font-bold text-charcoal">Delivery Management</h1>
        <p class="text-[14px] text-text-secondary">
          Dispatch ready orders, record COD cash received, and submit delivery photo + GPS proof.
        </p>
      </div>

      <LoadingSkeleton v-if="loading" variant="list" :rows="4" />

      <div v-else-if="deliveryQueue.length" class="flex flex-col gap-3">
        <article
          v-for="o in deliveryQueue"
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
              {{ o.recipient_name }} · {{ o.address_detail }}, {{ o.district }}
            </p>
            <p class="text-[12px] text-text-secondary">
              Distance: {{ o.delivery_distance_km ?? '—' }} km · COD: {{ formatIDR(o.total_amount) }}
              <span v-if="o.delivery?.proof_distance_m !== null && o.delivery?.proof_distance_m !== undefined">
                · Verified GPS offset: {{ o.delivery.proof_distance_m }} m
              </span>
            </p>
            <p class="text-[11px] text-text-muted mt-0.5">{{ formatDate(o.placed_at, true) }}</p>
          </div>

          <RouterLink :to="`/seller/orders/${o.id}`" class="shrink-0">
            <BaseButton variant="primary" size="sm">
              {{ o.order_status === 'on_delivery' ? 'Complete Delivery & COD' : 'Open Delivery Flow' }}
            </BaseButton>
          </RouterLink>
        </article>
      </div>

      <EmptyState
        v-else
        :icon="Truck"
        title="No orders in delivery pipeline"
        description="Orders move here once you start Processing."
      />
    </div>
  </SellerLayout>
</template>
