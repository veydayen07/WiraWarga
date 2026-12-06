import { supabase } from '../lib/supabase'

function ensureClient() {
  if (!supabase) throw new Error('Supabase client is not configured.')
  return supabase
}

export const addressService = {
  async listAddresses(userId) {
    const client = ensureClient()
    const { data, error } = await client
      .from('addresses')
      .select('*')
      .eq('user_id', userId)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false })
    if (error) throw error
    return data || []
  },

  async createAddress(userId, payload) {
    const client = ensureClient()
    if (payload.is_default) {
      await client
        .from('addresses')
        .update({ is_default: false })
        .eq('user_id', userId)
        .eq('is_default', true)
    }

    const { data, error } = await client
      .from('addresses')
      .insert({
        user_id: userId,
        label: payload.label || 'Home',
        recipient_name: payload.recipient_name,
        recipient_phone: payload.recipient_phone,
        address_detail: payload.address_detail,
        province: payload.province,
        city: payload.city,
        district: payload.district,
        village: payload.village || null,
        postal_code: payload.postal_code || null,
        latitude: payload.latitude !== '' && payload.latitude !== null ? Number(payload.latitude) : null,
        longitude: payload.longitude !== '' && payload.longitude !== null ? Number(payload.longitude) : null,
        is_default: Boolean(payload.is_default),
      })
      .select('*')
      .single()
    if (error) throw error
    return data
  },

  async updateAddress(userId, addressId, payload) {
    const client = ensureClient()
    if (payload.is_default) {
      await client
        .from('addresses')
        .update({ is_default: false })
        .eq('user_id', userId)
        .eq('is_default', true)
        .neq('id', addressId)
    }

    const { data, error } = await client
      .from('addresses')
      .update({
        label: payload.label || 'Home',
        recipient_name: payload.recipient_name,
        recipient_phone: payload.recipient_phone,
        address_detail: payload.address_detail,
        province: payload.province,
        city: payload.city,
        district: payload.district,
        village: payload.village || null,
        postal_code: payload.postal_code || null,
        latitude: payload.latitude !== '' && payload.latitude !== null ? Number(payload.latitude) : null,
        longitude: payload.longitude !== '' && payload.longitude !== null ? Number(payload.longitude) : null,
        is_default: Boolean(payload.is_default),
      })
      .eq('id', addressId)
      .eq('user_id', userId)
      .select('*')
      .single()
    if (error) throw error
    return data
  },

  async setDefaultAddress(userId, addressId) {
    const client = ensureClient()
    const { error: clearErr } = await client
      .from('addresses')
      .update({ is_default: false })
      .eq('user_id', userId)
      .eq('is_default', true)
    if (clearErr) throw clearErr

    const { data, error } = await client
      .from('addresses')
      .update({ is_default: true })
      .eq('id', addressId)
      .eq('user_id', userId)
      .select('*')
      .single()
    if (error) throw error
    return data
  },

  async deleteAddress(userId, addressId) {
    const client = ensureClient()
    const { error } = await client
      .from('addresses')
      .delete()
      .eq('id', addressId)
      .eq('user_id', userId)
    if (error) throw error
  },
}
