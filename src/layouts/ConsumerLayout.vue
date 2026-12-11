<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import {
  Bell,
  Heart,
  Home,
  LayoutGrid,
  MapPin,
  Package,
  Search,
  ShoppingCart,
  User,
} from 'lucide-vue-next'
import BaseButton from '../components/BaseButton.vue'
import officialLogo from '../assets/official-logo.png'
import { useAuthStore } from '../stores/auth'
import { useCartStore } from '../stores/cart'
import { useNotificationsStore } from '../stores/notifications'
import { addressService } from '../services/address.service'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const cartStore = useCartStore()
const notificationsStore = useNotificationsStore()

const searchQuery = ref(typeof route.query.q === 'string' ? route.query.q : '')
const defaultAddressLabel = ref('Set delivery address')

watch(
  () => route.query.q,
  (val) => {
    searchQuery.value = typeof val === 'string' ? val : ''
  },
)

async function loadHeaderContext() {
  if (!auth.userId) {
    defaultAddressLabel.value = 'Set delivery address'
    return
  }
  await Promise.all([
    cartStore.fetchAll().catch(() => {}),
    notificationsStore.fetchNotifications().catch(() => {}),
    addressService
      .listAddresses(auth.userId)
      .then((list) => {
        const def = list.find((a) => a.is_default) || list[0]
        if (def) {
          defaultAddressLabel.value = [def.district, def.city].filter(Boolean).join(', ') || def.label
        } else {
          defaultAddressLabel.value = 'Set delivery address'
        }
      })
      .catch(() => {}),
  ])
}

onMounted(loadHeaderContext)
watch(() => auth.userId, loadHeaderContext)

function submitSearch() {
  const q = searchQuery.value.trim()
  router.push({
    path: '/explore',
    query: q ? { q } : {},
  })
}

const navLinks = [
  { to: '/', label: 'Home', match: (p) => p === '/' },
  { to: '/explore', label: 'Explore', match: (p) => p.startsWith('/explore') },
  { to: '/categories', label: 'Categories', match: (p) => p.startsWith('/categories') },
  { to: '/wishlist', label: 'Wishlist', match: (p) => p.startsWith('/wishlist') },
  { to: '/orders', label: 'My Orders', match: (p) => p.startsWith('/orders') },
]

const sellerAction = computed(() =>
  auth.isSeller
    ? { to: '/seller/dashboard', label: 'Seller Dashboard' }
    : { to: '/seller/register', label: 'Start Selling' },
)
</script>

<template>
  <div class="min-h-screen flex flex-col bg-bg-app pb-16 lg:pb-0">
    <!-- Top Header -->
    <header class="bg-white border-b border-border-subtle sticky top-0 z-30">
      <!-- Utility bar -->
      <div class="bg-light-teal px-4 lg:px-14 py-2 flex items-center justify-between text-[11px] sm:text-[12px]">
        <p class="font-medium text-teal">Dekat, Hemat, Bersahabat.</p>
        <p class="text-text-secondary hidden sm:block">Seller-managed delivery &nbsp;•&nbsp; Cash on Delivery</p>
      </div>

      <!-- Main header -->
      <div class="px-4 lg:px-14 py-3 lg:py-3.5 flex flex-wrap lg:flex-nowrap items-center gap-3 lg:gap-6">
        <RouterLink to="/" class="shrink-0">
          <img :src="officialLogo" alt="WiraWarga" class="h-11.5 lg:h-17 w-auto object-contain" />
        </RouterLink>

        <RouterLink
          :to="auth.isAuthenticated ? '/addresses' : '/sign-in'"
          class="hidden md:flex items-center gap-2 w-52.5 shrink-0 text-left hover:bg-bg-app p-2 rounded-[10px] transition-colors"
        >
          <MapPin class="w-5 h-5 text-teal shrink-0" />
          <div class="min-w-0">
            <p class="text-[11px] text-text-secondary leading-tight">Deliver to</p>
            <p class="text-[13px] font-semibold text-charcoal truncate">
              {{ defaultAddressLabel }}
            </p>
          </div>
        </RouterLink>

        <!-- Search bar -->
        <form
          class="order-last lg:order-none w-full lg:flex-1 flex items-center gap-3 bg-bg-app border border-border-subtle rounded-[10px] px-3.5 py-2.5 focus-within:border-teal transition-colors"
          @submit.prevent="submitSearch"
        >
          <Search class="w-4 h-4 text-text-secondary shrink-0" />
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Search local products, stores…"
            aria-label="Search local products and stores"
            class="w-full bg-transparent text-[14px] text-charcoal placeholder:text-text-secondary focus:outline-none"
          />
        </form>

        <!-- Action icons -->
        <div class="ml-auto flex items-center gap-4 shrink-0">
          <RouterLink
            to="/wishlist"
            aria-label="Wishlist"
            class="relative text-charcoal hover:text-teal transition-colors"
          >
            <Heart class="w-5.5 h-5.5" />
            <span
              v-if="cartStore.wishlistCount > 0"
              class="absolute -top-1.5 -right-2 min-w-4.25 h-4.25 px-1 rounded-full bg-golden-orange text-white text-[10px] font-bold flex items-center justify-center"
            >
              {{ cartStore.wishlistCount }}
            </span>
          </RouterLink>

          <RouterLink
            to="/notifications"
            aria-label="Notifications"
            class="relative text-charcoal hover:text-teal transition-colors"
          >
            <Bell class="w-5.5 h-5.5" />
            <span
              v-if="notificationsStore.unreadCount > 0"
              class="absolute -top-1.5 -right-2 min-w-4.25 h-4.25 px-1 rounded-full bg-danger text-white text-[10px] font-bold flex items-center justify-center"
            >
              {{ notificationsStore.unreadCount }}
            </span>
          </RouterLink>

          <RouterLink
            to="/cart"
            aria-label="Shopping Cart"
            class="relative text-charcoal hover:text-teal transition-colors"
          >
            <ShoppingCart class="w-5.5 h-5.5" />
            <span
              v-if="cartStore.totalItems > 0"
              class="absolute -top-1.5 -right-2 min-w-4.25 h-4.25 px-1 rounded-full bg-teal text-white text-[10px] font-bold flex items-center justify-center"
            >
              {{ cartStore.totalItems }}
            </span>
          </RouterLink>

          <RouterLink v-if="auth.isAuthenticated" to="/profile" class="hidden sm:inline-block">
            <BaseButton variant="outline" size="sm">My Profile</BaseButton>
          </RouterLink>
          <RouterLink v-else to="/sign-in">
            <BaseButton variant="outline" size="sm">Sign In</BaseButton>
          </RouterLink>
        </div>
      </div>

      <!-- Secondary Navigation Row (Desktop) -->
      <nav
        aria-label="Main navigation"
        class="hidden lg:flex items-center gap-7.5 px-14 py-2.5 border-t border-border-subtle/60"
      >
        <RouterLink
          v-for="link in navLinks"
          :key="link.to"
          :to="link.to"
          :class="[
            'text-[13px] font-semibold transition-colors',
            link.match(route.path) ? 'text-teal' : 'text-text-secondary hover:text-charcoal',
          ]"
        >
          {{ link.label }}
        </RouterLink>

        <p class="flex-1 text-[12px] text-teal">Fresh finds. Familiar neighbors.</p>

        <div class="flex items-center gap-3">
          <RouterLink v-if="auth.isAdmin" to="/admin/dashboard">
            <BaseButton variant="outline" size="sm">Admin Workspace</BaseButton>
          </RouterLink>
          <RouterLink :to="sellerAction.to">
            <BaseButton variant="secondary" size="sm">{{ sellerAction.label }}</BaseButton>
          </RouterLink>
        </div>
      </nav>
    </header>

    <!-- Page Content -->
    <div class="flex-1 w-full">
      <slot />
    </div>

    <!-- Footer -->
    <footer class="bg-light-teal px-6 lg:px-14 py-10 border-t border-border-subtle">
      <div class="max-w-332 mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        <div class="flex flex-col gap-3">
          <img :src="officialLogo" alt="WiraWarga" class="w-30 h-auto object-contain" />
          <p class="text-[16px] font-semibold text-charcoal">Your neighborhood, connected.</p>
          <p class="text-[13px] text-text-secondary">Everyday essentials from people nearby.</p>
        </div>

        <div class="flex flex-col gap-3">
          <p class="text-[14px] font-semibold text-charcoal">Discover</p>
          <RouterLink to="/explore" class="text-[12px] text-text-secondary hover:text-teal">
            Explore Products
          </RouterLink>
          <RouterLink to="/categories" class="text-[12px] text-text-secondary hover:text-teal">
            Categories
          </RouterLink>
          <RouterLink to="/explore?sort=highest_rated" class="text-[12px] text-text-secondary hover:text-teal">
            Top Rated Products
          </RouterLink>
        </div>

        <div class="flex flex-col gap-3">
          <p class="text-[14px] font-semibold text-charcoal">Your account</p>
          <RouterLink to="/orders" class="text-[12px] text-text-secondary hover:text-teal">
            My Orders
          </RouterLink>
          <RouterLink to="/wishlist" class="text-[12px] text-text-secondary hover:text-teal">
            Wishlist
          </RouterLink>
          <RouterLink :to="sellerAction.to" class="text-[12px] text-text-secondary hover:text-teal">
            {{ sellerAction.label }}
          </RouterLink>
        </div>

        <div class="flex flex-col gap-3">
          <p class="text-[14px] font-semibold text-charcoal">WiraWarga</p>
          <RouterLink to="/addresses" class="text-[12px] text-text-secondary hover:text-teal">
            Delivery Addresses
          </RouterLink>
          <RouterLink to="/notifications" class="text-[12px] text-text-secondary hover:text-teal">
            Notifications
          </RouterLink>
          <p class="text-[12px] text-text-secondary">© 2026 WiraWarga</p>
        </div>
      </div>
    </footer>

    <!-- Consumer Mobile Bottom Navigation (390px / < lg) -->
    <nav
      aria-label="Mobile navigation"
      class="lg:hidden fixed bottom-0 inset-x-0 bg-white border-t border-border-subtle z-40 grid grid-cols-5 h-16"
    >
      <RouterLink
        to="/"
        :class="[
          'flex flex-col items-center justify-center gap-1 text-[10px] font-medium',
          route.path === '/' ? 'text-teal' : 'text-text-secondary',
        ]"
      >
        <Home class="w-5 h-5" />
        <span>Home</span>
      </RouterLink>
      <RouterLink
        to="/categories"
        :class="[
          'flex flex-col items-center justify-center gap-1 text-[10px] font-medium',
          route.path.startsWith('/categories') ? 'text-teal' : 'text-text-secondary',
        ]"
      >
        <LayoutGrid class="w-5 h-5" />
        <span>Categories</span>
      </RouterLink>
      <RouterLink
        to="/wishlist"
        :class="[
          'flex flex-col items-center justify-center gap-1 text-[10px] font-medium',
          route.path.startsWith('/wishlist') ? 'text-teal' : 'text-text-secondary',
        ]"
      >
        <Heart class="w-5 h-5" />
        <span>Wishlist</span>
      </RouterLink>
      <RouterLink
        to="/orders"
        :class="[
          'flex flex-col items-center justify-center gap-1 text-[10px] font-medium',
          route.path.startsWith('/orders') ? 'text-teal' : 'text-text-secondary',
        ]"
      >
        <Package class="w-5 h-5" />
        <span>Orders</span>
      </RouterLink>
      <RouterLink
        :to="auth.isAuthenticated ? '/profile' : '/sign-in'"
        :class="[
          'flex flex-col items-center justify-center gap-1 text-[10px] font-medium',
          route.path.startsWith('/profile') || route.path === '/sign-in' ? 'text-teal' : 'text-text-secondary',
        ]"
      >
        <User class="w-5 h-5" />
        <span>Profile</span>
      </RouterLink>
    </nav>
  </div>
</template>
