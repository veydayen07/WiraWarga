/**
 * Formats a numeric/string IDR amount consistently as "Rp72.000".
 * Avoids floating-point rounding drift by rounding to nearest whole Rupiah.
 * @param {number|string|null|undefined} amount
 * @returns {string}
 */
export function formatIDR(amount) {
  if (amount === null || amount === undefined || amount === '') {
    return 'Rp0'
  }
  const num = typeof amount === 'string' ? Number(amount) : Number(amount)
  if (!Number.isFinite(num)) {
    return 'Rp0'
  }
  const rounded = Math.round(num)
  return `Rp${rounded.toLocaleString('id-ID')}`
}

/**
 * Formats an ISO date/timestamp into clean English UI date-time text.
 * @param {string|Date|null|undefined} value
 * @param {boolean} withTime
 * @returns {string}
 */
export function formatDate(value, withTime = false) {
  if (!value) return '—'
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  })
}
