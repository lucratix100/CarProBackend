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

test.group('vehicle plate', () => {
  test('immatriculation obligatoire à la location, facultative à la vente', async ({ assert }) => {
    const { assertPlateForRent } = await import('#services/vehicle_features_service')
    assert.doesNotThrow(() => assertPlateForRent('sale', null))
    assert.doesNotThrow(() => assertPlateForRent('rent', 'AA-123-BB'))
    assert.throws(() => assertPlateForRent('rent', null))
    assert.throws(() => assertPlateForRent('both', ''))
  })

  test('suffixe vide sans immatriculation', async ({ assert }) => {
    const { plateSuffix } = await import('#services/vehicle_features_service')
    assert.equal(plateSuffix('AA-123-BB'), ' (AA-123-BB)')
    assert.equal(plateSuffix('AA-123-BB', 'dot'), ' · AA-123-BB')
    assert.equal(plateSuffix(null), '')
  })
})

test.group('vehicle plate validation', () => {
  test('le validateur accepte un véhicule sans immatriculation', async ({ assert }) => {
    const { createVehicleValidator } = await import('#validators/vehicle')
    const base = {
      marqueId: 1,
      modeleId: 1,
      fuel: 'Essence',
      vehicleType: 'SUV',
      status: 'Disponible',
      offerType: 'sale',
      dailyPrice: 0,
      salePrice: 8000000,
    }
    const withNull = await createVehicleValidator.validate({ ...base, plate: null })
    assert.isNull(withNull.plate)
    const without = await createVehicleValidator.validate(base)
    assert.isUndefined(without.plate)
  })
})

test.group('chauffeur revenue', () => {
  test('le supplément chauffeur revient à l’agence, pas au propriétaire', async ({ assert }) => {
    const { DateTime } = await import('luxon')
    const { rentalFinancials } = await import('#services/finance_service')
    const finance = await rentalFinancials(
      {
        startDate: DateTime.fromISO('2026-12-01'),
        endDate: DateTime.fromISO('2026-12-03'),
        dailyPrice: 40000,
        chauffeurDailyPrice: 15000,
      },
      5000,
      0
    )
    assert.equal(finance.days, 2)
    assert.equal(finance.grossTotal, 80000)
    assert.equal(finance.chauffeurTotal, 30000)
    // (40 000 − 15 000 − 5 000) × 2
    assert.equal(finance.netTotal, 40000)
    assert.equal(finance.netDailyPrice, 20000)
  })
})
