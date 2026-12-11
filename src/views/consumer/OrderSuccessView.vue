<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { CheckCircle2, Clock } from 'lucide-vue-next'
import ConsumerLayout from '../../layouts/ConsumerLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import { orderService } from '../../services/order.service'
import { useCountdown } from '../../composables/useCountdown'
import { formatIDR } from '../../utils/currency'

const route = useRoute()
const loading = ref(true)
const order = ref(null)

const expiresAt = computed(() => order.value?.pending_expires_at || null)
const { formatted, isExpired } = useCountdown(expiresAt)

onMounted(async () => {
  loading.value = true
  try {
    order.value = await orderService.getOrderDetail(String(route.params.id))
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <ConsumerLayout>
    <div class="max-w-180 mx-auto px-4 py-10">
      <LoadingSkeleton v-if="loading" variant="list" :rows="2" />

      <section
        v-else-if="order"
        class="bg-white border border-border-subtle rounded-[20px] p-8 flex flex-col items-center text-center gap-4"
      >
        <div class="w-14 h-14 rounded-full bg-[#e8f6f0] text-success flex items-center justify-center">
          <CheckCircle2 class="w-8 h-8" />
        </div>

        <h1 class="text-[28px] font-bold text-charcoal">Order Placed Successfully!</h1>
        <p class="text-[14px] text-text-secondary max-w-115">
          Your Cash on Delivery order <strong class="text-charcoal">{{ order.order_number }}</strong> from
          <strong class="text-charcoal">{{ order.seller_stores?.store_name }}</strong> has been submitted and stock is reserved.
        </p>

        <div class="w-full bg-light-teal rounded-[14px] p-5 flex flex-col gap-2 text-[14px] text-left mt-2">
          <div class="flex justify-between">
            <span class="text-text-secondary">Total COD Payment</span>
            <span class="font-bold text-teal">{{ formatIDR(order.total_amount) }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-text-secondary">Status</span>
            <span class="font-semibold text-warning">Pending Seller Confirmation</span>
          </div>
          <div v-if="order.pending_expires_at" class="flex justify-between items-center">
            <span class="text-text-secondary inline-flex items-center gap-1">
              <Clock class="w-4 h-4" /> Confirmation Deadline
            </span>
            <span class="font-bold text-charcoal">
              {{ isExpired ? 'Expired' : formatted }}
            </span>
          </div>
        </div>

        <div class="flex flex-wrap justify-center gap-3 pt-2">
          <RouterLink :to="`/orders/${order.id}`">
            <BaseButton variant="primary">View Order Details</BaseButton>
          </RouterLink>
          <RouterLink to="/explore">
            <BaseButton variant="outline">Continue Shopping</BaseButton>
          </RouterLink>
        </div>
      </section>
    </div>
  </ConsumerLayout>
</template>
