import assert from 'node:assert/strict'
import test from 'node:test'
import { calculateDeliveryPreview, calculateDistanceKm } from '../src/utils/distance.js'
import { formatIDR } from '../src/utils/currency.js'
import { buildWhatsAppUrl, formatIndonesianPhone, normalizeWhatsAppDigits } from '../src/utils/phone.js'
import { CATEGORY_ENGLISH_BY_SLUG, getCategoryLabel } from '../src/utils/categories.js'

function previewWithDistance(distanceKm, { freeRadiusKm = 3, maxRadiusKm = 8, adminFeePerKm = 2000 } = {}) {
  // Choose two points with known distance or test exact formula logic by finding lon delta for target km
  // Equator 1 deg lon = 111.195 km approx; verify calculateDistanceKm symmetry and delivery formula
  const d = distanceKm
  if (adminFeePerKm === null) {
    return calculateDeliveryPreview({
      storeLat: -6.89,
      storeLon: 107.61,
      addressLat: -6.89,
      addressLon: 107.61,
      freeRadiusKm,
      maxRadiusKm,
      adminFeePerKm: null,
    })
  }
  const lat1 = 0
  const lon1 = 0
  const deg = (d / 6371.0088) * (180 / Math.PI)
  return calculateDeliveryPreview({
    storeLat: lat1,
    storeLon: lon1,
    addressLat: 0,
    addressLon: deg,
    freeRadiusKm,
    maxRadiusKm,
    adminFeePerKm,
  })
}

test('M2: Delivery fee calculation matches authoritative MVP 1.2 formula', () => {
  // 2 km, free 3 km => Rp0
  const r2 = previewWithDistance(2.0)
  assert.equal(r2.canCheckout, true)
  assert.equal(r2.billableKm, 0)
  assert.equal(r2.deliveryFee, 0)

  // 3 km, free 3 km => Rp0
  const r3 = previewWithDistance(3.0)
  assert.equal(r3.canCheckout, true)
  assert.equal(r3.billableKm, 0)
  assert.equal(r3.deliveryFee, 0)

  // 3.2 km, free 3 km => 1 billable km => Rp2,000
  const r32 = previewWithDistance(3.2)
  assert.equal(r32.canCheckout, true)
  assert.equal(r32.billableKm, 1)
  assert.equal(r32.deliveryFee, 2000)

  // 5.0 km, free 3 km => 2 billable km => Rp4,000
  const r5 = previewWithDistance(5.0)
  assert.equal(r5.canCheckout, true)
  assert.equal(r5.billableKm, 2)
  assert.equal(r5.deliveryFee, 4000)

  // 5.4 km, free 3 km => 3 billable km => Rp6,000
  const r54 = previewWithDistance(5.4)
  assert.equal(r54.canCheckout, true)
  assert.equal(r54.billableKm, 3)
  assert.equal(r54.deliveryFee, 6000)

  // Above max radius (8.5 km > 8 km) => rejected
  const rOut = previewWithDistance(8.5)
  assert.equal(rOut.canCheckout, false)
  assert.equal(rOut.status, 'out_of_range')

  // Missing Admin tariff => blocked, NOT Rp0
  const rMissingTariff = previewWithDistance(2.0, { adminFeePerKm: null })
  assert.equal(rMissingTariff.canCheckout, false)
  assert.equal(rMissingTariff.status, 'missing_tariff')
  assert.equal(rMissingTariff.deliveryFee, null)

  // Missing coordinates => blocked
  const rMissingCoords = calculateDeliveryPreview({
    storeLat: null,
    storeLon: 107.61,
    addressLat: -6.89,
    addressLon: 107.61,
    freeRadiusKm: 3,
    maxRadiusKm: 8,
    adminFeePerKm: 2000,
  })
  assert.equal(rMissingCoords.canCheckout, false)
  assert.equal(rMissingCoords.status, 'missing_coordinates')
})

test('Geodesic distance returns 0 for identical coordinates and null when incomplete', () => {
  assert.equal(calculateDistanceKm(-6.89, 107.61, -6.89, 107.61), 0)
  assert.equal(calculateDistanceKm(-6.89, null, -6.9, 107.62), null)
})

test('Currency formatting formats IDR consistently', () => {
  assert.equal(formatIDR(0), 'Rp0')
  assert.equal(formatIDR(72000), 'Rp72.000')
  assert.equal(formatIDR('28000.00'), 'Rp28.000')
})

test('WhatsApp normalization handles Indonesian phone numbers as strings', () => {
  assert.equal(normalizeWhatsAppDigits('0812-3456-7890'), '6281234567890')
  assert.equal(formatIndonesianPhone('081234567890'), '+6281234567890')
  assert.equal(
    buildWhatsAppUrl('081234567890', 'Hello Warung'),
    'https://wa.me/6281234567890?text=Hello%20Warung',
  )
})

test('All 19 approved categories are mapped to English presentation labels', () => {
  assert.equal(Object.keys(CATEGORY_ENGLISH_BY_SLUG).length, 19)
  assert.equal(getCategoryLabel({ slug: 'kebutuhan-pokok', name: 'Kebutuhan Pokok' }), 'Daily Essentials')
  assert.equal(getCategoryLabel({ slug: 'nasi-lauk', name: 'Nasi & Lauk' }), 'Rice & Side Dishes')
})
