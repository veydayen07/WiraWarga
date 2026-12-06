import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { cartService } from '../services/cart.service'
import { catalogService } from '../services/catalog.service'
import { useAuthStore } from './auth'

export const useCartStore = defineStore('cart', () => {
  const carts = ref([])
  const wishlistIds = ref([])
  const loading = ref(false)

  const totalItems = computed(() =>
    carts.value.reduce(
      (sum, cart) => sum + cart.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
      0,
    ),
  )

  const wishlistCount = computed(() => wishlistIds.value.length)

  function isWishlisted(productId) {
    return wishlistIds.value.includes(productId)
  }

  async function fetchAll() {
    const auth = useAuthStore()
    if (!auth.userId) {
      carts.value = []
      wishlistIds.value = []
      return
    }
    loading.value = true
    try {
      const [loadedCarts, loadedWishlist] = await Promise.all([
        cartService.listActiveCarts(auth.userId),
        catalogService.listWishlistIds(auth.userId),
      ])
      carts.value = loadedCarts
      wishlistIds.value = loadedWishlist
    } finally {
      loading.value = false
    }
  }

  async function addItem(storeId, productId, quantity = 1) {
    const auth = useAuthStore()
    if (!auth.userId) throw new Error('Authentication required')
    await cartService.addToCart(auth.userId, storeId, productId, quantity)
    carts.value = await cartService.listActiveCarts(auth.userId)
  }

  async function updateQuantity(cartItemId, quantity) {
    const auth = useAuthStore()
    await cartService.updateCartItemQuantity(cartItemId, quantity)
    if (auth.userId) {
      carts.value = await cartService.listActiveCarts(auth.userId)
    }
  }

  async function removeItem(cartItemId) {
    const auth = useAuthStore()
    await cartService.removeCartItem(cartItemId)
    if (auth.userId) {
      carts.value = await cartService.listActiveCarts(auth.userId)
    }
  }

  async function toggleWishlist(productId) {
    const auth = useAuthStore()
    if (!auth.userId) throw new Error('Authentication required')
    const current = isWishlisted(productId)
    const nextState = await catalogService.toggleWishlist(auth.userId, productId, current)
    if (nextState) {
      wishlistIds.value = [...new Set([...wishlistIds.value, productId])]
    } else {
      wishlistIds.value = wishlistIds.value.filter((id) => id !== productId)
    }
    return nextState
  }

  function reset() {
    carts.value = []
    wishlistIds.value = []
  }

  return {
    carts,
    wishlistIds,
    loading,
    totalItems,
    wishlistCount,
    isWishlisted,
    fetchAll,
    addItem,
    updateQuantity,
    removeItem,
    toggleWishlist,
    reset,
  }
})
