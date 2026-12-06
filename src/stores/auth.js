import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { supabase } from '../lib/supabase'
import { authService } from '../services/auth.service'

export const useAuthStore = defineStore('auth', () => {
  const session = ref(null)
  const profile = ref(null)
  const roles = ref([])
  const store = ref(null)
  const initialized = ref(false)
  const loading = ref(false)

  let authSubscription = null
  let initPromise = null

  const isAuthenticated = computed(() => Boolean(session.value?.user))
  const userId = computed(() => session.value?.user?.id || null)
  const userEmail = computed(() => profile.value?.email || session.value?.user?.email || '')
  const isSuspended = computed(() => profile.value?.status === 'suspended')
  const isConsumer = computed(() => roles.value.includes('consumer'))
  const isSeller = computed(() => roles.value.includes('seller') && Boolean(store.value))
  const isAdmin = computed(() => roles.value.includes('admin'))

  async function loadAccountData(uid) {
    if (!uid) {
      profile.value = null
      roles.value = []
      store.value = null
      return
    }
    try {
      const data = await authService.fetchUserProfileAndRoles(uid)
      profile.value = data.profile
      roles.value = data.roles
      store.value = data.store
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error('[AuthStore] Failed to hydrate user profile:', err)
      }
    }
  }

  async function init() {
    if (initialized.value) return
    if (initPromise) return initPromise

    initPromise = (async () => {
      loading.value = true
      try {
        if (!supabase) {
          initialized.value = true
          return
        }
        const { data } = await supabase.auth.getSession()
        session.value = data?.session || null
        if (session.value?.user?.id) {
          await loadAccountData(session.value.user.id)
        }

        if (!authSubscription) {
          const { data: listener } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
            session.value = nextSession
            if (nextSession?.user?.id) {
              await loadAccountData(nextSession.user.id)
            } else {
              profile.value = null
              roles.value = []
              store.value = null
            }
          })
          authSubscription = listener?.subscription || null
        }
      } finally {
        loading.value = false
        initialized.value = true
      }
    })()

    return initPromise
  }

  async function refreshAccount() {
    if (userId.value) {
      await loadAccountData(userId.value)
    }
  }

  async function signOut() {
    await authService.signOut()
    session.value = null
    profile.value = null
    roles.value = []
    store.value = null
  }

  return {
    session,
    profile,
    roles,
    store,
    initialized,
    loading,
    isAuthenticated,
    userId,
    userEmail,
    isSuspended,
    isConsumer,
    isSeller,
    isAdmin,
    init,
    refreshAccount,
    signOut,
  }
})
