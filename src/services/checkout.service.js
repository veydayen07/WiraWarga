import { supabase } from '../lib/supabase'

function ensureClient() {
  if (!supabase) throw new Error('Supabase client is not configured.')
  return supabase
}

export const checkoutService = {
  /**
   * Executes atomic single-store checkout via PostgreSQL checkout_cart RPC.
   * All fee calculations and stock reservations happen server-side.
   * @param {{ cartId: string, addressId: string, notes?: string }} params
   * @returns {Promise<string>} Created order UUID
   */
  async checkoutCart({ cartId, addressId, notes = null }) {
    const client = ensureClient()
    const { data, error } = await client.rpc('checkout_cart', {
      p_cart_id: cartId,
      p_address_id: addressId,
      p_notes: notes || null,
    })
    if (error) throw error
    return data
  },
}
