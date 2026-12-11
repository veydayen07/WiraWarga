<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { toast } from 'vue-sonner'
import { Eye, EyeOff, Package, Pencil, Plus, Trash2 } from 'lucide-vue-next'
import SellerLayout from '../../layouts/SellerLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import StatusBadge from '../../components/common/StatusBadge.vue'
import ConfirmDialog from '../../components/common/ConfirmDialog.vue'
import EmptyState from '../../components/common/EmptyState.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import { sellerService } from '../../services/seller.service'
import { useAuthStore } from '../../stores/auth'
import { formatIDR } from '../../utils/currency'
import { getCategoryLabel } from '../../utils/categories'
import { normalizeSupabaseError } from '../../utils/errors'

const auth = useAuthStore()
const loading = ref(true)
const products = ref([])
const deleteTarget = ref(null)
const deleting = ref(false)

async function loadProducts() {
  if (!auth.store?.id) return
  loading.value = true
  try {
    products.value = await sellerService.listSellerProducts(auth.store.id)
  } catch (err) {
    toast.error(normalizeSupabaseError(err, 'Unable to load products.'))
  } finally {
    loading.value = false
  }
}

async function togglePublish(product) {
  if (['under_review', 'rejected', 'hidden'].includes(product.status)) {
    toast.error('This product status is moderated by Admin and cannot be toggled directly.')
    return
  }
  const nextStatus = product.status === 'active' ? 'draft' : 'active'
  try {
    await sellerService.updateSellerProduct(auth.store.id, product.id, {
      category_id: product.category_id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      price: product.price,
      low_stock_threshold: product.low_stock_threshold,
      weight_gram: product.weight_gram,
      status: nextStatus,
    })
    toast.success(nextStatus === 'active' ? 'Product published.' : 'Product moved to draft.')
    await loadProducts()
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  }
}

async function confirmDelete() {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await sellerService.softDeleteProduct(auth.store.id, deleteTarget.value.id)
    deleteTarget.value = null
    toast.success('Product deleted.')
    await loadProducts()
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  } finally {
    deleting.value = false
  }
}

onMounted(loadProducts)
</script>

<template>
  <SellerLayout>
    <div class="flex flex-col gap-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-[28px] lg:text-[32px] font-bold text-charcoal">Products</h1>
          <p class="text-[14px] text-text-secondary">Manage your store catalog, pricing, and publication status.</p>
        </div>
        <RouterLink to="/seller/products/new">
          <BaseButton variant="primary" size="sm">
            <Plus class="w-4 h-4" />
            Add Product
          </BaseButton>
        </RouterLink>
      </div>

      <LoadingSkeleton v-if="loading" variant="list" :rows="4" />

      <div v-else-if="products.length" class="flex flex-col gap-3">
        <article
          v-for="product in products"
          :key="product.id"
          class="bg-white border border-border-subtle rounded-[14px] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div class="flex items-center gap-4 min-w-0">
            <div class="w-16 h-16 rounded-xl bg-light-teal overflow-hidden shrink-0 flex items-center justify-center">
              <img
                v-if="product.primaryImageUrl"
                :src="product.primaryImageUrl"
                :alt="product.name"
                class="w-full h-full object-cover"
              />
              <Package v-else class="w-6 h-6 text-text-muted" />
            </div>
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <h2 class="text-[15px] font-bold text-charcoal truncate">{{ product.name }}</h2>
                <StatusBadge :status="product.status" />
              </div>
              <p class="text-[12px] text-text-secondary mt-0.5">
                {{ getCategoryLabel(product.categories) }} · {{ formatIDR(product.price) }}
              </p>
              <p class="text-[12px] mt-0.5">
                <span class="font-semibold text-charcoal">Available: {{ product.available_stock }}</span>
                <span class="text-text-secondary"> (On hand: {{ product.stock_on_hand }}, Reserved: {{ product.reserved_stock }})</span>
              </p>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2 shrink-0">
            <BaseButton
              v-if="['active', 'draft'].includes(product.status)"
              variant="outline"
              size="sm"
              @click="togglePublish(product)"
            >
              <component :is="product.status === 'active' ? EyeOff : Eye" class="w-3.5 h-3.5" />
              {{ product.status === 'active' ? 'Hide (Draft)' : 'Publish' }}
            </BaseButton>
            <RouterLink :to="`/seller/products/${product.id}/edit`">
              <BaseButton variant="secondary" size="sm">
                <Pencil class="w-3.5 h-3.5" />
                Edit
              </BaseButton>
            </RouterLink>
            <BaseButton variant="outline" size="sm" @click="deleteTarget = product">
              <Trash2 class="w-3.5 h-3.5 text-danger" />
            </BaseButton>
          </div>
        </article>
      </div>

      <EmptyState
        v-else
        :icon="Package"
        title="No products added yet"
        description="Add your first product so neighbors can discover and order from your store."
      >
        <template #action>
          <RouterLink to="/seller/products/new">
            <BaseButton variant="primary" size="sm">Add Product</BaseButton>
          </RouterLink>
        </template>
      </EmptyState>

      <ConfirmDialog
        :open="Boolean(deleteTarget)"
        title="Delete Product?"
        :description="`Delete ${deleteTarget?.name || 'this product'} from your active catalog? Historical orders remain preserved.`"
        confirm-label="Delete"
        confirm-variant="danger"
        :loading="deleting"
        @close="deleteTarget = null"
        @confirm="confirmDelete"
      />
    </div>
  </SellerLayout>
</template>
