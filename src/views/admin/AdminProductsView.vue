<script setup>
import { computed, onMounted, ref } from 'vue'
import { toast } from 'vue-sonner'
import { Box } from 'lucide-vue-next'
import AdminLayout from '../../layouts/AdminLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import StatusBadge from '../../components/common/StatusBadge.vue'
import ConfirmDialog from '../../components/common/ConfirmDialog.vue'
import EmptyState from '../../components/common/EmptyState.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import { adminService } from '../../services/admin.service'
import { catalogService } from '../../services/catalog.service'
import { formatIDR } from '../../utils/currency'
import { getCategoryLabel } from '../../utils/categories'
import { normalizeSupabaseError } from '../../utils/errors'

const loading = ref(true)
const products = ref([])
const categories = ref([])
const search = ref('')
const groupFilter = ref('')
const statusFilter = ref('')
const modTarget = ref(null)
const busy = ref(false)

const filteredProducts = computed(() =>
  products.value.filter((p) => {
    const q = search.value.trim().toLowerCase()
    if (
      q &&
      !p.name.toLowerCase().includes(q) &&
      !(p.seller_stores?.store_name || '').toLowerCase().includes(q)
    ) {
      return false
    }
    if (groupFilter.value && p.categories?.category_group !== groupFilter.value) return false
    if (statusFilter.value && p.status !== statusFilter.value) return false
    return true
  }),
)

async function loadData() {
  loading.value = true
  try {
    const [prods, cats] = await Promise.all([
      adminService.listProducts(),
      catalogService.listCategories(true),
    ])
    products.value = prods
    categories.value = cats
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
    await adminService.moderateProduct(modTarget.value.product.id, modTarget.value.actionType, reason)
    modTarget.value = null
    toast.success('Product moderation action recorded.')
    await loadData()
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  } finally {
    busy.value = false
  }
}

onMounted(loadData)
</script>

<template>
  <AdminLayout>
    <div class="flex flex-col gap-6">
      <div>
        <h1 class="text-[28px] lg:text-[32px] font-bold text-charcoal">Product Monitoring</h1>
        <p class="text-[14px] text-text-secondary">
          Inspect product listings, verify category placement, and moderate violating items.
        </p>
      </div>

      <div class="bg-white border border-border-subtle rounded-[14px] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input
          v-model="search"
          type="search"
          placeholder="Search product or store..."
          class="bg-bg-app border border-border-subtle rounded-[9px] px-3 py-2.5 text-[13px]"
        />
        <select v-model="groupFilter" class="bg-bg-app border border-border-subtle rounded-[9px] px-3 py-2.5 text-[13px]">
          <option value="">All Groups</option>
          <option value="groceries">Groceries</option>
          <option value="ready_to_eat">Ready to Eat</option>
        </select>
        <select v-model="statusFilter" class="bg-bg-app border border-border-subtle rounded-[9px] px-3 py-2.5 text-[13px]">
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="under_review">Under Review</option>
          <option value="hidden">Hidden</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <LoadingSkeleton v-if="loading" variant="list" :rows="4" />

      <div v-else-if="filteredProducts.length" class="flex flex-col gap-3">
        <article
          v-for="p in filteredProducts"
          :key="p.id"
          class="bg-white border border-border-subtle rounded-[14px] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        >
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="text-[15px] font-bold text-charcoal">{{ p.name }}</h2>
              <StatusBadge :status="p.status" />
              <span v-if="p.deleted_at" class="text-[11px] font-bold text-danger">(Deleted)</span>
            </div>
            <p class="text-[13px] text-text-secondary mt-0.5">
              {{ p.seller_stores?.store_name }} · {{ getCategoryLabel(p.categories) }} · {{ formatIDR(p.price) }} · Available: {{ p.available_stock }}
            </p>
          </div>

          <div v-if="!p.deleted_at" class="flex flex-wrap gap-2 shrink-0">
            <BaseButton variant="outline" size="sm" @click="modTarget = { product: p, actionType: 'request_correction' }">
              Request Correction
            </BaseButton>
            <BaseButton variant="outline" size="sm" @click="modTarget = { product: p, actionType: 'hide' }">
              Hide
            </BaseButton>
            <BaseButton variant="danger" size="sm" @click="modTarget = { product: p, actionType: 'reject' }">
              Reject
            </BaseButton>
            <BaseButton
              v-if="p.status !== 'active'"
              variant="primary"
              size="sm"
              @click="modTarget = { product: p, actionType: 'reactivate' }"
            >
              Reactivate
            </BaseButton>
          </div>
        </article>
      </div>

      <EmptyState
        v-else
        :icon="Box"
        title="No products found"
        description="No products match the selected monitoring filters."
      />

      <ConfirmDialog
        :open="Boolean(modTarget)"
        title="Confirm Moderation?"
        :description="`Apply ${modTarget?.actionType?.replace('_', ' ')} to ${modTarget?.product?.name}?`"
        confirm-label="Confirm Moderation"
        :confirm-variant="['reject', 'delete'].includes(modTarget?.actionType) ? 'danger' : 'primary'"
        require-reason
        reason-label="Moderation reason *"
        :loading="busy"
        @close="modTarget = null"
        @confirm="handleModerate"
      />
    </div>
  </AdminLayout>
</template>
