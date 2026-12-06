import { supabase } from '../lib/supabase'

function ensureClient() {
  if (!supabase) throw new Error('Supabase client is not configured.')
  return supabase
}

export const authService = {
  async signUp({ email, password, fullName, phone }) {
    const client = ensureClient()
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          phone: phone || null,
        },
      },
    })
    if (error) throw error
    return data
  },

  async signIn({ email, password }) {
    const client = ensureClient()
    const { data, error } = await client.auth.signInWithPassword({
      email,
      password,
    })
    if (error) throw error
    return data
  },

  async signOut() {
    const client = ensureClient()
    const { error } = await client.auth.signOut()
    if (error) throw error
  },

  async sendPasswordReset(email, redirectTo) {
    const client = ensureClient()
    const { error } = await client.auth.resetPasswordForEmail(email, {
      redirectTo,
    })
    if (error) throw error
  },

  async updatePassword(newPassword) {
    const client = ensureClient()
    const { data, error } = await client.auth.updateUser({
      password: newPassword,
    })
    if (error) throw error
    return data
  },

  async fetchUserProfileAndRoles(userId) {
    const client = ensureClient()
    const [userRes, rolesRes, storeRes] = await Promise.all([
      client.from('users').select('*').eq('id', userId).maybeSingle(),
      client.from('user_roles').select('role_id, roles(name)').eq('user_id', userId),
      client.from('seller_stores').select('*').eq('owner_id', userId).maybeSingle(),
    ])

    if (userRes.error) throw userRes.error
    if (rolesRes.error) throw rolesRes.error
    if (storeRes.error) throw storeRes.error

    const roles = (rolesRes.data || []).map((row) => row.roles?.name).filter(Boolean)

    return {
      profile: userRes.data,
      roles: roles.length ? roles : ['consumer'],
      store: storeRes.data || null,
    }
  },

  async updateProfile(userId, { fullName, phone }) {
    const client = ensureClient()
    const { data, error } = await client
      .from('users')
      .update({
        full_name: fullName,
        phone: phone || null,
      })
      .eq('id', userId)
      .select('*')
      .single()
    if (error) throw error
    return data
  },
}
