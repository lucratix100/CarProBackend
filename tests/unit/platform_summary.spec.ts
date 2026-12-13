import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import { toSummary } from '#services/platform_summary_service'

test.group('platform summary', () => {
  test('mappe les comptes vers le résumé', ({ assert }) => {
    const now = DateTime.fromISO('2026-12-13T10:00:00Z', { zone: 'utc' })
    const summary = toSummary(
      {
        agenciesTotal: 11,
        agenciesActive: 10,
        publishedVehicles: 8,
        bookings30: 5,
        bookingsPending: 2,
        accountsTotal: 40,
        accountsNew7: 3,
        pendingApplications: 1,
        pendingPublications: 4,
        pendingBoosts: 0,
        openReports: 120,
      },
      now
    )
    assert.deepEqual(summary, {
      agencies: { total: 11, active: 10 },
      catalog: { publishedVehicles: 8 },
      bookings: { last30d: 5, pending: 2 },
      accounts: { total: 40, new7d: 3 },
      queues: { applications: 1, publications: 4, boosts: 0, reports: 120 },
      generatedAt: now.toISO()!,
    })
  })

  test('les comptes manquants valent 0', ({ assert }) => {
    const summary = toSummary({}, DateTime.utc())
    assert.deepEqual(summary.queues, { applications: 0, publications: 0, boosts: 0, reports: 0 })
    assert.equal(summary.agencies.total, 0)
  })
})
