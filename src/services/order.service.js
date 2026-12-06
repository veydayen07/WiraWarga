import { supabase } from '../lib/supabase'
import { getPublicStorageUrl } from './catalog.service'

function ensureClient() {
  if (!supabase) throw new Error('Supabase client is not configured.')
  return supabase
}

export const orderService = {
  async listMyOrders(userId) {
    const client = ensureClient()
    const { data, error } = await client
      .from('orders')
      .select(
        `
        *,
        seller_stores(id, store_name, slug, whatsapp_number),
        order_items(id, product_id, product_name, product_price, quantity, subtotal),
        payments(id, payment_status, payment_method, amount, paid_at),
        deliveries(id, delivery_status, proof_photo_path, proof_distance_m, seller_confirmed_at)
      `,
      )
      .eq('user_id', userId)
      .order('placed_at', { ascending: false })
    if (error) throw error
    return data || []
  },

  async getOrderDetail(orderId) {
    const client = ensureClient()
    const { data, error } = await client
      .from('orders')
      .select(
        `
        *,
        seller_stores(id, store_name, slug, whatsapp_number, address_detail, city, district, latitude, longitude),
        order_items(
          id, product_id, product_name, product_price, quantity, subtotal,
          products(slug, product_images(image_path, is_primary, sort_order)),
          reviews(id, rating, created_at, updated_at)
        ),
        payments(*),
        deliveries(*),
        order_status_histories(*)
      `,
      )
      .eq('id', orderId)
      .maybeSingle()
    if (error) throw error
    if (!data) return null

    const items = (data.order_items || []).map((item) => {
      const imgs = (item.products?.product_images || []).slice().sort((a, b) => {
        if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1
        return (a.sort_order || 0) - (b.sort_order || 0)
      })
      const existingReview = Array.isArray(item.reviews) ? item.reviews[0] : item.reviews
      return {
        ...item,
        productSlug: item.products?.slug || '',
        primaryImageUrl: imgs[0] ? getPublicStorageUrl('product-images', imgs[0].image_path) : '',
        review: existingReview || null,
      }
    })

    const histories = (data.order_status_histories || [])
      .slice()
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))

    const payment = Array.isArray(data.payments) ? data.payments[0] : data.payments
    const delivery = Array.isArray(data.deliveries) ? data.deliveries[0] : data.deliveries

    return {
      ...data,
      order_items: items,
      order_status_histories: histories,
      payment: payment || null,
      delivery: delivery || null,
    }
  },

  async cancelOrder(orderId, reason = null) {
    const client = ensureClient()
    const { error } = await client.rpc('consumer_cancel_order', {
      p_order_id: orderId,
      p_reason: reason || null,
    })
    if (error) throw error
  },

  async submitProductRating(orderItemId, rating) {
    const client = ensureClient()
    const { data, error } = await client.rpc('submit_product_rating', {
      p_order_item_id: orderItemId,
      p_rating: Number(rating),
    })
    if (error) throw error
    return data
  },

  async getDeliveryProofSignedUrl(proofPhotoPath) {
    if (!proofPhotoPath) return ''
    const client = ensureClient()
    const { data, error } = await client.storage
      .from('delivery-proofs')
      .createSignedUrl(proofPhotoPath, 300)
    if (error) throw error
    return data?.signedUrl || ''
  },
}
