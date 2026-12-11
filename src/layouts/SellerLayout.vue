<script setup>
import { ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import {
  BarChart3,
  Bell,
  Box,
  ClipboardList,
  LayoutGrid,
  Menu,
  Package,
  Star,
  Store,
  Truck,
  X,
} from 'lucide-vue-next'
import BaseButton from '../components/BaseButton.vue'
import officialLogo from '../assets/official-logo.png'
import { useAuthStore } from '../stores/auth'
import { useNotificationsStore } from '../stores/notifications'

const route = useRoute()
const auth = useAuthStore()
const notificationsStore = useNotificationsStore()
const mobileMenuOpen = ref(false)

const navItems = [
  { to: '/seller/dashboard', label: 'Dashboard', icon: LayoutGrid },
  { to: '/seller/orders', label: 'Orders', icon: ClipboardList },
  { to: '/seller/products', label: 'Products', icon: Package },
  { to: '/seller/inventory', label: 'Inventory', icon: Box },
  { to: '/seller/delivery', label: 'Delivery', icon: Truck },
  { to: '/seller/reports', label: 'Sales Report', icon: BarChart3 },
  { to: '/seller/ratings', label: 'Product Ratings', icon: Star },
  { to: '/seller/store', label: 'My Store', icon: Store },
  { to: '/seller/notifications', label: 'Notifications', icon: Bell },
]

function isActive(path) {
  return route.path === path || route.path.startsWith(`${path}/`)
}
</script>

<template>
  <div class="min-h-screen bg-bg-app flex flex-col lg:flex-row pb-16 lg:pb-0">
    <!-- Desktop Sidebar -->
    <aside class="hidden lg:flex w-58 bg-white border-r border-border-subtle px-4.5 py-6 flex-col gap-1.5 shrink-0">
      <RouterLink to="/seller/dashboard" class="mb-2">
        <img :src="officialLogo" alt="WiraWarga" class="w-29 h-auto object-contain" />
      </RouterLink>

      <p class="text-[10px] font-bold tracking-wider text-text-secondary uppercase px-2 mb-1">
        SELLER WORKSPACE
      </p>

      <RouterLink
        v-for="item in navItems"
        :key="item.to"
        :to="item.to"
        :class="[
          'flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[12px] font-medium transition-colors',
          isActive(item.to)
            ? 'bg-light-teal text-teal font-semibold'
            : 'text-charcoal hover:bg-bg-app',
        ]"
      >
        <component :is="item.icon" class="w-4.5 h-4.5 shrink-0" />
        <span class="flex-1 truncate">{{ item.label }}</span>
        <span
          v-if="item.to === '/seller/notifications' && notificationsStore.unreadCount > 0"
          class="px-1.5 py-0.5 rounded-full bg-danger text-white text-[10px] font-bold"
        >
          {{ notificationsStore.unreadCount }}
        </span>
      </RouterLink>

      <div class="mt-auto pt-4 flex flex-col gap-2">
        <div class="bg-light-teal rounded-[10px] p-3">
          <p class="text-[12px] font-semibold text-charcoal truncate">
            {{ auth.store?.store_name || 'Your Store' }}
          </p>
          <p class="text-[11px] text-text-secondary truncate">
            {{ [auth.store?.district, auth.store?.city].filter(Boolean).join(', ') || 'Location pending' }}
          </p>
        </div>

        <RouterLink to="/">
          <BaseButton variant="outline" size="sm" full-width centered>
            View Marketplace
          </BaseButton>
        </RouterLink>
      </div>
    </aside>

    <!-- Main Column -->
    <div class="flex-1 flex flex-col min-w-0">
      <!-- Top Bar -->
      <header class="bg-white border-b border-border-subtle px-4 lg:px-8 py-3.5 flex items-center justify-between gap-4 sticky top-0 z-20">
        <div class="flex items-center gap-3 min-w-0">
          <button
            type="button"
            class="lg:hidden p-1.5 rounded-lg border border-border-subtle text-charcoal"
            aria-label="Open seller menu"
            @click="mobileMenuOpen = true"
          >
            <Menu class="w-5 h-5" />
          </button>
          <RouterLink to="/seller/dashboard" class="lg:hidden shrink-0">
            <img :src="officialLogo" alt="WiraWarga" class="h-8 w-auto object-contain" />
          </RouterLink>
          <p class="text-[13px] text-text-secondary truncate">
            <span class="font-semibold text-teal lg:text-text-secondary">Seller Workspace</span>
            <span class="hidden sm:inline"> / {{ auth.store?.store_name || 'Store' }}</span>
          </p>
        </div>

        <div class="flex items-center gap-3 shrink-0">
          <RouterLink to="/seller/notifications" class="hidden sm:inline-block">
            <BaseButton variant="outline" size="sm">
              Notifications
              <span v-if="notificationsStore.unreadCount > 0" class="text-danger">
                ({{ notificationsStore.unreadCount }})
              </span>
            </BaseButton>
          </RouterLink>
          <RouterLink to="/seller/notifications" class="sm:hidden relative text-charcoal">
            <Bell class="w-5 h-5" />
            <span
              v-if="notificationsStore.unreadCount > 0"
              class="absolute -top-1 -right-1.5 w-4 h-4 rounded-full bg-danger text-white text-[9px] font-bold flex items-center justify-center"
            >
              {{ notificationsStore.unreadCount }}
            </span>
          </RouterLink>
          <RouterLink to="/profile" class="hidden sm:inline-block">
            <BaseButton variant="outline" size="sm">My Account</BaseButton>
          </RouterLink>
        </div>
      </header>

      <!-- Workspace Content -->
      <main class="flex-1 p-4 sm:p-6 lg:p-8 max-w-310 w-full">
        <slot />
      </main>
    </div>

    <!-- Mobile More Drawer -->
    <Teleport to="body">
      <div
        v-if="mobileMenuOpen"
        class="fixed inset-0 z-50 bg-charcoal/40 lg:hidden flex"
        @click.self="mobileMenuOpen = false"
      >
        <div class="w-70 bg-white h-full p-5 flex flex-col gap-2 overflow-y-auto">
          <div class="flex items-center justify-between mb-3">
            <p class="text-[16px] font-bold text-charcoal">Seller Workspace</p>
            <button
              type="button"
              class="p-1.5 rounded-lg border border-border-subtle"
              @click="mobileMenuOpen = false"
            >
              <X class="w-4 h-4" />
            </button>
          </div>
          <RouterLink
            v-for="item in navItems"
            :key="item.to"
            :to="item.to"
            :class="[
              'flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-[13px] font-medium',
              isActive(item.to) ? 'bg-light-teal text-teal font-semibold' : 'text-charcoal',
            ]"
            @click="mobileMenuOpen = false"
          >
            <component :is="item.icon" class="w-4 h-4" />
            <span>{{ item.label }}</span>
          </RouterLink>
          <div class="mt-4 pt-4 border-t border-border-subtle flex flex-col gap-2">
            <RouterLink to="/profile" @click="mobileMenuOpen = false">
              <BaseButton variant="outline" size="sm" full-width centered>My Account</BaseButton>
            </RouterLink>
            <RouterLink to="/" @click="mobileMenuOpen = false">
              <BaseButton variant="secondary" size="sm" full-width centered>View Marketplace</BaseButton>
            </RouterLink>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Seller Mobile Bottom Navigation -->
    <nav
      aria-label="Seller mobile navigation"
      class="lg:hidden fixed bottom-0 inset-x-0 bg-white border-t border-border-subtle z-40 grid grid-cols-5 h-16"
    >
      <RouterLink
        to="/seller/dashboard"
        :class="[
          'flex flex-col items-center justify-center gap-1 text-[10px] font-medium',
          isActive('/seller/dashboard') ? 'text-teal' : 'text-text-secondary',
        ]"
      >
        <LayoutGrid class="w-5 h-5" />
        <span>Dashboard</span>
      </RouterLink>
      <RouterLink
        to="/seller/orders"
        :class="[
          'flex flex-col items-center justify-center gap-1 text-[10px] font-medium',
          isActive('/seller/orders') ? 'text-teal' : 'text-text-secondary',
        ]"
      >
        <ClipboardList class="w-5 h-5" />
        <span>Orders</span>
      </RouterLink>
      <RouterLink
        to="/seller/products"
        :class="[
          'flex flex-col items-center justify-center gap-1 text-[10px] font-medium',
          isActive('/seller/products') ? 'text-teal' : 'text-text-secondary',
        ]"
      >
        <Package class="w-5 h-5" />
        <span>Products</span>
      </RouterLink>
      <RouterLink
        to="/seller/reports"
        :class="[
          'flex flex-col items-center justify-center gap-1 text-[10px] font-medium',
          isActive('/seller/reports') ? 'text-teal' : 'text-text-secondary',
        ]"
      >
        <BarChart3 class="w-5 h-5" />
        <span>Reports</span>
      </RouterLink>
      <button
        type="button"
        class="flex flex-col items-center justify-center gap-1 text-[10px] font-medium text-text-secondary bg-transparent border-0"
        @click="mobileMenuOpen = true"
      >
        <Menu class="w-5 h-5" />
        <span>More</span>
      </button>
    </nav>
  </div>
</template>
