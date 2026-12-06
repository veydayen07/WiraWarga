<script setup>
import { onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { toast } from 'vue-sonner'
import { Bell, CheckCheck } from 'lucide-vue-next'
import ConsumerLayout from '../../layouts/ConsumerLayout.vue'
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

async function handleMarkAll() {
  try {
    await store.markAllRead()
    toast.success('All notifications marked as read.')
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  }
}

async function handleMarkOne(item) {
  if (item.is_read) return
  try {
    await store.markRead(item.id)
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  }
}
</script>

<template>
  <ConsumerLayout>
    <div class="max-w-[860px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10 flex flex-col gap-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-[28px] lg:text-[32px] font-bold text-[#2e3539]">Notifications</h1>
          <p class="text-[14px] text-[#68767b]">Updates on your orders, delivery proofs, and account.</p>
        </div>
        <BaseButton
          v-if="store.unreadCount > 0"
          variant="outline"
          size="sm"
          @click="handleMarkAll"
        >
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
            'border rounded-[14px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors cursor-pointer',
            item.is_read ? 'bg-white border-[#e2e8ea]' : 'bg-[#edf5f6]/60 border-[#007b93]/30',
          ]"
          @click="handleMarkOne(item)"
        >
          <div>
            <div class="flex items-center gap-2">
              <span v-if="!item.is_read" class="w-2 h-2 rounded-full bg-[#007b93]" />
              <h3 class="text-[14px] font-bold text-[#2e3539]">{{ item.title }}</h3>
            </div>
            <p class="text-[13px] text-[#68767b] mt-1">{{ item.message }}</p>
            <p class="text-[11px] text-[#98a5a9] mt-1">{{ formatDate(item.created_at, true) }}</p>
          </div>
          <RouterLink
            v-if="item.reference_type === 'order' && item.reference_id"
            :to="`/orders/${item.reference_id}`"
            class="shrink-0"
            @click.stop
          >
            <BaseButton variant="outline" size="sm">View Order</BaseButton>
          </RouterLink>
        </div>
      </div>

      <EmptyState
        v-else
        :icon="Bell"
        title="No notifications yet"
        description="You will receive notifications when orders are confirmed, processed, or completed."
      />
    </div>
  </ConsumerLayout>
</template>
