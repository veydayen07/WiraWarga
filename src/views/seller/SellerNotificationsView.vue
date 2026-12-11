<script setup>
import { onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { toast } from 'vue-sonner'
import { Bell, CheckCheck } from 'lucide-vue-next'
import SellerLayout from '../../layouts/SellerLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import EmptyState from '../../components/common/EmptyState.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import { useNotificationsStore } from '../../stores/notifications'
import { formatDate } from '../../utils/currency'
import { normalizeSupabaseError } from '../../utils/errors'

const store = useNotificationsStore()

onMounted(() => {
  store.fetchNotifications().catch((err) => toast.error(normalizeSupabaseError(err)))
})

async function markAll() {
  try {
    await store.markAllRead()
    toast.success('All notifications marked as read.')
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  }
}
</script>

<template>
  <SellerLayout>
    <div class="flex flex-col gap-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-[28px] lg:text-[32px] font-bold text-charcoal">Seller Notifications</h1>
          <p class="text-[14px] text-text-secondary">New orders, cancellations, expirations, and moderation notices.</p>
        </div>
        <BaseButton v-if="store.unreadCount > 0" variant="outline" size="sm" @click="markAll">
          <CheckCheck class="w-4 h-4" />
          Mark all as read
        </BaseButton>
      </div>

      <LoadingSkeleton v-if="store.loading" variant="list" :rows="4" />

      <div v-else-if="store.items.length" class="flex flex-col gap-3">
        <div
          v-for="item in store.items"
          :key="item.id"
          :class="[
            'border rounded-[14px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer',
            item.is_read ? 'bg-white border-border-subtle' : 'bg-light-teal/60 border-teal/30',
          ]"
          @click="!item.is_read && store.markRead(item.id)"
        >
          <div>
            <h3 class="text-[14px] font-bold text-charcoal">{{ item.title }}</h3>
            <p class="text-[13px] text-text-secondary mt-1">{{ item.message }}</p>
            <p class="text-[11px] text-text-muted mt-1">{{ formatDate(item.created_at, true) }}</p>
          </div>
          <RouterLink
            v-if="item.reference_type === 'order' && item.reference_id"
            :to="`/seller/orders/${item.reference_id}`"
            @click.stop
          >
            <BaseButton variant="outline" size="sm">Open Order</BaseButton>
          </RouterLink>
        </div>
      </div>

      <EmptyState
        v-else
        :icon="Bell"
        title="No notifications yet"
        description="You will see new order alerts and updates here."
      />
    </div>
  </SellerLayout>
</template>
