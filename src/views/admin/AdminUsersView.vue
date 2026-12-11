<script setup>
import { computed, onMounted, ref } from 'vue'
import { toast } from 'vue-sonner'
import { Users } from 'lucide-vue-next'
import AdminLayout from '../../layouts/AdminLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import StatusBadge from '../../components/common/StatusBadge.vue'
import ConfirmDialog from '../../components/common/ConfirmDialog.vue'
import EmptyState from '../../components/common/EmptyState.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import { adminService } from '../../services/admin.service'
import { formatDate } from '../../utils/currency'
import { normalizeSupabaseError } from '../../utils/errors'

const loading = ref(true)
const users = ref([])
const search = ref('')
const roleFilter = ref('')
const statusFilter = ref('')

const modTarget = ref(null) // { user, actionType }
const busy = ref(false)

const filteredUsers = computed(() => {
  return users.value.filter((u) => {
    const q = search.value.trim().toLowerCase()
    if (q && !u.full_name.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) {
      return false
    }
    if (roleFilter.value && !u.roles.includes(roleFilter.value)) return false
    if (statusFilter.value && u.status !== statusFilter.value) return false
    return true
  })
})

async function loadUsers() {
  loading.value = true
  try {
    users.value = await adminService.listUsers()
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  } finally {
    loading.value = false
  }
}

async function handleModerate(reason) {
  if (!modTarget.value) return
  busy.value = true
  try {
    await adminService.moderateUser(modTarget.value.user.id, modTarget.value.actionType, reason)
    modTarget.value = null
    toast.success('User moderation action recorded.')
    await loadUsers()
  } catch (err) {
    toast.error(
      normalizeSupabaseError(
        err,
        'Unable to moderate user. Ensure supabase/migrations/20261206_admin_moderation_rpcs.sql has been applied.',
      ),
    )
  } finally {
    busy.value = false
  }
}

onMounted(loadUsers)
</script>

<template>
  <AdminLayout>
    <div class="flex flex-col gap-6">
      <div>
        <h1 class="text-[28px] lg:text-[32px] font-bold text-charcoal">User Management</h1>
        <p class="text-[14px] text-text-secondary">
          Inspect user profiles and roles, or suspend/reactivate accounts. Admin promotion is internal only.
        </p>
      </div>

      <div class="bg-white border border-border-subtle rounded-[14px] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input
          v-model="search"
          type="search"
          placeholder="Search name or email..."
          class="bg-bg-app border border-border-subtle rounded-[9px] px-3 py-2.5 text-[13px]"
        />
        <select v-model="roleFilter" class="bg-bg-app border border-border-subtle rounded-[9px] px-3 py-2.5 text-[13px]">
          <option value="">All Roles</option>
          <option value="consumer">Consumer</option>
          <option value="seller">Seller</option>
          <option value="admin">Admin</option>
        </select>
        <select v-model="statusFilter" class="bg-bg-app border border-border-subtle rounded-[9px] px-3 py-2.5 text-[13px]">
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      <LoadingSkeleton v-if="loading" variant="list" :rows="4" />

      <div v-else-if="filteredUsers.length" class="flex flex-col gap-3">
        <article
          v-for="u in filteredUsers"
          :key="u.id"
          class="bg-white border border-border-subtle rounded-[14px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <p class="text-[15px] font-bold text-charcoal">{{ u.full_name }}</p>
              <StatusBadge :status="u.status" />
              <span
                v-for="r in u.roles"
                :key="r"
                class="px-2 py-0.5 rounded-full bg-light-teal text-teal text-[10px] font-bold uppercase"
              >
                {{ r }}
              </span>
            </div>
            <p class="text-[13px] text-text-secondary mt-0.5">{{ u.email }} · {{ u.phone || 'No phone' }}</p>
            <p class="text-[11px] text-text-muted mt-0.5">
              Joined {{ formatDate(u.created_at) }}
              <span v-if="u.store"> · Store: {{ u.store.store_name }}</span>
            </p>
          </div>

          <div v-if="!u.roles.includes('admin')" class="flex flex-wrap gap-2 shrink-0">
            <BaseButton
              variant="outline"
              size="sm"
              @click="modTarget = { user: u, actionType: 'warning' }"
            >
              Warning
            </BaseButton>
            <BaseButton
              v-if="u.status === 'active'"
              variant="danger"
              size="sm"
              @click="modTarget = { user: u, actionType: 'suspend' }"
            >
              Suspend
            </BaseButton>
            <BaseButton
              v-else
              variant="primary"
              size="sm"
              @click="modTarget = { user: u, actionType: 'reactivate' }"
            >
              Reactivate
            </BaseButton>
          </div>
        </article>
      </div>

      <EmptyState
        v-else
        :icon="Users"
        title="No matching users"
        description="Try adjusting your search or filter criteria."
      />

      <ConfirmDialog
        :open="Boolean(modTarget)"
        :title="
          modTarget?.actionType === 'suspend'
            ? 'Suspend Access?'
            : modTarget?.actionType === 'reactivate'
              ? 'Reactivate Access?'
              : 'Send Warning?'
        "
        :description="`Apply ${modTarget?.actionType} to ${modTarget?.user?.full_name}?`"
        :confirm-label="modTarget?.actionType === 'suspend' ? 'Suspend' : 'Confirm'"
        :confirm-variant="modTarget?.actionType === 'suspend' ? 'danger' : 'primary'"
        require-reason
        reason-label="Moderation reason *"
        :loading="busy"
        @close="modTarget = null"
        @confirm="handleModerate"
      />
    </div>
  </AdminLayout>
</template>
