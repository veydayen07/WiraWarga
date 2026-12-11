<script setup>
import { computed, onMounted, ref } from 'vue'
import { toast } from 'vue-sonner'
import { Store } from 'lucide-vue-next'
import AdminLayout from '../../layouts/AdminLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import StatusBadge from '../../components/common/StatusBadge.vue'
import ConfirmDialog from '../../components/common/ConfirmDialog.vue'
import EmptyState from '../../components/common/EmptyState.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import { adminService } from '../../services/admin.service'
import { normalizeSupabaseError } from '../../utils/errors'

const loading = ref(true)
const stores = ref([])
const search = ref('')
const statusFilter = ref('')
const modTarget = ref(null)
const busy = ref(false)

const filteredStores = computed(() =>
  stores.value.filter((s) => {
    const q = search.value.trim().toLowerCase()
    if (q && !s.store_name.toLowerCase().includes(q) && !(s.city || '').toLowerCase().includes(q)) {
      return false
    }
    if (statusFilter.value && s.status !== statusFilter.value) return false
    return true
  }),
)

async function loadStores() {
  loading.value = true
  try {
    stores.value = await adminService.listStores()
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
    await adminService.moderateStore(modTarget.value.store.id, modTarget.value.actionType, reason)
    modTarget.value = null
    toast.success('Store moderation action recorded.')
    await loadStores()
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  } finally {
    busy.value = false
  }
}

onMounted(loadStores)
</script>

<template>
  <AdminLayout>
    <div class="flex flex-col gap-6">
      <div>
        <h1 class="text-[28px] lg:text-[32px] font-bold text-charcoal">Store Management</h1>
        <p class="text-[14px] text-text-secondary">
          Inspect Seller stores, delivery coverage settings, and issue warnings or suspensions.
        </p>
      </div>

      <div class="bg-white border border-border-subtle rounded-[14px] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input
          v-model="search"
          type="search"
          placeholder="Search store name or city..."
          class="bg-bg-app border border-border-subtle rounded-[9px] px-3 py-2.5 text-[13px]"
        />
        <select v-model="statusFilter" class="bg-bg-app border border-border-subtle rounded-[9px] px-3 py-2.5 text-[13px]">
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      <LoadingSkeleton v-if="loading" variant="list" :rows="4" />

      <div v-else-if="filteredStores.length" class="flex flex-col gap-3">
        <article
          v-for="s in filteredStores"
          :key="s.id"
          class="bg-white border border-border-subtle rounded-[14px] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        >
          <div class="flex flex-col gap-1">
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="text-[16px] font-bold text-charcoal">{{ s.store_name }}</h2>
              <StatusBadge :status="s.status" />
              <span class="px-2 py-0.5 rounded-full bg-light-teal text-teal text-[10px] font-bold uppercase">
                {{ s.business_type }}
              </span>
            </div>
            <p class="text-[13px] text-charcoal">
              Owner: {{ s.users?.full_name || '—' }} ({{ s.users?.email || '—' }}) · WhatsApp: {{ s.whatsapp_number }}
            </p>
            <p class="text-[12px] text-text-secondary">
              {{ s.address_detail }}, {{ s.district }}, {{ s.city }} · Free: {{ s.free_delivery_radius_km }} km · Max: {{ s.max_delivery_radius_km ?? '—' }} km · Products: {{ s.productCount }}
            </p>
          </div>

          <div class="flex flex-wrap gap-2 shrink-0">
            <BaseButton variant="outline" size="sm" @click="modTarget = { store: s, actionType: 'warning' }">
              Issue Warning
            </BaseButton>
            <BaseButton
              v-if="s.status !== 'suspended'"
              variant="danger"
              size="sm"
              @click="modTarget = { store: s, actionType: 'suspend' }"
            >
              Suspend Store
            </BaseButton>
            <BaseButton
              v-else
              variant="primary"
              size="sm"
              @click="modTarget = { store: s, actionType: 'reactivate' }"
            >
              Reactivate
            </BaseButton>
          </div>
        </article>
      </div>

      <EmptyState
        v-else
        :icon="Store"
        title="No stores found"
        description="No Seller stores match the selected filters."
      />

      <ConfirmDialog
        :open="Boolean(modTarget)"
        :title="`Store Moderation: ${modTarget?.actionType}`"
        :description="`Record ${modTarget?.actionType} for ${modTarget?.store?.store_name}?`"
        confirm-label="Confirm Moderation"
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
