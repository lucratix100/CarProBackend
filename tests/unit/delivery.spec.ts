import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import { normalizeDeliveryOptions, resolveDelivery } from '#services/delivery_service'
import { rentalFinancials } from '#services/finance_service'
import { bookingWhatsappText } from '#services/agency_whatsapp_service'

const options = normalizeDeliveryOptions({
  places: [
    { name: 'Aéroport AIBD', kind: 'airport', price: 15000 },
    { name: 'Hôtels Saly', kind: 'hotel', price: 10000 },
    { name: 'Aéroport AIBD', kind: 'airport', price: 20000 },
  ],
  customAddress: { enabled: true, price: 5000 },
})

test.group('Livraison', () => {
  test('donne un identifiant stable et unique à chaque lieu', ({ assert }) => {
    assert.deepEqual(
      options.places.map((p) => p.id),
      ['aeroport-aibd', 'hotels-saly', 'aeroport-aibd-2']
    )
    // Un identifiant déjà donné est conservé à la ré-écriture.
    const again = normalizeDeliveryOptions(options)
    assert.deepEqual(again, options)
  })

  test('retrait et retour à l’agence : gratuit', ({ assert }) => {
    const d = resolveDelivery(options, undefined, { place: 'agency' })
    assert.equal(d.deliveryFee, 0)
    assert.isNull(d.pickupPlace)
    assert.isNull(d.returnPlace)
  })

  test('livraison à l’aéroport et récupération à l’hôtel : deux trajets', ({ assert }) => {
    const d = resolveDelivery(
      options,
      { place: 'aeroport-aibd', details: 'Vol AF718 · 14 h 20' },
      { place: 'hotels-saly', details: 'Hôtel Lamantin' }
    )
    assert.equal(d.deliveryFee, 25000)
    assert.equal(d.pickupPlace, 'Aéroport AIBD')
    assert.equal(d.pickupDetails, 'Vol AF718 · 14 h 20')
    assert.equal(d.returnPlace, 'Hôtels Saly')
  })

  test('adresse libre : exige l’adresse et refuse si non proposée', ({ assert }) => {
    assert.throws(() => resolveDelivery(options, { place: 'custom' }, undefined), /adresse/)
    const d = resolveDelivery(
      options,
      { place: 'custom', details: 'Almadies, villa 12' },
      undefined
    )
    assert.equal(d.deliveryFee, 5000)
    const closed = normalizeDeliveryOptions({ places: [] })
    assert.throws(
      () => resolveDelivery(closed, { place: 'custom', details: 'x' }, undefined),
      /adresse libre/
    )
    assert.throws(() => resolveDelivery(closed, { place: 'inconnu' }, undefined), /plus proposé/)
  })

  test('ignore les lieux mal formés', ({ assert }) => {
    const o = normalizeDeliveryOptions({
      places: [{ name: '  ' }, { name: 'Gare', kind: 'bateau', price: -4 }, 'x'],
      customAddress: { enabled: 'oui', price: 1000 },
    })
    assert.deepEqual(o.places, [{ id: 'gare', name: 'Gare', kind: 'zone', price: 0 }])
    assert.isFalse(o.customAddress.enabled)
  })

  test('les frais s’ajoutent au total mais pas à la part du propriétaire', async ({ assert }) => {
    const base = {
      startDate: DateTime.fromISO('2027-01-10'),
      endDate: DateTime.fromISO('2027-01-13'),
      dailyPrice: 20000,
      chauffeurDailyPrice: 0,
    }
    const without = await rentalFinancials(base, 2000, 0)
    const withDelivery = await rentalFinancials({ ...base, deliveryFee: 25000 }, 2000, 0)
    assert.equal(withDelivery.grossTotal, without.grossTotal + 25000)
    assert.equal(withDelivery.deliveryTotal, 25000)
    assert.equal(withDelivery.netTotal, without.netTotal)
  })

  test('le message WhatsApp à l’agence donne les lieux et le total avec livraison', ({
    assert,
  }) => {
    const delivery = resolveDelivery(
      options,
      { place: 'aeroport-aibd', details: 'Vol AF718' },
      { place: 'agency' }
    )
    const text = bookingWhatsappText({
      agencyName: 'Thiès Express',
      rentalId: 9,
      vehicleLabel: 'Dacia Sandero',
      plate: null,
      startDate: '2027-03-01',
      endDate: '2027-03-04',
      days: 3,
      dailyPrice: 22000,
      chauffeurDailyPrice: null,
      delivery,
      clientName: 'Awa',
      phone: '+221',
      link: 'https://x',
    })
    assert.include(text, '• Livraison : Aéroport AIBD — Vol AF718')
    assert.include(text, '• Retour : à l’agence')
    assert.match(text, /Total estimé : 81\s000/)
  })
})
