/**
 * Presentation-layer English label mapping for live Supabase categories.
 * Preserves database UUIDs and slugs per PRD Part E.
 */
export const CATEGORY_ENGLISH_BY_SLUG = {
  'kebutuhan-pokok': 'Daily Essentials',
  'makanan-instan': 'Instant Food',
  'bahan-masak-bumbu': 'Cooking Ingredients & Seasonings',
  'snack-camilan': 'Snacks',
  'roti-sarapan': 'Bread & Breakfast',
  'susu-olahan-susu': 'Dairy Products',
  'minuman-groceries': 'Beverages',
  'buah-sayuran': 'Fruits & Vegetables',
  'protein-bahan-segar': 'Fresh Protein & Ingredients',
  'frozen-food': 'Frozen Food',
  'other-groceries': 'Other',

  'nasi-lauk': 'Rice & Side Dishes',
  'mie-bakso-soto': 'Noodles, Meatballs & Soup',
  'sate-bakaran': 'Satay & Grilled Food',
  seafood: 'Seafood',
  'fast-food': 'Fast Food',
  'snack-dessert': 'Snacks & Desserts',
  'kopi-minuman': 'Coffee & Beverages',
  'other-ready-to-eat': 'Other',
}

export const CATEGORY_GROUP_LABELS = {
  groceries: 'Groceries',
  ready_to_eat: 'Ready to Eat',
}

export function getCategoryLabel(category) {
  if (!category) return 'Uncategorized'
  return CATEGORY_ENGLISH_BY_SLUG[category.slug] || category.name
}

export function getCategoryGroupLabel(group) {
  return CATEGORY_GROUP_LABELS[group] || group || 'Other'
}
