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
        <h1 class="text-[28px] lg:text-[32px] font-bold text-[#2e3539]">Moderation History</h1>
        <p class="text-[14px] text-[#68767b]">Immutable log of warnings, suspensions, and product moderation actions.</p>
      </div>

      <LoadingSkeleton v-if="loading" variant="list" :rows="4" />

      <div v-else-if="actions.length" class="bg-white border border-[#e2e8ea] rounded-[16px] p-5 overflow-x-auto">
        <table class="w-full text-left text-[13px] border-collapse">
          <thead>
            <tr class="bg-[#edf5f6] text-[#68767b] text-[12px]">
              <th class="p-3 rounded-l-[8px]">Time</th>
              <th class="p-3">Admin</th>
              <th class="p-3">Target</th>
              <th class="p-3">Action</th>
              <th class="p-3">Status Transition</th>
              <th class="p-3 rounded-r-[8px]">Reason</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#e2e8ea]">
            <tr v-for="a in actions" :key="a.id">
              <td class="p-3 text-[#68767b]">{{ formatDate(a.created_at, true) }}</td>
              <td class="p-3 font-semibold text-[#2e3539]">{{ a.admin?.full_name || 'Admin' }}</td>
              <td class="p-3 capitalize">{{ a.target_type }} ({{ a.target_id.slice(0, 8) }}…)</td>
              <td class="p-3 font-semibold text-[#007b93] capitalize">{{ a.action_type.replace('_', ' ') }}</td>
              <td class="p-3">{{ a.status_before || '—' }} → {{ a.status_after || '—' }}</td>
              <td class="p-3 text-[#2e3539]">{{ a.reason }}</td>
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
