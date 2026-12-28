import { test } from '@japa/runner'
import { isInSenegal, mapsLink, toSuggestions } from '#services/address_search_service'
import { normalizeDeliveryOptions, resolveDelivery } from '#services/delivery_service'

const feature = (props: Record<string, string>, lng: number, lat: number) => ({
  geometry: { coordinates: [lng, lat] as [number, number] },
  properties: props,
})

test.group('Adresses au Sénégal', () => {
  test('garde les lieux du Sénégal, sans doublons, avec un complément lisible', ({ assert }) => {
    const list = toSuggestions([
      feature(
        {
          name: 'Almadies',
          city: 'Dakar',
          state: 'Dakar',
          countrycode: 'SN',
          osm_value: 'neighbourhood',
        },
        -17.5175,
        14.7442
      ),
      feature(
        { name: 'Almadies', city: 'Dakar', state: 'Dakar', countrycode: 'SN' },
        -17.5176,
        14.7443
      ),
      feature(
        {
          name: 'Hôtel Lamantin',
          street: 'Route de Saly',
          city: 'Saly',
          state: 'Thiès',
          countrycode: 'SN',
        },
        -17.0,
        14.45
      ),
      feature({ name: 'Banjul', countrycode: 'GM' }, -16.58, 13.45),
      feature({ name: 'Paris', countrycode: 'FR' }, 2.35, 48.85),
      feature(
        { street: 'Rue 10', district: 'Médina', city: 'Dakar', countrycode: 'SN' },
        -17.45,
        14.68
      ),
    ])
    assert.deepEqual(
      list.map((s) => [s.label, s.detail]),
      [
        ['Almadies', 'Dakar'],
        ['Hôtel Lamantin', 'Route de Saly, Saly, Thiès'],
        ['Rue 10', 'Médina, Dakar'],
      ]
    )
  })

  test('cadre du Sénégal et lien carte', ({ assert }) => {
    assert.isTrue(isInSenegal(14.7167, -17.4677))
    assert.isFalse(isInSenegal(48.85, 2.35))
    assert.equal(mapsLink(14.7167, -17.4677), 'https://www.google.com/maps?q=14.716700,-17.467700')
  })

  test('la livraison garde le point GPS, et l’accepte comme adresse', ({ assert }) => {
    const options = normalizeDeliveryOptions({
      places: [{ name: 'Hôtels Saly', kind: 'hotel', price: 10000 }],
      customAddress: { enabled: true, price: 5000 },
    })
    const d = resolveDelivery(
      options,
      { place: 'custom', lat: 14.7442, lng: -17.5175 },
      { place: 'hotels-saly', details: 'Hôtel Lamantin', lat: 48.85, lng: 2.35 }
    )
    assert.equal(d.pickupDetails, 'Position GPS')
    assert.equal(d.pickupLat, 14.7442)
    // Un point hors du Sénégal est ignoré.
    assert.isNull(d.returnLat)
    const atAgency = resolveDelivery(options, { place: 'agency', lat: 14.7, lng: -17.4 }, undefined)
    assert.isNull(atAgency.pickupLat)
  })
})
