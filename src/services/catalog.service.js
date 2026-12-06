import { supabase } from '../lib/supabase'

function ensureClient() {
  if (!supabase) throw new Error('Supabase client is not configured.')
  return supabase
}

export function getPublicStorageUrl(bucket, path) {
  if (!path || !supabase) return ''
  if (path.startsWith('http://') || path.startsWith('https://')) return path
  const { data } = supabase.storage.from(bucket).getPublicUrl(path)
  return data?.publicUrl || ''
}

function attachPrimaryImage(product) {
  const images = (product.product_images || []).slice().sort((a, b) => {
    if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1
    return (a.sort_order || 0) - (b.sort_order || 0)
  })
  return {
    ...product,
    images,
    primaryImageUrl: images[0] ? getPublicStorageUrl('product-images', images[0].image_path) : '',
  }
}

export const catalogService = {
  async getPlatformSettings() {
    const client = ensureClient()
    const { data, error } = await client.from('platform_settings').select('*').eq('id', true).single()
    if (error) throw error
    return data
  },

  async listCategories(includeInactive = false) {
    const client = ensureClient()
    let query = client
      .from('categories')
      .select('*')
      .order('category_group', { ascending: true })
      .order('sort_order', { ascending: true })
    if (!includeInactive) {
      query = query.eq('is_active', true)
    }
    const { data, error } = await query
    if (error) throw error
    return data || []
  },

  async listStores() {
    const client = ensureClient()
    const { data, error } = await client
      .from('seller_stores')
      .select('*')
      .eq('status', 'active')
      .order('created_at', { ascending: false })
    if (error) throw error
    return (data || []).map((store) => ({
      ...store,
      logoUrl: store.logo_path ? getPublicStorageUrl('store-assets', store.logo_path) : '',
      coverUrl: store.cover_path ? getPublicStorageUrl('store-assets', store.cover_path) : '',
    }))
  },

  async getStoreBySlug(slug) {
    const client = ensureClient()
    const { data, error } = await client
      .from('seller_stores')
      .select('*')
      .eq('slug', slug)
      .eq('status', 'active')
      .maybeSingle()
    if (error) throw error
    if (!data) return null
    return {
      ...data,
      logoUrl: data.logo_path ? getPublicStorageUrl('store-assets', data.logo_path) : '',
      coverUrl: data.cover_path ? getPublicStorageUrl('store-assets', data.cover_path) : '',
    }
  },

  async listCatalogProducts({
    search = '',
    categoryGroup = '',
    categoryId = '',
    storeId = '',
    minPrice = null,
    maxPrice = null,
    sort = 'highest_rated',
  } = {}) {
    const client = ensureClient()

    const [productsRes, rankingsRes] = await Promise.all([
      client
        .from('products')
        .select(
          `
          *,
          seller_stores!inner(id, store_name, slug, whatsapp_number, business_type, city, district, status, latitude, longitude, free_delivery_radius_km, max_delivery_radius_km),
          categories!inner(id, name, slug, category_group),
          product_images(id, image_path, is_primary, sort_order)
        `,
        )
        .eq('status', 'active')
        .is('deleted_at', null)
        .eq('seller_stores.status', 'active'),
      client.from('product_ranking').select('*'),
    ])

    if (productsRes.error) throw productsRes.error
    if (rankingsRes.error) throw rankingsRes.error

    const rankingMap = new Map((rankingsRes.data || []).map((r) => [r.product_id, r]))

    let items = (productsRes.data || []).map((p) => {
      const rank = rankingMap.get(p.id)
      return {
        ...attachPrimaryImage(p),
        average_rating: rank ? Number(rank.average_rating) : 0,
        rating_count: rank ? Number(rank.rating_count) : 0,
        completed_units_sold: rank ? Number(rank.completed_units_sold) : 0,
      }
    })

    if (search.trim()) {
      const term = search.trim().toLowerCase()
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(term) ||
          (p.description || '').toLowerCase().includes(term) ||
          (p.seller_stores?.store_name || '').toLowerCase().includes(term),
      )
    }

    if (categoryGroup) {
      items = items.filter((p) => p.categories?.category_group === categoryGroup)
    }
    if (categoryId) {
      items = items.filter((p) => p.category_id === categoryId)
    }
    if (storeId) {
      items = items.filter((p) => p.store_id === storeId)
    }
    if (minPrice !== null && minPrice !== '') {
      items = items.filter((p) => Number(p.price) >= Number(minPrice))
    }
    if (maxPrice !== null && maxPrice !== '') {
      items = items.filter((p) => Number(p.price) <= Number(maxPrice))
    }

    items.sort((a, b) => {
      if (sort === 'lowest_price') return Number(a.price) - Number(b.price)
      if (sort === 'highest_price') return Number(b.price) - Number(a.price)
      if (sort === 'newest') return new Date(b.created_at) - new Date(a.created_at)
      if (sort === 'best_selling') {
        if (b.completed_units_sold !== a.completed_units_sold) {
          return b.completed_units_sold - a.completed_units_sold
        }
        return b.average_rating - a.average_rating
      }
      // Default: highest_rated (all-time ranking: rated first, avg rating desc, completed units sold desc)
      const aHasRating = a.rating_count > 0 ? 1 : 0
      const bHasRating = b.rating_count > 0 ? 1 : 0
      if (bHasRating !== aHasRating) return bHasRating - aHasRating
      if (b.average_rating !== a.average_rating) return b.average_rating - a.average_rating
      return b.completed_units_sold - a.completed_units_sold
    })

    return items
  },

  async getProductBySlug(slug) {
    const client = ensureClient()
    const { data, error } = await client
      .from('products')
      .select(
        `
        *,
        seller_stores(*),
        categories(*),
        product_images(id, image_path, is_primary, sort_order)
      `,
      )
      .eq('slug', slug)
      .eq('status', 'active')
      .is('deleted_at', null)
      .maybeSingle()
    if (error) throw error
    if (!data) return null

    const { data: ranking } = await client
      .from('product_ranking')
      .select('*')
      .eq('product_id', data.id)
      .maybeSingle()

    return {
      ...attachPrimaryImage(data),
      average_rating: ranking ? Number(ranking.average_rating) : 0,
      rating_count: ranking ? Number(ranking.rating_count) : 0,
      completed_units_sold: ranking ? Number(ranking.completed_units_sold) : 0,
    }
  },

  async listWishlistIds(userId) {
    const client = ensureClient()
    const { data, error } = await client
      .from('wishlists')
      .select('product_id')
      .eq('user_id', userId)
    if (error) throw error
    return (data || []).map((row) => row.product_id)
  },

  async listWishlistProducts(userId) {
    const client = ensureClient()
    const { data, error } = await client
      .from('wishlists')
      .select(
        `
        id,
        created_at,
        products(
          *,
          seller_stores(id, store_name, slug, status),
          categories(id, name, slug, category_group),
          product_images(id, image_path, is_primary, sort_order)
        )
      `,
      )
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
    if (error) throw error

    return (data || [])
      .filter((row) => row.products && !row.products.deleted_at)
      .map((row) => ({
        wishlistId: row.id,
        ...attachPrimaryImage(row.products),
      }))
  },

  async toggleWishlist(userId, productId, currentlyWishlisted) {
    const client = ensureClient()
    if (currentlyWishlisted) {
      const { error } = await client
        .from('wishlists')
        .delete()
        .eq('user_id', userId)
        .eq('product_id', productId)
      if (error) throw error
      return false
    }
    const { error } = await client.from('wishlists').insert({
      user_id: userId,
      product_id: productId,
    })
    if (error) throw error
    return true
  },

  async submitReport({ reporterId, targetType, targetId, reason, description }) {
    const client = ensureClient()
    const { data, error } = await client
      .from('reports')
      .insert({
        reporter_id: reporterId,
        target_type: targetType,
        target_id: targetId,
        reason,
        description: description || null,
      })
      .select('*')
      .single()
    if (error) throw error
    return data
  },
}
