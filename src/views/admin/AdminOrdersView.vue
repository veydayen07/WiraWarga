<script setup>
import { computed, onMounted, ref } from 'vue'
import { toast } from 'vue-sonner'
import { ClipboardList } from 'lucide-vue-next'
import AdminLayout from '../../layouts/AdminLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import StatusBadge from '../../components/common/StatusBadge.vue'
import EmptyState from '../../components/common/EmptyState.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import { adminService } from '../../services/admin.service'
import { formatDate, formatIDR } from '../../utils/currency'
import { normalizeSupabaseError } from '../../utils/errors'

const loading = ref(true)
const orders = ref([])
const statusFilter = ref('')
const selectedOrder = ref(null)

const filteredOrders = computed(() => {
  if (!statusFilter.value) return orders.value
  return orders.value.filter((o) => o.order_status === statusFilter.value)
})

onMounted(async () => {
  loading.value = true
  try {
    orders.value = await adminService.listOrders()
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <AdminLayout>
    <div class="flex flex-col gap-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-[28px] lg:text-[32px] font-bold text-[#2e3539]">Order Monitoring</h1>
          <p class="text-[14px] text-[#68767b]">
            Inspect all orders, COD payment states, delivery fees, and participant details.
          </p>
        </div>
        <select v-model="statusFilter" class="bg-white border border-[#e2e8ea] rounded-[9px] px-3 py-2 text-[13px]">
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="processing">Processing</option>
          <option value="ready">Ready</option>
          <option value="on_delivery">On Delivery</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <LoadingSkeleton v-if="loading" variant="list" :rows="4" />

      <div v-else-if="filteredOrders.length" class="flex flex-col gap-3">
        <article
          v-for="o in filteredOrders"
          :key="o.id"
          class="bg-white border border-[#e2e8ea] rounded-[14px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <p class="text-[15px] font-bold text-[#2e3539]">{{ o.order_number }}</p>
              <StatusBadge :status="o.order_status" />
              <StatusBadge :status="o.payment?.payment_status || 'unpaid'" />
            </div>
            <p class="text-[13px] text-[#2e3539] mt-1">
              Store: <strong>{{ o.seller_stores?.store_name }}</strong> · Buyer: {{ o.users?.full_name || o.recipient_name }}
            </p>
            <p class="text-[12px] text-[#68767b]">
              Placed {{ formatDate(o.placed_at, true) }} · Delivery Fee: {{ formatIDR(o.delivery_fee) }} · Total: {{ formatIDR(o.total_amount) }}
            </p>
          </div>
          <BaseButton variant="outline" size="sm" @click="selectedOrder = o">Inspect</BaseButton>
        </article>
      </div>

      <EmptyState
        v-else
        :icon="ClipboardList"
        title="No orders found"
        description="No orders match this status filter."
      />

      <Teleport to="body">
        <div
          v-if="selectedOrder"
          class="fixed inset-0 z-50 bg-[#2e3539]/40 flex items-center justify-center p-4"
          @click.self="selectedOrder = null"
        >
          <div class="w-full max-w-[520px] bg-white border border-[#e2e8ea] rounded-[16px] p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
            <div class="flex items-center justify-between">
              <h3 class="text-[18px] font-bold text-[#2e3539]">{{ selectedOrder.order_number }}</h3>
              <BaseButton variant="outline" size="sm" @click="selectedOrder = null">Close</BaseButton>
            </div>
            <div class="text-[13px] flex flex-col gap-1.5">
              <p><strong>Store:</strong> {{ selectedOrder.seller_stores?.store_name }}</p>
              <p><strong>Recipient:</strong> {{ selectedOrder.recipient_name }} ({{ selectedOrder.recipient_phone }})</p>
              <p><strong>Address:</strong> {{ selectedOrder.address_detail }}, {{ selectedOrder.district }}, {{ selectedOrder.city }}</p>
              <p><strong>Distance:</strong> {{ selectedOrder.delivery_distance_km }} km (Billable: {{ selectedOrder.billable_extra_km }} km @ {{ formatIDR(selectedOrder.delivery_fee_rate_snapshot) }}/km)</p>
              <p><strong>Subtotal:</strong> {{ formatIDR(selectedOrder.subtotal) }} · <strong>Delivery:</strong> {{ formatIDR(selectedOrder.delivery_fee) }} · <strong>Total COD:</strong> {{ formatIDR(selectedOrder.total_amount) }}</p>
            </div>
            <div class="border-t border-[#e2e8ea] pt-3">
              <p class="text-[12px] font-bold text-[#68767b] mb-2">Items</p>
              <div v-for="it in selectedOrder.order_items" :key="it.id" class="flex justify-between text-[13px] py-1">
                <span>{{ it.product_name }} ×{{ it.quantity }}</span>
                <span class="font-semibold">{{ formatIDR(it.subtotal) }}</span>
              </div>
            </div>
          </div>
        </div>
      </Teleport>
    </div>
  </AdminLayout>
</template>
