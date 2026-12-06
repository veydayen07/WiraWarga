import { supabase } from '../lib/supabase'
import { getPublicStorageUrl } from './catalog.service'
import { validateImageFile } from './store.service'

function ensureClient() {
  if (!supabase) throw new Error('Supabase client is not configured.')
  return supabase
}

export const sellerService = {
  async listSellerProducts(storeId) {
    const client = ensureClient()
    const { data, error } = await client
      .from('products')
      .select(
        `
        *,
        categories(id, name, slug, category_group),
        product_images(id, image_path, is_primary, sort_order)
      `,
      )
      .eq('store_id', storeId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
    if (error) throw error

    return (data || []).map((p) => {
      const images = (p.product_images || []).slice().sort((a, b) => {
        if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1
        return (a.sort_order || 0) - (b.sort_order || 0)
      })
      return {
        ...p,
        images,
        primaryImageUrl: images[0] ? getPublicStorageUrl('product-images', images[0].image_path) : '',
      }
    })
  },

  async getSellerProduct(storeId, productId) {
    const client = ensureClient()
    const { data, error } = await client
      .from('products')
      .select(
        `
        *,
        categories(id, name, slug, category_group),
        product_images(id, image_path, is_primary, sort_order)
      `,
      )
      .eq('id', productId)
      .eq('store_id', storeId)
      .is('deleted_at', null)
      .maybeSingle()
    if (error) throw error
    if (!data) return null
    const images = (data.product_images || []).slice().sort((a, b) => {
      if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1
      return (a.sort_order || 0) - (b.sort_order || 0)
    })
    return {
      ...data,
      images: images.map((img) => ({
        ...img,
        publicUrl: getPublicStorageUrl('product-images', img.image_path),
      })),
    }
  },

  async createSellerProduct(storeId, payload) {
    const client = ensureClient()
    const { data, error } = await client
      .from('products')
      .insert({
        store_id: storeId,
        category_id: payload.category_id,
        name: payload.name,
        slug: payload.slug,
        description: payload.description || null,
        price: Number(payload.price),
        stock_on_hand: Number(payload.stock_on_hand || 0),
        low_stock_threshold: Number(payload.low_stock_threshold ?? 5),
        weight_gram:
          payload.weight_gram !== '' && payload.weight_gram !== null
            ? Number(payload.weight_gram)
            : null,
        status: payload.status === 'active' ? 'active' : 'draft',
      })
      .select('*')
      .single()
    if (error) throw error
    return data
  },

  async updateSellerProduct(storeId, productId, payload) {
    const client = ensureClient()
    const { data, error } = await client
      .from('products')
      .update({
        category_id: payload.category_id,
        name: payload.name,
        slug: payload.slug,
        description: payload.description || null,
        price: Number(payload.price),
        low_stock_threshold: Number(payload.low_stock_threshold ?? 5),
        weight_gram:
          payload.weight_gram !== '' && payload.weight_gram !== null
            ? Number(payload.weight_gram)
            : null,
        status: payload.status === 'active' ? 'active' : 'draft',
      })
      .eq('id', productId)
      .eq('store_id', storeId)
      .select('*')
      .single()
    if (error) throw error
    return data
  },

  async softDeleteProduct(storeId, productId) {
    const client = ensureClient()
    const { error } = await client
      .from('products')
      .update({
        deleted_at: new Date().toISOString(),
        status: 'draft',
      })
      .eq('id', productId)
      .eq('store_id', storeId)
    if (error) throw error
  },

  async uploadProductImage(storeId, productId, file, isPrimary = false) {
    validateImageFile(file)
    const client = ensureClient()
    const ext = file.name.split('.').pop()?.toLowerCase() || 'png'
    const path = `${storeId}/${productId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`

    const { error: uploadErr } = await client.storage.from('product-images').upload(path, file, {
      contentType: file.type,
    })
    if (uploadErr) throw uploadErr

    if (isPrimary) {
      await client
        .from('product_images')
        .update({ is_primary: false })
        .eq('product_id', productId)
        .eq('is_primary', true)
    }

    const { data, error: insertErr } = await client
      .from('product_images')
      .insert({
        product_id: productId,
        image_path: path,
        is_primary: isPrimary,
      })
      .select('*')
      .single()
    if (insertErr) throw insertErr

    return {
      ...data,
      publicUrl: getPublicStorageUrl('product-images', data.image_path),
    }
  },

  async deleteProductImage(imageId, imagePath) {
    const client = ensureClient()
    const { error } = await client.from('product_images').delete().eq('id', imageId)
    if (error) throw error
    if (imagePath) {
      await client.storage.from('product-images').remove([imagePath])
    }
  },

  async setPrimaryProductImage(productId, imageId) {
    const client = ensureClient()
    await client
      .from('product_images')
      .update({ is_primary: false })
      .eq('product_id', productId)
      .eq('is_primary', true)
    const { error } = await client
      .from('product_images')
      .update({ is_primary: true })
      .eq('id', imageId)
      .eq('product_id', productId)
    if (error) throw error
  },

  async adjustStock(productId, newStock, notes = null) {
    const client = ensureClient()
    const { error } = await client.rpc('seller_adjust_stock', {
      p_product_id: productId,
      p_new_stock: Number(newStock),
      p_notes: notes || null,
    })
    if (error) throw error
  },

  async listInventoryMovements(productIds) {
    if (!productIds?.length) return []
    const client = ensureClient()
    const { data, error } = await client
      .from('inventory_movements')
      .select('*, products(name)')
      .in('product_id', productIds)
      .order('created_at', { ascending: false })
      .limit(150)
    if (error) throw error
    return data || []
  },

  async listSellerOrders(storeId) {
    const client = ensureClient()
    const { data, error } = await client
      .from('orders')
      .select(
        `
        *,
        order_items(id, product_id, product_name, product_price, quantity, subtotal),
        payments(id, payment_status, payment_method, amount, paid_at),
        deliveries(*)
      `,
      )
      .eq('store_id', storeId)
      .order('placed_at', { ascending: false })
    if (error) throw error
    return (data || []).map((o) => ({
      ...o,
      payment: Array.isArray(o.payments) ? o.payments[0] : o.payments,
      delivery: Array.isArray(o.deliveries) ? o.deliveries[0] : o.deliveries,
    }))
  },

  async getSellerOrderDetail(storeId, orderId) {
    const client = ensureClient()
    const { data, error } = await client
      .from('orders')
      .select(
        `
        *,
        order_items(
          id, product_id, product_name, product_price, quantity, subtotal,
          products(slug, product_images(image_path, is_primary, sort_order))
        ),
        payments(*),
        deliveries(*),
        order_status_histories(*)
      `,
      )
      .eq('id', orderId)
      .eq('store_id', storeId)
      .maybeSingle()
    if (error) throw error
    if (!data) return null

    return {
      ...data,
      payment: Array.isArray(data.payments) ? data.payments[0] : data.payments,
      delivery: Array.isArray(data.deliveries) ? data.deliveries[0] : data.deliveries,
      order_status_histories: (data.order_status_histories || [])
        .slice()
        .sort((a, b) => new Date(a.created_at) - new Date(b.created_at)),
    }
  },

  async confirmOrder(orderId) {
    const client = ensureClient()
    const { error } = await client.rpc('seller_confirm_order', { p_order_id: orderId })
    if (error) throw error
  },

  async rejectOrder(orderId, reason) {
    const client = ensureClient()
    const { error } = await client.rpc('seller_reject_order', {
      p_order_id: orderId,
      p_reason: reason,
    })
    if (error) throw error
  },

  async startProcessing(orderId) {
    const client = ensureClient()
    const { error } = await client.rpc('seller_start_processing', { p_order_id: orderId })
    if (error) throw error
  },

  async updateDeliveryStatus(orderId, newStatus, { deliveryNotes, courierName, courierPhone } = {}) {
    const client = ensureClient()
    const { error } = await client.rpc('seller_update_delivery_status', {
      p_order_id: orderId,
      p_new_status: newStatus,
      p_delivery_notes: deliveryNotes || null,
      p_courier_name: courierName || null,
      p_courier_phone: courierPhone || null,
    })
    if (error) throw error
  },

  async markCodPaid(orderId) {
    const client = ensureClient()
    const { error } = await client.rpc('seller_mark_cod_paid', { p_order_id: orderId })
    if (error) throw error
  },

  async uploadDeliveryProof(orderId, file) {
    validateImageFile(file)
    const client = ensureClient()
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
    const path = `orders/${orderId}/proof-${Date.now()}.${ext}`
    const { error } = await client.storage.from('delivery-proofs').upload(path, file, {
      contentType: file.type,
    })
    if (error) throw error
    return path
  },

  async confirmDelivery({ orderId, proofPhotoPath, sellerLatitude, sellerLongitude, deliveryNotes }) {
    const client = ensureClient()
    const { error } = await client.rpc('seller_confirm_delivery', {
      p_order_id: orderId,
      p_proof_photo_path: proofPhotoPath,
      p_seller_latitude: Number(sellerLatitude),
      p_seller_longitude: Number(sellerLongitude),
      p_delivery_notes: deliveryNotes || null,
    })
    if (error) throw error
  },

  async listSellerRatings(productIds) {
    if (!productIds?.length) return []
    const client = ensureClient()
    const { data, error } = await client
      .from('reviews')
      .select('*, products(name, slug)')
      .in('product_id', productIds)
      .order('updated_at', { ascending: false })
    if (error) throw error
    return data || []
  },
}
