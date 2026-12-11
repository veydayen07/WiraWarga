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
    class="bg-white border border-border-subtle rounded-[14px] overflow-hidden flex flex-col justify-between transition-colors hover:border-teal/50 relative group"
  >
    <button
      v-if="showWishlist"
      type="button"
      :aria-label="wishlisted ? 'Remove from wishlist' : 'Add to wishlist'"
      class="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/95 border border-border-subtle flex items-center justify-center cursor-pointer hover:bg-light-teal transition-colors"
      @click.prevent.stop="emit('toggle-wishlist', product.id)"
    >
      <Heart
        :class="['w-4 h-4', wishlisted ? 'fill-danger text-danger' : 'text-text-secondary']"
      />
    </button>

    <RouterLink :to="`/products/${product.slug}`" class="flex flex-col flex-1">
      <div class="h-41.5 w-full bg-light-teal overflow-hidden shrink-0 flex items-center justify-center">
        <img
          v-if="product.primaryImageUrl"
          :src="product.primaryImageUrl"
          :alt="product.name"
          class="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
        />
        <Package v-else class="w-10 h-10 text-text-muted" />
      </div>

      <div class="p-4 flex flex-col gap-1.75 leading-[1.45] flex-1">
        <h3 class="text-[14px] font-semibold text-charcoal line-clamp-2">
          {{ product.name }}
        </h3>
        <p class="text-[11px] text-text-secondary truncate">
          {{ product.seller_stores?.store_name || 'Local Store' }}
        </p>
        <p class="text-[18px] font-bold text-teal mt-auto">
          {{ formatIDR(product.price) }}
        </p>
        <p
          :class="[
            'text-[12px] font-medium',
            Number(product.rating_count || 0) > 0 ? 'text-golden-orange' : 'text-text-muted',
          ]"
        >
          {{ ratingText }}
        </p>
        <p
          :class="[
            'text-[11px] font-medium',
            availableStock > 0 ? 'text-success' : 'text-danger',
          ]"
        >
          {{ availableStock > 0 ? `${availableStock} available` : 'Out of Stock' }}
        </p>
      </div>
    </RouterLink>
  </article>
</template>
