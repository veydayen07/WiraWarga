<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { toast } from 'vue-sonner'
import { Minus, Package, Plus, ShoppingCart, Store, Trash2 } from 'lucide-vue-next'
import ConsumerLayout from '../../layouts/ConsumerLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import ConfirmDialog from '../../components/common/ConfirmDialog.vue'
import EmptyState from '../../components/common/EmptyState.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import { useCartStore } from '../../stores/cart'
import { formatIDR } from '../../utils/currency'
import { normalizeSupabaseError } from '../../utils/errors'

const cartStore = useCartStore()
const removeTarget = ref(null)
const busy = ref(false)

onMounted(() => {
  cartStore.fetchAll().catch((err) => toast.error(normalizeSupabaseError(err)))
})

async function changeQty(item, nextQty) {
  if (nextQty <= 0) {
    removeTarget.value = item
    return
  }
  const available = Number(item.product?.available_stock ?? 0)
  if (nextQty > available) {
    toast.error(`Only ${available} units are currently available.`)
    return
  }
  try {
    await cartStore.updateQuantity(item.id, nextQty)
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  }
}

async function confirmRemove() {
  if (!removeTarget.value) return
  busy.value = true
  try {
    await cartStore.removeItem(removeTarget.value.id)
    removeTarget.value = null
    toast.success('Item removed from cart.')
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <ConsumerLayout>
    <div class="max-w-[1328px] mx-auto px-4 sm:px-6 lg:px-[56px] py-6 lg:py-10 flex flex-col gap-6">
      <div>
        <h1 class="text-[28px] lg:text-[32px] font-bold text-[#2e3539]">Shopping Cart</h1>
        <p class="text-[14px] text-[#68767b]">
          Each checkout transaction belongs to one Seller store and is delivered by the Seller with Cash on Delivery.
        </p>
      </div>

      <LoadingSkeleton v-if="cartStore.loading" variant="list" :rows="3" />

      <div v-else-if="cartStore.carts.length" class="flex flex-col gap-6">
        <section
          v-for="cart in cartStore.carts"
          :key="cart.id"
          class="bg-white border border-[#e2e8ea] rounded-[16px] overflow-hidden"
        >
          <!-- Store Header -->
          <div class="bg-[#edf5f6]/60 px-6 py-4 border-b border-[#e2e8ea] flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-2.5">
              <Store class="w-5 h-5 text-[#007b93]" />
              <div>
                <RouterLink
                  :to="`/stores/${cart.seller_stores?.slug}`"
                  class="text-[15px] font-bold text-[#2e3539] hover:text-[#007b93]"
                >
                  {{ cart.seller_stores?.store_name }}
                </RouterLink>
                <p class="text-[12px] text-[#68767b]">
                  Free delivery within {{ cart.seller_stores?.free_delivery_radius_km ?? 0 }} km · Max {{ cart.seller_stores?.max_delivery_radius_km ?? '—' }} km
                </p>
              </div>
            </div>
            <span class="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white border border-[#e2e8ea] text-[#007b93]">
              Single-store checkout · COD
            </span>
          </div>

          <!-- Items -->
          <div class="divide-y divide-[#e2e8ea]">
            <div
              v-for="item in cart.items"
              :key="item.id"
              class="p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center gap-4"
            >
              <div class="w-20 h-20 rounded-[12px] bg-[#edf5f6] overflow-hidden shrink-0 flex items-center justify-center">
                <img
                  v-if="item.product?.primaryImageUrl"
                  :src="item.product.primaryImageUrl"
                  :alt="item.product?.name"
                  class="w-full h-full object-cover"
                />
                <Package v-else class="w-7 h-7 text-[#98a5a9]" />
              </div>

              <div class="flex-1 min-w-0">
                <RouterLink
                  :to="`/products/${item.product?.slug}`"
                  class="text-[15px] font-semibold text-[#2e3539] hover:text-[#007b93]"
                >
                  {{ item.product?.name }}
                </RouterLink>
                <p class="text-[13px] font-bold text-[#007b93] mt-0.5">
                  {{ formatIDR(item.product?.price) }}
                </p>
                <p class="text-[11px] text-[#68767b] mt-0.5">
                  {{ item.product?.available_stock ?? 0 }} available
                </p>
              </div>

              <div class="flex items-center justify-between sm:justify-end gap-4">
                <div class="inline-flex items-center border border-[#e2e8ea] rounded-[10px] bg-[#f8fafa]">
                  <button
                    type="button"
                    class="p-2.5 bg-transparent border-0 cursor-pointer text-[#2e3539]"
                    @click="changeQty(item, item.quantity - 1)"
                  >
                    <Minus class="w-3.5 h-3.5" />
                  </button>
                  <span class="px-3 text-[13px] font-semibold text-[#2e3539]">{{ item.quantity }}</span>
                  <button
                    type="button"
                    class="p-2.5 bg-transparent border-0 cursor-pointer text-[#2e3539]"
                    @click="changeQty(item, item.quantity + 1)"
                  >
                    <Plus class="w-3.5 h-3.5" />
                  </button>
                </div>

                <p class="text-[15px] font-bold text-[#2e3539] min-w-[96px] text-right">
                  {{ formatIDR(Number(item.product?.price || 0) * item.quantity) }}
                </p>

                <button
                  type="button"
                  aria-label="Remove item"
                  class="p-2 text-[#68767b] hover:text-[#dc2626] bg-transparent border-0 cursor-pointer"
                  @click="removeTarget = item"
                >
                  <Trash2 class="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <!-- Cart Footer -->
          <div class="px-6 py-4 bg-[#f8fafa] border-t border-[#e2e8ea] flex flex-wrap items-center justify-between gap-4">
            <div>
              <p class="text-[12px] text-[#68767b]">Product subtotal (delivery fee calculated at checkout)</p>
              <p class="text-[20px] font-bold text-[#007b93]">{{ formatIDR(cart.subtotal) }}</p>
            </div>
            <RouterLink :to="`/checkout?cartId=${cart.id}`">
              <BaseButton variant="primary">Checkout {{ cart.seller_stores?.store_name }}</BaseButton>
            </RouterLink>
          </div>
        </section>
      </div>

      <EmptyState
        v-else
        :icon="ShoppingCart"
        title="Your shopping cart is empty"
        description="Browse local groceries and ready-to-eat meals to fill your cart."
      >
        <template #action>
          <RouterLink to="/explore">
            <BaseButton variant="primary" size="sm">Explore Products</BaseButton>
          </RouterLink>
        </template>
      </EmptyState>

      <ConfirmDialog
        :open="Boolean(removeTarget)"
        title="Remove Cart Item?"
        :description="`Remove ${removeTarget?.product?.name || 'this item'} from your cart?`"
        confirm-label="Remove"
        confirm-variant="danger"
        :loading="busy"
        @close="removeTarget = null"
        @confirm="confirmRemove"
      />
    </div>
  </ConsumerLayout>
</template>
