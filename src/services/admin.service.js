import { supabase } from '../lib/supabase'
import { getPublicStorageUrl } from './catalog.service'

function ensureClient() {
  if (!supabase) throw new Error('Supabase client is not configured.')
  return supabase
}

export const adminService = {
  async listUsers() {
    const client = ensureClient()
    const { data, error } = await client
      .from('users')
      .select('*, user_roles!user_roles_user_id_fkey(roles(name)), seller_stores(id, store_name, status)')
      .order('created_at', { ascending: false })
    if (error) throw error
    return (data || []).map((u) => ({
      ...u,
      roles: (u.user_roles || []).map((ur) => ur.roles?.name).filter(Boolean),
      store: Array.isArray(u.seller_stores) ? u.seller_stores[0] : u.seller_stores,
    }))
  },

  async moderateUser(userId, actionType, reason) {
    const client = ensureClient()
    const { error } = await client.rpc('admin_moderate_user', {
      p_user_id: userId,
      p_action_type: actionType,
      p_reason: reason,
    })
    if (error) throw error
  },

  async listStores() {
    const client = ensureClient()
    const { data, error } = await client
      .from('seller_stores')
      .select('*, users:owner_id(full_name, email, phone), products(id)')
      .order('created_at', { ascending: false })
    if (error) throw error
    return (data || []).map((s) => ({
      ...s,
      productCount: (s.products || []).length,
      logoUrl: s.logo_path ? getPublicStorageUrl('store-assets', s.logo_path) : '',
    }))
  },

  async moderateStore(storeId, actionType, reason) {
    const client = ensureClient()
    const { error } = await client.rpc('admin_moderate_store', {
      p_store_id: storeId,
      p_action_type: actionType,
      p_reason: reason,
    })
    if (error) throw error
  },

  async listProducts() {
    const client = ensureClient()
    const { data, error } = await client
      .from('products')
      .select(
        `
        *,
        seller_stores(id, store_name, slug, status),
        categories(id, name, slug, category_group),
        product_images(image_path, is_primary, sort_order)
      `,
      )
      .order('created_at', { ascending: false })
    if (error) throw error
    return (data || []).map((p) => {
      const imgs = (p.product_images || []).slice().sort((a, b) => (a.is_primary ? -1 : 1))
      return {
        ...p,
        primaryImageUrl: imgs[0] ? getPublicStorageUrl('product-images', imgs[0].image_path) : '',
      }
    })
  },

  async moderateProduct(productId, actionType, reason) {
    const client = ensureClient()
    const { error } = await client.rpc('admin_moderate_product', {
      p_product_id: productId,
      p_action_type: actionType,
      p_reason: reason,
    })
    if (error) throw error
  },

  async createCategory(payload) {
    const client = ensureClient()
    const { data, error } = await client
      .from('categories')
      .insert({
        name: payload.name,
        slug: payload.slug,
        category_group: payload.category_group,
        description: payload.description || null,
        sort_order: Number(payload.sort_order || 0),
        is_active: payload.is_active !== false,
      })
      .select('*')
      .single()
    if (error) throw error
    return data
  },

  async updateCategory(categoryId, payload) {
    const client = ensureClient()
    const { data, error } = await client
      .from('categories')
      .update({
        name: payload.name,
        slug: payload.slug,
        category_group: payload.category_group,
        description: payload.description || null,
        sort_order: Number(payload.sort_order || 0),
        is_active: Boolean(payload.is_active),
      })
      .eq('id', categoryId)
      .select('*')
      .single()
    if (error) throw error
    return data
  },

  async deleteCategory(categoryId) {
    const client = ensureClient()
    const { error } = await client.from('categories').delete().eq('id', categoryId)
    if (error) throw error
  },

  async listOrders() {
    const client = ensureClient()
    const { data, error } = await client
      .from('orders')
      .select(
        `
        *,
        users:user_id(full_name, email),
        seller_stores(id, store_name, slug),
        payments(payment_status, amount, paid_at),
        deliveries(*),
        order_items(id, product_name, product_price, quantity, subtotal)
      `,
      )
      .order('placed_at', { ascending: false })
      .limit(200)
    if (error) throw error
    return (data || []).map((o) => ({
      ...o,
      payment: Array.isArray(o.payments) ? o.payments[0] : o.payments,
      delivery: Array.isArray(o.deliveries) ? o.deliveries[0] : o.deliveries,
    }))
  },

  async listDeliveries() {
    const client = ensureClient()
    const { data, error } = await client
      .from('deliveries')
      .select(
        `
        *,
        orders(
          id, order_number, order_status, recipient_name, address_detail, city, district,
          delivery_fee, delivery_distance_km, total_amount, placed_at,
          seller_stores(store_name, whatsapp_number),
          payments(payment_status)
        )
      `,
      )
      .order('updated_at', { ascending: false })
      .limit(200)
    if (error) throw error
    return data || []
  },

  async listReports() {
    const client = ensureClient()
    const { data, error } = await client
      .from('reports')
      .select('*, reporter:reporter_id(full_name, email)')
      .order('created_at', { ascending: false })
    if (error) throw error
    return data || []
  },

  async updateReportStatus(reportId, status, adminUserId) {
    const client = ensureClient()
    const { data, error } = await client
      .from('reports')
      .update({
        status,
        resolved_by: status === 'resolved' || status === 'rejected' ? adminUserId : null,
        resolved_at: status === 'resolved' || status === 'rejected' ? new Date().toISOString() : null,
      })
      .eq('id', reportId)
      .select('*')
      .single()
    if (error) throw error
    return data
  },

  async listModerationActions() {
    const client = ensureClient()
    const { data, error } = await client
      .from('moderation_actions')
      .select('*, admin:admin_id(full_name, email)')
      .order('created_at', { ascending: false })
      .limit(200)
    if (error) throw error
    return data || []
  },

  async listAuditLogs() {
    const client = ensureClient()
    const { data, error } = await client
      .from('audit_logs')
      .select('*, actor:user_id(full_name, email)')
      .order('created_at', { ascending: false })
      .limit(200)
    if (error) throw error
    return data || []
  },

  async updatePlatformSettings({ pendingOrderTimeoutMinutes, deliveryFeePerKm, deliveryProofToleranceM }) {
    const client = ensureClient()
    const { data, error } = await client
      .from('platform_settings')
      .update({
        pending_order_timeout_minutes: Number(pendingOrderTimeoutMinutes),
        delivery_fee_per_km:
          deliveryFeePerKm !== '' && deliveryFeePerKm !== null ? Number(deliveryFeePerKm) : null,
        delivery_proof_tolerance_m: Number(deliveryProofToleranceM),
      })
      .eq('id', true)
      .select('*')
      .single()
    if (error) throw error
    return data
  },
}
