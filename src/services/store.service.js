import { supabase } from '../lib/supabase'
import { getPublicStorageUrl } from './catalog.service'

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_IMAGE_BYTES = 5 * 1024 * 1024

function ensureClient() {
  if (!supabase) throw new Error('Supabase client is not configured.')
  return supabase
}

export function validateImageFile(file) {
  if (!file) throw new Error('Please choose an image file.')
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Only JPG, PNG, and WEBP image files are supported.')
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Image file size must be 5 MB or less.')
  }
}

export const storeService = {
  async getMyStore(userId) {
    const client = ensureClient()
    const { data, error } = await client
      .from('seller_stores')
      .select('*')
      .eq('owner_id', userId)
      .maybeSingle()
    if (error) throw error
    if (!data) return null
    return {
      ...data,
      logoUrl: data.logo_path ? getPublicStorageUrl('store-assets', data.logo_path) : '',
      coverUrl: data.cover_path ? getPublicStorageUrl('store-assets', data.cover_path) : '',
    }
  },

  async registerStore(payload) {
    const client = ensureClient()
    const { data, error } = await client.rpc('register_store', {
      p_store_name: payload.store_name,
      p_slug: payload.slug,
      p_description: payload.description || null,
      p_whatsapp_number: payload.whatsapp_number,
      p_business_type: payload.business_type,
      p_address_detail: payload.address_detail,
      p_province: payload.province || null,
      p_city: payload.city || null,
      p_district: payload.district || null,
      p_village: payload.village || null,
      p_postal_code: payload.postal_code || null,
      p_latitude: payload.latitude !== '' && payload.latitude !== null ? Number(payload.latitude) : null,
      p_longitude: payload.longitude !== '' && payload.longitude !== null ? Number(payload.longitude) : null,
    })
    if (error) throw error
    return data
  },

  async updateStore(storeId, payload) {
    const client = ensureClient()
    const { data, error } = await client
      .from('seller_stores')
      .update({
        store_name: payload.store_name,
        slug: payload.slug,
        description: payload.description || null,
        whatsapp_number: payload.whatsapp_number,
        business_type: payload.business_type,
        address_detail: payload.address_detail,
        province: payload.province || null,
        city: payload.city || null,
        district: payload.district || null,
        village: payload.village || null,
        postal_code: payload.postal_code || null,
        latitude: payload.latitude !== '' && payload.latitude !== null ? Number(payload.latitude) : null,
        longitude: payload.longitude !== '' && payload.longitude !== null ? Number(payload.longitude) : null,
        logo_path: payload.logo_path ?? undefined,
        cover_path: payload.cover_path ?? undefined,
        opening_time: payload.opening_time || null,
        closing_time: payload.closing_time || null,
        free_delivery_radius_km:
          payload.free_delivery_radius_km !== '' && payload.free_delivery_radius_km !== null
            ? Number(payload.free_delivery_radius_km)
            : 0,
        max_delivery_radius_km:
          payload.max_delivery_radius_km !== '' && payload.max_delivery_radius_km !== null
            ? Number(payload.max_delivery_radius_km)
            : null,
      })
      .eq('id', storeId)
      .select('*')
      .single()
    if (error) throw error
    return {
      ...data,
      logoUrl: data.logo_path ? getPublicStorageUrl('store-assets', data.logo_path) : '',
      coverUrl: data.cover_path ? getPublicStorageUrl('store-assets', data.cover_path) : '',
    }
  },

  async uploadStoreAsset(storeId, kind, file) {
    validateImageFile(file)
    const client = ensureClient()
    const ext = file.name.split('.').pop()?.toLowerCase() || 'png'
    const path = `${storeId}/${kind}-${Date.now()}.${ext}`
    const { error } = await client.storage.from('store-assets').upload(path, file, {
      upsert: true,
      contentType: file.type,
    })
    if (error) throw error
    return path
  },
}
