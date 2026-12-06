import { supabase } from '../lib/supabase'

function ensureClient() {
  if (!supabase) throw new Error('Supabase client is not configured.')
  return supabase
}

export const notificationService = {
  async listNotifications(userId) {
    const client = ensureClient()
    const { data, error } = await client
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100)
    if (error) throw error
    return data || []
  },

  async markAsRead(notificationId) {
    const client = ensureClient()
    const { error } = await client
      .from('notifications')
      .update({
        is_read: true,
        read_at: new Date().toISOString(),
      })
      .eq('id', notificationId)
    if (error) throw error
  },

  async markAllAsRead(userId) {
    const client = ensureClient()
    const { error } = await client
      .from('notifications')
      .update({
        is_read: true,
        read_at: new Date().toISOString(),
      })
      .eq('user_id', userId)
      .eq('is_read', false)
    if (error) throw error
  },
}
