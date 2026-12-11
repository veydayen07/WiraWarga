<script setup>
import { computed, onMounted, ref } from 'vue'
import { toast } from 'vue-sonner'
import { ShieldAlert } from 'lucide-vue-next'
import AdminLayout from '../../layouts/AdminLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import StatusBadge from '../../components/common/StatusBadge.vue'
import EmptyState from '../../components/common/EmptyState.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import { adminService } from '../../services/admin.service'
import { useAuthStore } from '../../stores/auth'
import { formatDate } from '../../utils/currency'
import { normalizeSupabaseError } from '../../utils/errors'

const auth = useAuthStore()
const loading = ref(true)
const reports = ref([])
const statusFilter = ref('')

const filteredReports = computed(() => {
  if (!statusFilter.value) return reports.value
  return reports.value.filter((r) => r.status === statusFilter.value)
})

async function loadReports() {
  loading.value = true
  try {
    reports.value = await adminService.listReports()
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  } finally {
    loading.value = false
  }
}

async function setStatus(report, nextStatus) {
  try {
    await adminService.updateReportStatus(report.id, nextStatus, auth.userId)
    toast.success(`Report marked as ${nextStatus}.`)
    await loadReports()
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  }
}

onMounted(loadReports)
</script>

<template>
  <AdminLayout>
    <div class="flex flex-col gap-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-[28px] lg:text-[32px] font-bold text-charcoal">Reports & Complaints</h1>
          <p class="text-[14px] text-text-secondary">Review submitted reports and resolve or reject invalid complaints.</p>
        </div>
        <select v-model="statusFilter" class="bg-white border border-border-subtle rounded-[9px] px-3 py-2 text-[13px]">
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="reviewing">Reviewing</option>
          <option value="resolved">Resolved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <LoadingSkeleton v-if="loading" variant="list" :rows="4" />

      <div v-else-if="filteredReports.length" class="flex flex-col gap-3">
        <article
          v-for="r in filteredReports"
          :key="r.id"
          class="bg-white border border-border-subtle rounded-[14px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <p class="text-[15px] font-bold text-charcoal">{{ r.reason }}</p>
              <StatusBadge :status="r.status" />
              <span class="px-2 py-0.5 rounded-full bg-light-teal text-teal text-[10px] font-bold uppercase">
                {{ r.target_type }}
              </span>
            </div>
            <p v-if="r.description" class="text-[13px] text-charcoal mt-1">{{ r.description }}</p>
            <p class="text-[12px] text-text-secondary mt-0.5">
              Reporter: {{ r.reporter?.full_name || 'User' }} ({{ r.reporter?.email || '—' }}) · {{ formatDate(r.created_at, true) }}
            </p>
          </div>

          <div class="flex flex-wrap gap-2 shrink-0">
            <BaseButton v-if="r.status === 'pending'" variant="outline" size="sm" @click="setStatus(r, 'reviewing')">
              Mark Reviewing
            </BaseButton>
            <BaseButton
              v-if="['pending', 'reviewing'].includes(r.status)"
              variant="primary"
              size="sm"
              @click="setStatus(r, 'resolved')"
            >
              Resolve
            </BaseButton>
            <BaseButton
              v-if="['pending', 'reviewing'].includes(r.status)"
              variant="danger"
              size="sm"
              @click="setStatus(r, 'rejected')"
            >
              Reject
            </BaseButton>
          </div>
        </article>
      </div>

      <EmptyState
        v-else
        :icon="ShieldAlert"
        title="No reports found"
        description="There are no complaints or reports matching this filter."
      />
    </div>
  </AdminLayout>
</template>
