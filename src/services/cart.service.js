import { supabase } from '../lib/supabase'
import { getPublicStorageUrl } from './catalog.service'

function ensureClient() {
  if (!supabase) throw new Error('Supabase client is not configured.')
  return supabase
}

export const cartService = {
  async listActiveCarts(userId) {
    const client = ensureClient()
    const { data, error } = await client
      .from('carts')
      .select(
        `
        id,
        store_id,
        status,
        created_at,
        seller_stores(
          id, store_name, slug, whatsapp_number, status,
          address_detail, city, district, latitude, longitude,
          free_delivery_radius_km, max_delivery_radius_km
        ),
        cart_items(
          id,
          product_id,
          quantity,
          products(
            id, name, slug, price, stock_on_hand, reserved_stock, available_stock, status, deleted_at,
            product_images(image_path, is_primary, sort_order)
          )
        )
      `,
      )
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('created_at', { ascending: false })

    if (error) throw error

    return (data || [])
      .map((cart) => {
        const items = (cart.cart_items || [])
          .filter((item) => item.products)
          .map((item) => {
            const imgs = (item.products.product_images || []).slice().sort((a, b) => {
              if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1
              return (a.sort_order || 0) - (b.sort_order || 0)
            })
            return {
              ...item,
              product: {
                ...item.products,
                primaryImageUrl: imgs[0] ? getPublicStorageUrl('product-images', imgs[0].image_path) : '',
              },
            }
          })
        const subtotal = items.reduce(
          (sum, item) => sum + Math.round(Number(item.product.price) * item.quantity),
          0,
        )
        return {
          ...cart,
          items,
          subtotal,
        }
      })
      .filter((cart) => cart.items.length > 0)
  },

  async addToCart(userId, storeId, productId, quantity = 1) {
    const client = ensureClient()

    // Ensure one active cart per (user_id, store_id)
    let { data: cart, error: cartErr } = await client
      .from('carts')
      .select('id')
      .eq('user_id', userId)
      .eq('store_id', storeId)
      .eq('status', 'active')
      .maybeSingle()
    if (cartErr) throw cartErr

    if (!cart) {
      const { data: created, error: createErr } = await client
        .from('carts')
        .insert({
          user_id: userId,
          store_id: storeId,
          status: 'active',
        })
        .select('id')
        .single()
      if (createErr) throw createErr
      cart = created
    }

    const { data: existingItem, error: itemCheckErr } = await client
      .from('cart_items')
      .select('id, quantity')
      .eq('cart_id', cart.id)
      .eq('product_id', productId)
      .maybeSingle()
    if (itemCheckErr) throw itemCheckErr

    if (existingItem) {
      const { error: updErr } = await client
        .from('cart_items')
        .update({ quantity: existingItem.quantity + quantity })
        .eq('id', existingItem.id)
      if (updErr) throw updErr
    } else {
      const { error: insErr } = await client.from('cart_items').insert({
        cart_id: cart.id,
        product_id: productId,
        quantity,
      })
      if (insErr) throw insErr
    }

    return cart.id
  },

  async updateCartItemQuantity(cartItemId, quantity) {
    const client = ensureClient()
    if (quantity <= 0) {
      return this.removeCartItem(cartItemId)
    }
    const { error } = await client
      .from('cart_items')
      .update({ quantity })
      .eq('id', cartItemId)
    if (error) throw error
  },

  async removeCartItem(cartItemId) {
    const client = ensureClient()
    const { error } = await client.from('cart_items').delete().eq('id', cartItemId)
    if (error) throw error
  },
}
