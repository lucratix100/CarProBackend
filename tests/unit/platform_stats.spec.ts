import { test } from '@japa/runner'
import { DateTime } from 'luxon'

test.group('statistiques plateforme', () => {
  test('les 6 derniers mois sont tous présents, dans l’ordre, à 0 si vides', async ({ assert }) => {
    const { fillMonthlySeries } = await import('#services/platform_stats_service')
    const now = DateTime.fromISO('2026-12-23T10:00:00Z', { zone: 'utc' })
    const series = fillMonthlySeries(
      {
        bookings: [
          { month: '2026-12', total: '4' },
          { month: '2026-09', total: 2 },
        ],
        accounts: [{ month: '2026-12', total: 7 }],
        saleRequests: [],
      },
      now,
      6
    )
    assert.deepEqual(
      series.map((row) => row.month),
      ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12']
    )
    assert.deepEqual(series[5], { month: '2026-12', bookings: 4, accounts: 7, saleRequests: 0 })
    assert.deepEqual(series[2], { month: '2026-09', bookings: 2, accounts: 0, saleRequests: 0 })
    // Mois hors fenêtre ignoré
    const old = fillMonthlySeries(
      { bookings: [{ month: '2025-01', total: 9 }], accounts: [], saleRequests: [] },
      now,
      6
    )
    assert.equal(
      old.reduce((sum, row) => sum + row.bookings, 0),
      0
    )
  })

  test('évolution en pourcentage par rapport à la période précédente', async ({ assert }) => {
    const { percentChange } = await import('#services/platform_stats_service')
    assert.equal(percentChange(150, 100), 50)
    assert.equal(percentChange(50, 100), -50)
    assert.equal(percentChange(0, 0), 0)
    // Pas de base de comparaison : on ne calcule pas de pourcentage
    assert.isNull(percentChange(10, 0))
  })

  test('répartition des réservations : tous les statuts, dans l’ordre du parcours', async ({
    assert,
  }) => {
    const { toStatusBreakdown } = await import('#services/platform_stats_service')
    const breakdown = toStatusBreakdown([
      { status: 'Annulée', total: '1' },
      { status: 'En attente', total: 3 },
    ])
    assert.deepEqual(breakdown, [
      { status: 'En attente', count: 3 },
      { status: 'Réservée', count: 0 },
      { status: 'En cours', count: 0 },
      { status: 'Terminée', count: 0 },
      { status: 'Annulée', count: 1 },
    ])
  })
})
