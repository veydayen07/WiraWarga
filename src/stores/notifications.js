import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { notificationService } from '../services/notification.service'
import { useAuthStore } from './auth'

export const useNotificationsStore = defineStore('notifications', () => {
  const items = ref([])
  const loading = ref(false)

  const unreadCount = computed(() => items.value.filter((n) => !n.is_read).length)

  async function fetchNotifications() {
    const auth = useAuthStore()
    if (!auth.userId) {
      items.value = []
      return
    }
    loading.value = true
    try {
      items.value = await notificationService.listNotifications(auth.userId)
    } finally {
      loading.value = false
    }
  }

  async function markRead(id) {
    await notificationService.markAsRead(id)
    const target = items.value.find((n) => n.id === id)
    if (target) {
      target.is_read = true
      target.read_at = new Date().toISOString()
    }
  }

  async function markAllRead() {
    const auth = useAuthStore()
    if (!auth.userId) return
    await notificationService.markAllAsRead(auth.userId)
    const now = new Date().toISOString()
    items.value = items.value.map((n) => ({ ...n, is_read: true, read_at: n.read_at || now }))
  }

  function reset() {
    items.value = []
  }

  return {
    items,
    loading,
    unreadCount,
    fetchNotifications,
    markRead,
    markAllRead,
    reset,
  }
})
