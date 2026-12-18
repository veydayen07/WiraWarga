import assert from 'node:assert/strict'
import test from 'node:test'
import { parseNominatimAddress } from '../src/utils/geocoding.js'

test('fills street, district, city, and province when Nominatim omits state', () => {
  const parsed = parseNominatimAddress({
    display_name:
      'Jalan Medan Merdeka Utara, RW 02, Gambir, Jakarta Pusat, Daerah Khusus Ibukota Jakarta, 10110, Indonesia',
    address: {
      road: 'Jalan Medan Merdeka Utara',
      suburb: 'Gambir',
      city: 'Jakarta Pusat',
      postcode: '10110',
      country: 'Indonesia',
    },
  })

  assert.equal(parsed.address_detail, 'Jalan Medan Merdeka Utara')
  assert.equal(parsed.district, 'Gambir')
  assert.equal(parsed.city, 'Jakarta Pusat')
  assert.equal(parsed.province, 'Daerah Khusus Ibukota Jakarta')
  assert.equal(parsed.postal_code, '10110')
})

test('keeps explicit province from address.state', () => {
  const parsed = parseNominatimAddress({
    display_name: 'Jalan Kanginan I, Ketabang, Genteng, Surabaya, Jawa Timur, 60136, Indonesia',
    address: {
      road: 'Jalan Kanginan I',
      municipality: 'Genteng',
      village: 'Ketabang',
      city: 'Surabaya',
      state: 'Jawa Timur',
      postcode: '60136',
    },
  })

  assert.equal(parsed.address_detail, 'Jalan Kanginan I')
  assert.equal(parsed.district, 'Genteng')
  assert.equal(parsed.city, 'Surabaya')
  assert.equal(parsed.province, 'Jawa Timur')
})
