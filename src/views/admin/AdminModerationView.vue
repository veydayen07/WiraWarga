<script setup>
import { onMounted, ref } from 'vue'
import { toast } from 'vue-sonner'
import { ShieldCheck } from 'lucide-vue-next'
import AdminLayout from '../../layouts/AdminLayout.vue'
import EmptyState from '../../components/common/EmptyState.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import { adminService } from '../../services/admin.service'
import { formatDate } from '../../utils/currency'
import { normalizeSupabaseError } from '../../utils/errors'

const loading = ref(true)
const actions = ref([])

onMounted(async () => {
  loading.value = true
  try {
    actions.value = await adminService.listModerationActions()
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
      <div>
        <h1 class="text-[28px] lg:text-[32px] font-bold text-charcoal">Moderation History</h1>
        <p class="text-[14px] text-text-secondary">Immutable log of warnings, suspensions, and product moderation actions.</p>
      </div>

      <LoadingSkeleton v-if="loading" variant="list" :rows="4" />

      <div v-else-if="actions.length" class="bg-white border border-border-subtle rounded-2xl p-5 overflow-x-auto">
        <table class="w-full text-left text-[13px] border-collapse">
          <thead>
            <tr class="bg-light-teal text-text-secondary text-[12px]">
              <th class="p-3 rounded-l-lg">Time</th>
              <th class="p-3">Admin</th>
              <th class="p-3">Target</th>
              <th class="p-3">Action</th>
              <th class="p-3">Status Transition</th>
              <th class="p-3 rounded-r-lg">Reason</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border-subtle">
            <tr v-for="a in actions" :key="a.id">
              <td class="p-3 text-text-secondary">{{ formatDate(a.created_at, true) }}</td>
              <td class="p-3 font-semibold text-charcoal">{{ a.admin?.full_name || 'Admin' }}</td>
              <td class="p-3 capitalize">{{ a.target_type }} ({{ a.target_id.slice(0, 8) }}…)</td>
              <td class="p-3 font-semibold text-teal capitalize">{{ a.action_type.replace('_', ' ') }}</td>
              <td class="p-3">{{ a.status_before || '—' }} → {{ a.status_after || '—' }}</td>
              <td class="p-3 text-charcoal">{{ a.reason }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <EmptyState
        v-else
        :icon="ShieldCheck"
        title="No moderation actions yet"
        description="Moderation decisions and their reasons will appear here."
      />
    </div>
  </AdminLayout>
</template>
