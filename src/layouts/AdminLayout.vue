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
  <div class="min-h-screen bg-[#f8fafa] flex flex-col lg:flex-row">
    <!-- Desktop Sidebar -->
    <aside class="hidden lg:flex w-[232px] bg-white border-r border-[#e2e8ea] px-[18px] py-[24px] flex-col gap-[6px] shrink-0">
      <RouterLink to="/admin/dashboard" class="mb-2">
        <img :src="officialLogo" alt="WiraWarga" class="w-[116px] h-auto object-contain" />
      </RouterLink>

      <p class="text-[10px] font-bold tracking-wider text-[#68767b] uppercase px-2 mb-1">
        ADMIN WORKSPACE
      </p>

      <RouterLink
        v-for="item in navItems"
        :key="item.to"
        :to="item.to"
        :class="[
          'flex items-center gap-[10px] px-3 py-2.5 rounded-[8px] text-[12px] font-medium transition-colors',
          isActive(item.to)
            ? 'bg-[#edf5f6] text-[#007b93] font-semibold'
            : 'text-[#2e3539] hover:bg-[#f8fafa]',
        ]"
      >
        <component :is="item.icon" class="w-[18px] h-[18px] shrink-0" />
        <span class="truncate">{{ item.label }}</span>
      </RouterLink>

      <div class="mt-auto pt-4 flex flex-col gap-2">
        <div class="bg-[#edf5f6] rounded-[10px] p-3">
          <p class="text-[12px] font-semibold text-[#2e3539]">Platform administrator</p>
          <p class="text-[11px] text-[#68767b]">Internal access only</p>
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
      <header class="bg-white border-b border-[#e2e8ea] px-4 lg:px-8 py-3.5 flex items-center justify-between gap-4 sticky top-0 z-20">
        <div class="flex items-center gap-3 min-w-0">
          <button
            type="button"
            class="lg:hidden p-1.5 rounded-[8px] border border-[#e2e8ea] text-[#2e3539]"
            aria-label="Open admin navigation drawer"
            @click="drawerOpen = true"
          >
            <Menu class="w-5 h-5" />
          </button>
          <p class="text-[13px] text-[#68767b] truncate">
            WiraWarga Admin / <span class="text-[#2e3539] font-medium">Platform oversight</span>
          </p>
        </div>

        <div class="flex items-center gap-3 shrink-0">
          <RouterLink
            to="/admin/notifications"
            class="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#16845b] hover:underline"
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

      <main class="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1240px] w-full">
        <slot />
      </main>
    </div>

    <!-- Mobile/Tablet Collapsible Drawer (R15) -->
    <Teleport to="body">
      <div
        v-if="drawerOpen"
        class="fixed inset-0 z-50 bg-[#2e3539]/40 lg:hidden flex"
        @click.self="drawerOpen = false"
      >
        <div class="w-[300px] bg-white h-full p-6 flex flex-col gap-3 overflow-y-auto">
          <div class="flex items-center justify-between mb-2">
            <h2 class="text-[20px] font-bold text-[#2e3539]">Admin Workspace</h2>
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
                ? 'bg-[#edf5f6] border-[#007b93]/30 text-[#007b93]'
                : 'bg-white border-[#e2e8ea] text-[#2e3539]',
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
