<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { Heart, Package } from 'lucide-vue-next'
import { formatIDR } from '../../utils/currency'

const props = defineProps({
  product: {
    type: Object,
    required: true,
  },
  wishlisted: {
    type: Boolean,
    default: false,
  },
  showWishlist: {
    type: Boolean,
    default: true,
  },
})

const emit = defineEmits(['toggle-wishlist'])

const availableStock = computed(() => {
  if (props.product.available_stock !== undefined && props.product.available_stock !== null) {
    return Number(props.product.available_stock)
  }
  return Math.max(0, Number(props.product.stock_on_hand || 0) - Number(props.product.reserved_stock || 0))
})

const ratingText = computed(() => {
  const count = Number(props.product.rating_count || 0)
  if (count === 0) return 'No ratings yet'
  return `★ ${Number(props.product.average_rating || 0).toFixed(1)} (${count} ${count === 1 ? 'rating' : 'ratings'})`
})
</script>

<template>
  <article
    class="bg-white border border-[#e2e8ea] rounded-[14px] overflow-hidden flex flex-col justify-between transition-colors hover:border-[#007b93]/50 relative group"
  >
    <button
      v-if="showWishlist"
      type="button"
      :aria-label="wishlisted ? 'Remove from wishlist' : 'Add to wishlist'"
      class="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/95 border border-[#e2e8ea] flex items-center justify-center cursor-pointer hover:bg-[#edf5f6] transition-colors"
      @click.prevent.stop="emit('toggle-wishlist', product.id)"
    >
      <Heart
        :class="['w-4 h-4', wishlisted ? 'fill-[#dc2626] text-[#dc2626]' : 'text-[#68767b]']"
      />
    </button>

    <RouterLink :to="`/products/${product.slug}`" class="flex flex-col flex-1">
      <div class="h-[166px] w-full bg-[#edf5f6] overflow-hidden shrink-0 flex items-center justify-center">
        <img
          v-if="product.primaryImageUrl"
          :src="product.primaryImageUrl"
          :alt="product.name"
          class="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
        />
        <Package v-else class="w-10 h-10 text-[#98a5a9]" />
      </div>

      <div class="p-[16px] flex flex-col gap-[7px] leading-[1.45] flex-1">
        <h3 class="text-[14px] font-semibold text-[#2e3539] line-clamp-2">
          {{ product.name }}
        </h3>
        <p class="text-[11px] text-[#68767b] truncate">
          {{ product.seller_stores?.store_name || 'Local Store' }}
        </p>
        <p class="text-[18px] font-bold text-[#007b93] mt-auto">
          {{ formatIDR(product.price) }}
        </p>
        <p
          :class="[
            'text-[12px] font-medium',
            Number(product.rating_count || 0) > 0 ? 'text-[#df8200]' : 'text-[#98a5a9]',
          ]"
        >
          {{ ratingText }}
        </p>
        <p
          :class="[
            'text-[11px] font-medium',
            availableStock > 0 ? 'text-[#16845b]' : 'text-[#dc2626]',
          ]"
        >
          {{ availableStock > 0 ? `${availableStock} available` : 'Out of Stock' }}
        </p>
      </div>
    </RouterLink>
  </article>
</template>
