import { test } from '@japa/runner'
import { bookingDailyPrice } from '#services/vehicle_features_service'

test.group('vehicle chauffeur', () => {
  test('sans chauffeur : prix du véhicule', ({ assert }) => {
    assert.equal(bookingDailyPrice({ dailyPrice: 25000, chauffeurDailyPrice: 15000 }, false), 25000)
  })

  test('avec chauffeur : prix + supplément', ({ assert }) => {
    assert.equal(bookingDailyPrice({ dailyPrice: 25000, chauffeurDailyPrice: 15000 }, true), 40000)
  })

  test('chauffeur demandé mais indisponible : erreur 422', ({ assert }) => {
    assert.throws(
      () => bookingDailyPrice({ dailyPrice: 25000, chauffeurDailyPrice: null }, true),
      'Ce véhicule ne propose pas de chauffeur.'
    )
  })
})
