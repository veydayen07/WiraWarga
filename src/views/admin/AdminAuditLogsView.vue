<script setup>
import { computed, onMounted, ref } from 'vue'
import { toast } from 'vue-sonner'
import { Activity } from 'lucide-vue-next'
import AdminLayout from '../../layouts/AdminLayout.vue'
import EmptyState from '../../components/common/EmptyState.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import { adminService } from '../../services/admin.service'
import { formatDate } from '../../utils/currency'
import { normalizeSupabaseError } from '../../utils/errors'

const loading = ref(true)
const logs = ref([])
const entityFilter = ref('')

const filteredLogs = computed(() => {
  if (!entityFilter.value) return logs.value
  return logs.value.filter((l) => l.entity_type === entityFilter.value)
})

onMounted(async () => {
  loading.value = true
  try {
    logs.value = await adminService.listAuditLogs()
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
          <h1 class="text-[28px] lg:text-[32px] font-bold text-charcoal">Audit Logs (Read-Only)</h1>
          <p class="text-[14px] text-text-secondary">Database-level audit trail for critical marketplace changes.</p>
        </div>
        <select v-model="entityFilter" class="bg-white border border-border-subtle rounded-[9px] px-3 py-2 text-[13px]">
          <option value="">All Entities</option>
          <option value="orders">Orders</option>
          <option value="seller_stores">Seller Stores</option>
          <option value="products">Products</option>
          <option value="platform_settings">Platform Settings</option>
          <option value="moderation_actions">Moderation Actions</option>
        </select>
      </div>

      <LoadingSkeleton v-if="loading" variant="list" :rows="4" />

      <div v-else-if="filteredLogs.length" class="bg-white border border-border-subtle rounded-2xl p-5 overflow-x-auto">
        <table class="w-full text-left text-[12px] border-collapse">
          <thead>
            <tr class="bg-light-teal text-text-secondary">
              <th class="p-3 rounded-l-lg">Time</th>
              <th class="p-3">Actor</th>
              <th class="p-3">Action</th>
              <th class="p-3">Entity</th>
              <th class="p-3 rounded-r-lg">Details</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border-subtle">
            <tr v-for="log in filteredLogs" :key="log.id">
              <td class="p-3 text-text-secondary whitespace-nowrap">{{ formatDate(log.created_at, true) }}</td>
              <td class="p-3 font-semibold text-charcoal">{{ log.actor?.full_name || 'System' }}</td>
              <td class="p-3 font-semibold text-teal">{{ log.action }}</td>
              <td class="p-3">{{ log.entity_type }}</td>
              <td class="p-3 text-text-secondary max-w-85 truncate">
                {{ log.new_values ? JSON.stringify(log.new_values) : '—' }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <EmptyState
        v-else
        :icon="Activity"
        title="No audit logs yet"
        description="System and moderation audit entries will appear here."
      />
    </div>
  </AdminLayout>
</template>
