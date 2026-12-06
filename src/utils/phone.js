/**
 * Normalizes Indonesian WhatsApp numbers into digits suitable for https://wa.me/.
 * Preserves phone numbers as strings (never numeric/integer).
 * @param {string|null|undefined} rawPhone
 * @returns {string}
 */
export function normalizeWhatsAppDigits(rawPhone) {
  if (!rawPhone || typeof rawPhone !== 'string') return ''
  const digits = rawPhone.replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`
  }
  if (digits.startsWith('8')) {
    return `62${digits}`
  }
  return digits
}

/**
 * Formats a phone string cleanly into +62 format for storage.
 * @param {string|null|undefined} rawPhone
 * @returns {string}
 */
export function formatIndonesianPhone(rawPhone) {
  const digits = normalizeWhatsAppDigits(rawPhone)
  return digits ? `+${digits}` : ''
}

/**
 * Builds a wa.me link with an optional prefilled context message.
 * @param {string|null|undefined} rawPhone
 * @param {string} [message]
 * @returns {string}
 */
export function buildWhatsAppUrl(rawPhone, message = '') {
  const digits = normalizeWhatsAppDigits(rawPhone)
  if (!digits) return '#'
  const base = `https://wa.me/${digits}`
  return message ? `${base}?text=${encodeURIComponent(message)}` : base
}
