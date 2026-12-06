const EARTH_RADIUS_KM = 6371.0088

function toRadians(deg) {
  return (deg * Math.PI) / 180
}

/**
 * Computes geodesic distance in km matching PostgreSQL public.distance_km()
 * rounded to 3 decimal places.
 * @param {number|string|null|undefined} lat1
 * @param {number|string|null|undefined} lon1
 * @param {number|string|null|undefined} lat2
 * @param {number|string|null|undefined} lon2
 * @returns {number|null}
 */
export function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  if (
    lat1 === null ||
    lat1 === undefined ||
    lon1 === null ||
    lon1 === undefined ||
    lat2 === null ||
    lat2 === undefined ||
    lon2 === null ||
    lon2 === undefined ||
    lat1 === '' ||
    lon1 === '' ||
    lat2 === '' ||
    lon2 === ''
  ) {
    return null
  }
  const a1 = Number(lat1)
  const o1 = Number(lon1)
  const a2 = Number(lat2)
  const o2 = Number(lon2)
  if (![a1, o1, a2, o2].every(Number.isFinite)) return null

  const dLat = toRadians(a2 - a1)
  const dLon = toRadians(o2 - o1)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a1)) * Math.cos(toRadians(a2)) * Math.sin(dLon / 2) ** 2
  const clamped = Math.min(1, Math.max(0, h))
  const km = EARTH_RADIUS_KM * 2 * Math.asin(Math.sqrt(clamped))
  return Math.round(km * 1000) / 1000
}

/**
 * Authoritative MVP 1.2 delivery fee preview calculation.
 * Never defaults a missing Admin tariff to 0.
 */
export function calculateDeliveryPreview({
  storeLat,
  storeLon,
  addressLat,
  addressLon,
  freeRadiusKm,
  maxRadiusKm,
  adminFeePerKm,
}) {
  if (adminFeePerKm === null || adminFeePerKm === undefined || adminFeePerKm === '') {
    return {
      status: 'missing_tariff',
      canCheckout: false,
      message: 'Delivery pricing is temporarily unavailable because the Admin tariff has not been configured.',
      distanceKm: null,
      billableKm: 0,
      deliveryFee: null,
    }
  }

  if (maxRadiusKm === null || maxRadiusKm === undefined || Number(maxRadiusKm) <= 0) {
    return {
      status: 'missing_store_radius',
      canCheckout: false,
      message: 'This store has not configured its delivery coverage radius yet.',
      distanceKm: null,
      billableKm: 0,
      deliveryFee: null,
    }
  }

  const distanceKm = calculateDistanceKm(storeLat, storeLon, addressLat, addressLon)
  if (distanceKm === null) {
    return {
      status: 'missing_coordinates',
      canCheckout: false,
      message: 'Store and delivery address coordinates are required to calculate delivery coverage.',
      distanceKm: null,
      billableKm: 0,
      deliveryFee: null,
    }
  }

  const freeRadius = Number(freeRadiusKm || 0)
  const maxRadius = Number(maxRadiusKm)
  const rate = Number(adminFeePerKm)

  if (distanceKm > maxRadius) {
    return {
      status: 'out_of_range',
      canCheckout: false,
      message: 'This address is outside this store\'s delivery area.',
      distanceKm,
      billableKm: 0,
      deliveryFee: null,
    }
  }

  if (distanceKm <= freeRadius) {
    return {
      status: 'free',
      canCheckout: true,
      message: 'Free Delivery — Covered by Seller',
      distanceKm,
      billableKm: 0,
      deliveryFee: 0,
    }
  }

  const extraDistance = Math.max(0, Number((distanceKm - freeRadius).toFixed(6)))
  const billableKm = Math.ceil(extraDistance)
  const deliveryFee = Math.round(billableKm * rate)

  return {
    status: 'paid',
    canCheckout: true,
    message: `Delivery fee calculated beyond ${freeRadius} km free radius`,
    distanceKm,
    billableKm,
    deliveryFee,
  }
}
