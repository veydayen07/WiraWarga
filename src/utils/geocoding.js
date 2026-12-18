const NOMINATIM_REVERSE_URL = 'https://nominatim.openstreetmap.org/reverse'
const PHOTON_REVERSE_URL = 'https://photon.komoot.io/reverse'
const DEFAULT_TIMEOUT_MS = 12000

/**
 * Nominatim sometimes omits `address.state` (notably DKI Jakarta) and only
 * puts the province in `display_name`, just before the postal code and country.
 */
function provinceFromDisplayName(displayName, city) {
  if (typeof displayName !== 'string' || !displayName.trim()) return ''
  const parts = displayName
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
  if (parts.length && /^indonesia$/i.test(parts[parts.length - 1])) parts.pop()
  if (parts.length && /^\d{5}$/.test(parts[parts.length - 1])) parts.pop()
  const candidate = parts[parts.length - 1] || ''
  if (!candidate || candidate === city) return ''
  return candidate
}

/**
 * Normalizes a Nominatim reverse-geocoding response into WiraWarga store/address fields.
 * Handles common Indonesian OSM administrative shapes (Kota, Kabupaten, DKI Jakarta, etc.).
 */
export function parseNominatimAddress(data) {
  const address = data?.address || {}

  const road =
    address.road ||
    address.pedestrian ||
    address.residential ||
    address.footway ||
    address.path ||
    ''
  const houseNumber = address.house_number || ''
  const streetFromRoad = road
    ? houseNumber && !road.includes(houseNumber)
      ? `${road} No. ${houseNumber}`
      : road
    : ''

  const displayFirstPart =
    typeof data?.display_name === 'string' ? data.display_name.split(',')[0]?.trim() || '' : ''

  const address_detail =
    streetFromRoad ||
    address.building ||
    address.amenity ||
    address.neighbourhood ||
    address.hamlet ||
    address.village ||
    displayFirstPart ||
    ''

  const explicitProvince = address.state || address.province || address.region || ''
  const cityAsProvince = address.city && address.city_district ? address.city : ''
  const inferredProvince =
    explicitProvince || cityAsProvince
      ? ''
      : provinceFromDisplayName(
          data?.display_name,
          address.city || address.county || address.town || '',
        )
  const hasExplicitState = Boolean(explicitProvince || inferredProvince)
  const province = explicitProvince || inferredProvince || cityAsProvince

  const city = hasExplicitState
    ? address.city || address.county || address.regency || address.municipality || address.town || ''
    : address.city_district || address.city || address.county || address.regency || address.town || ''

  const districtCandidates = hasExplicitState
    ? [
        address.district,
        address.city_district,
        address.municipality,
        address.town,
        address.suburb,
        address.village,
      ]
    : [
        address.district,
        address.municipality,
        address.town,
        address.suburb,
        address.village,
      ]

  const district =
    districtCandidates.find((value) => value && value !== city && value !== province) || ''

  const village = address.village || address.suburb || address.neighbourhood || address.hamlet || ''
  const postal_code = address.postcode || ''

  return {
    address_detail,
    district,
    city,
    province,
    village,
    postal_code,
    display_name: typeof data?.display_name === 'string' ? data.display_name : '',
  }
}

/**
 * Normalizes a Photon (komoot) reverse-geocoding response into WiraWarga store/address fields.
 */
export function parsePhotonAddress(data) {
  const props = data?.features?.[0]?.properties || {}
  const street = props.street || ''
  const houseNumber = props.housenumber || ''
  const streetFromRoad = street
    ? houseNumber && !street.includes(houseNumber)
      ? `${street} No. ${houseNumber}`
      : street
    : ''

  const address_detail =
    streetFromRoad || props.name || props.locality || props.district || ''
  const province = props.state || ''
  const city = props.city || props.county || ''
  const districtCandidates = [
    props.district,
    props.locality,
    props.county && props.county !== city ? props.county : '',
  ]
  const district =
    districtCandidates.find((value) => value && value !== city && value !== province) || ''
  const village = props.locality || props.district || ''
  const postal_code = props.postcode || ''

  return {
    address_detail,
    district,
    city,
    province,
    village,
    postal_code,
    display_name: [address_detail, district, city, province].filter(Boolean).join(', '),
  }
}

function hasAnyLocationField(parsed) {
  return Boolean(parsed?.address_detail || parsed?.district || parsed?.city || parsed?.province)
}

async function fetchJsonWithTimeout(url, timeoutMs) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'Accept-Language': 'id',
        'User-Agent': 'WiraWarga/1.0 (store location lookup)',
      },
    })
    if (!response.ok) {
      throw new Error(`Reverse geocoding failed with status ${response.status}.`)
    }
    return await response.json()
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Reverse-geocodes GPS coordinates into street, district, city, province, and postal code.
 * Uses OpenStreetMap Nominatim first and falls back to Photon if Nominatim is unavailable.
 */
export async function reverseGeocode(latitude, longitude, { timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const lat = Number(latitude)
  const lon = Number(longitude)
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    throw new Error('Invalid GPS coordinates.')
  }

  const nominatimUrl =
    `${NOMINATIM_REVERSE_URL}?format=jsonv2&lat=${encodeURIComponent(lat)}` +
    `&lon=${encodeURIComponent(lon)}&addressdetails=1&zoom=18&accept-language=id`

  try {
    const data = await fetchJsonWithTimeout(nominatimUrl, timeoutMs)
    const parsed = parseNominatimAddress(data)
    if (hasAnyLocationField(parsed)) return parsed
  } catch {
    // Fall through to Photon backup
  }

  const photonUrl =
    `${PHOTON_REVERSE_URL}?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`
  const fallbackData = await fetchJsonWithTimeout(photonUrl, timeoutMs)
  const parsedFallback = parsePhotonAddress(fallbackData)
  if (!hasAnyLocationField(parsedFallback)) {
    throw new Error('No address found for these GPS coordinates.')
  }
  return parsedFallback
}
