<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { toast } from 'vue-sonner'
import { Heart, ShoppingCart, Trash2 } from 'lucide-vue-next'
import ConsumerLayout from '../../layouts/ConsumerLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import ConfirmDialog from '../../components/common/ConfirmDialog.vue'
import EmptyState from '../../components/common/EmptyState.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import { catalogService } from '../../services/catalog.service'
import { useAuthStore } from '../../stores/auth'
import { useCartStore } from '../../stores/cart'
import { formatIDR } from '../../utils/currency'
import { normalizeSupabaseError } from '../../utils/errors'

const auth = useAuthStore()
const cartStore = useCartStore()

const loading = ref(true)
const items = ref([])
const removeTarget = ref(null)
const removing = ref(false)

async function loadWishlist() {
  if (!auth.userId) return
  loading.value = true
  try {
    items.value = await catalogService.listWishlistProducts(auth.userId)
  } catch (err) {
    toast.error(normalizeSupabaseError(err, 'Unable to load wishlist.'))
  } finally {
    loading.value = false
  }
}

async function confirmRemove() {
  if (!removeTarget.value) return
  removing.value = true
  try {
    await cartStore.toggleWishlist(removeTarget.value.id)
    items.value = items.value.filter((i) => i.id !== removeTarget.value.id)
    removeTarget.value = null
    toast.success('Removed from wishlist.')
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  } finally {
    removing.value = false
  }
}

async function moveToCart(product) {
  try {
    await cartStore.addItem(product.store_id, product.id, 1)
    toast.success('Added to your shopping cart.')
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  }
}

onMounted(loadWishlist)
</script>

<template>
  <ConsumerLayout>
    <div class="max-w-[1328px] mx-auto px-4 sm:px-6 lg:px-[56px] py-6 lg:py-10 flex flex-col gap-6">
      <div>
        <h1 class="text-[28px] lg:text-[32px] font-bold text-[#2e3539]">My Wishlist</h1>
        <p class="text-[14px] text-[#68767b]">Saved products from your neighborhood stores.</p>
      </div>

      <LoadingSkeleton v-if="loading" :rows="4" />

      <div v-else-if="items.length" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div
          v-for="item in items"
          :key="item.id"
          class="bg-white border border-[#e2e8ea] rounded-[14px] overflow-hidden flex flex-col justify-between"
        >
          <RouterLink :to="`/products/${item.slug}`" class="block">
            <div class="h-[166px] bg-[#edf5f6] overflow-hidden flex items-center justify-center">
              <img
                v-if="item.primaryImageUrl"
                :src="item.primaryImageUrl"
                :alt="item.name"
                class="w-full h-full object-cover"
              />
            </div>
            <div class="p-4 flex flex-col gap-1.5">
              <h3 class="text-[14px] font-semibold text-[#2e3539]">{{ item.name }}</h3>
              <p class="text-[11px] text-[#68767b]">{{ item.seller_stores?.store_name }}</p>
              <p class="text-[18px] font-bold text-[#007b93]">{{ formatIDR(item.price) }}</p>
            </div>
          </RouterLink>
          <div class="px-4 pb-4 flex items-center gap-2">
            <BaseButton
              variant="primary"
              size="sm"
              class="flex-1 justify-center"
              :disabled="item.available_stock <= 0 || item.status !== 'active'"
              @click="moveToCart(item)"
            >
              <ShoppingCart class="w-3.5 h-3.5" />
              {{ item.available_stock > 0 ? 'Add to Cart' : 'Out of Stock' }}
            </BaseButton>
            <BaseButton variant="outline" size="sm" @click="removeTarget = item">
              <Trash2 class="w-3.5 h-3.5 text-[#dc2626]" />
            </BaseButton>
          </div>
        </div>
      </div>

      <EmptyState
        v-else
        :icon="Heart"
        title="Your wishlist is empty"
        description="Save local groceries and meals you want to order later."
      >
        <template #action>
          <RouterLink to="/explore">
            <BaseButton variant="primary" size="sm">Explore Products</BaseButton>
          </RouterLink>
        </template>
      </EmptyState>

      <ConfirmDialog
        :open="Boolean(removeTarget)"
        title="Remove from Wishlist?"
        :description="`Remove ${removeTarget?.name || 'this item'} from your saved wishlist?`"
        confirm-label="Remove"
        confirm-variant="danger"
        :loading="removing"
        @close="removeTarget = null"
        @confirm="confirmRemove"
      />
    </div>
  </ConsumerLayout>
</template>
