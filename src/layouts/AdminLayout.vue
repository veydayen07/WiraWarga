<script setup>
import { ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import {
  Activity,
  Bell,
  Box,
  ClipboardList,
  FolderKanban,
  LayoutGrid,
  Menu,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Store,
  Truck,
  Users,
  X,
} from 'lucide-vue-next'
import BaseButton from '../components/BaseButton.vue'
import officialLogo from '../assets/official-logo.png'
import { useNotificationsStore } from '../stores/notifications'

const route = useRoute()
const notificationsStore = useNotificationsStore()
const drawerOpen = ref(false)

const navItems = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutGrid },
  { to: '/admin/users', label: 'User Management', icon: Users },
  { to: '/admin/stores', label: 'Store Management', icon: Store },
  { to: '/admin/products', label: 'Product Monitoring', icon: Box },
  { to: '/admin/categories', label: 'Category Management', icon: FolderKanban },
  { to: '/admin/orders', label: 'Order Monitoring', icon: ClipboardList },
  { to: '/admin/deliveries', label: 'Delivery Monitoring', icon: Truck },
  { to: '/admin/reports', label: 'Reports & Complaints', icon: ShieldAlert },
  { to: '/admin/moderation', label: 'Moderation History', icon: ShieldCheck },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: Activity },
  { to: '/admin/settings', label: 'Platform Settings', icon: Settings },
]

function isActive(path) {
  return route.path === path || route.path.startsWith(`${path}/`)
}
</script>

<template>
  <div class="min-h-screen bg-bg-app flex flex-col lg:flex-row">
    <!-- Desktop Sidebar -->
    <aside class="hidden lg:flex w-58 bg-white border-r border-border-subtle px-4.5 py-6 flex-col gap-1.5 shrink-0">
      <RouterLink to="/admin/dashboard" class="mb-2">
        <img :src="officialLogo" alt="WiraWarga" class="w-29 h-auto object-contain" />
      </RouterLink>

      <p class="text-[10px] font-bold tracking-wider text-text-secondary uppercase px-2 mb-1">
        ADMIN WORKSPACE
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
        <span class="truncate">{{ item.label }}</span>
      </RouterLink>

      <div class="mt-auto pt-4 flex flex-col gap-2">
        <div class="bg-light-teal rounded-[10px] p-3">
          <p class="text-[12px] font-semibold text-charcoal">Platform administrator</p>
          <p class="text-[11px] text-text-secondary">Internal access only</p>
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
      <header class="bg-white border-b border-border-subtle px-4 lg:px-8 py-3.5 flex items-center justify-between gap-4 sticky top-0 z-20">
        <div class="flex items-center gap-3 min-w-0">
          <button
            type="button"
            class="lg:hidden p-1.5 rounded-lg border border-border-subtle text-charcoal"
            aria-label="Open admin navigation drawer"
            @click="drawerOpen = true"
          >
            <Menu class="w-5 h-5" />
          </button>
          <p class="text-[13px] text-text-secondary truncate">
            WiraWarga Admin / <span class="text-charcoal font-medium">Platform oversight</span>
          </p>
        </div>

        <div class="flex items-center gap-3 shrink-0">
          <RouterLink
            to="/admin/notifications"
            class="inline-flex items-center gap-1.5 text-[12px] font-semibold text-success hover:underline"
          >
            <Bell class="w-4 h-4" />
            <span class="hidden sm:inline">Notifications</span>
            <span v-if="notificationsStore.unreadCount > 0">
              ({{ notificationsStore.unreadCount }})
            </span>
          </RouterLink>
          <RouterLink to="/profile">
            <BaseButton variant="outline" size="sm">Admin Account</BaseButton>
          </RouterLink>
        </div>
      </header>

      <main class="flex-1 p-4 sm:p-6 lg:p-8 max-w-310 w-full">
        <slot />
      </main>
    </div>

    <!-- Mobile/Tablet Collapsible Drawer (R15) -->
    <Teleport to="body">
      <div
        v-if="drawerOpen"
        class="fixed inset-0 z-50 bg-charcoal/40 lg:hidden flex"
        @click.self="drawerOpen = false"
      >
        <div class="w-75 bg-white h-full p-6 flex flex-col gap-3 overflow-y-auto">
          <div class="flex items-center justify-between mb-2">
            <h2 class="text-[20px] font-bold text-charcoal">Admin Workspace</h2>
            <BaseButton variant="outline" size="sm" @click="drawerOpen = false">
              <X class="w-4 h-4" />
              Close
            </BaseButton>
          </div>
          <RouterLink
            v-for="item in navItems"
            :key="item.to"
            :to="item.to"
            :class="[
              'flex items-center gap-3 px-3.5 py-2.5 rounded-[10px] border text-[13px] font-semibold transition-colors',
              isActive(item.to)
                ? 'bg-light-teal border-teal/30 text-teal'
                : 'bg-white border-border-subtle text-charcoal',
            ]"
            @click="drawerOpen = false"
          >
            <component :is="item.icon" class="w-4 h-4 shrink-0" />
            <span>{{ item.label }}</span>
          </RouterLink>
          <RouterLink to="/" class="mt-2" @click="drawerOpen = false">
            <BaseButton variant="secondary" size="sm" full-width centered>
              View Marketplace
            </BaseButton>
          </RouterLink>
        </div>
      </div>
    </Teleport>
  </div>
</template>
