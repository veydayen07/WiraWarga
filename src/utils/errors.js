/**
 * Normalizes Supabase Auth / PostgREST / RPC errors into safe, user-friendly English messages.
 * Retains full details in development console only.
 * @param {unknown} error
 * @param {string} [fallback]
 * @returns {string}
 */
export function normalizeSupabaseError(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback

  if (import.meta.env.DEV) {
    console.error('[WiraWarga Error]', error)
  }

  const raw =
    typeof error === 'string'
      ? error
      : error?.message || error?.error_description || error?.details || ''

  if (!raw) return fallback

  const knownMappings = [
    ['Invalid login credentials', 'Incorrect email address or password.'],
    ['Email not confirmed', 'Please confirm your email address before signing in.'],
    ['User already registered', 'An account with this email already exists.'],
    ['Authentication required', 'Please sign in to continue.'],
    ['User account is not active', 'Your account is currently suspended.'],
    ['User already owns a store', 'Your account already has a registered store.'],
    ['Delivery address is outside the Seller delivery radius', 'This delivery address is outside the store\'s maximum delivery radius.'],
    ['Admin has not configured the delivery fee per km', 'Delivery pricing is temporarily unavailable because the Admin rate is not configured yet.'],
    ['Seller has not configured the delivery radius', 'This store has not set its delivery coverage radius yet.'],
    ['Store and delivery address coordinates are required', 'Both store and delivery address coordinates are required.'],
    ['Insufficient stock', raw],
    ['Order confirmation deadline has expired', 'The confirmation deadline for this order has expired.'],
    ['Order can no longer be cancelled', 'This order can no longer be cancelled because processing has already started.'],
    ['Rejection reason is required', 'Please provide a reason before rejecting the order.'],
    ['COD payment must be recorded before delivery confirmation', 'Please record the COD cash payment as Paid before confirming delivery.'],
    ['Seller GPS is outside the allowed delivery proof radius', 'Your current GPS location is outside the allowed delivery verification tolerance.'],
    ['Delivery photo proof is required', 'Please attach a delivery proof photo before completing.'],
    ['row-level security', 'You do not have permission to perform this action.'],
    ['permission denied', 'You do not have permission to perform this action.'],
  ]

  for (const [needle, friendly] of knownMappings) {
    if (raw.toLowerCase().includes(needle.toLowerCase())) {
      return friendly
    }
  }

  // Avoid leaking raw PostgreSQL SQLSTATE codes or table schemas to end users
  if (/SQLSTATE|pg_|violates|syntax error|relation "/i.test(raw)) {
    return fallback
  }

  return raw
}
