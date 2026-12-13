import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'

export type PlatformSummary = {
  agencies: { total: number; active: number }
  catalog: { publishedVehicles: number }
  bookings: { last30d: number; pending: number }
  accounts: { total: number; new7d: number }
  queues: { applications: number; publications: number; boosts: number; reports: number }
  generatedAt: string
}

type CountKey =
  | 'agenciesTotal'
  | 'agenciesActive'
  | 'publishedVehicles'
  | 'bookings30'
  | 'bookingsPending'
  | 'accountsTotal'
  | 'accountsNew7'
  | 'pendingApplications'
  | 'pendingPublications'
  | 'pendingBoosts'
  | 'openReports'

/** Met en forme les comptes bruts ; une valeur absente vaut 0. */
export function toSummary(
  counts: Partial<Record<CountKey, number>>,
  now: DateTime
): PlatformSummary {
  const n = (key: CountKey) => counts[key] ?? 0
  return {
    agencies: { total: n('agenciesTotal'), active: n('agenciesActive') },
    catalog: { publishedVehicles: n('publishedVehicles') },
    bookings: { last30d: n('bookings30'), pending: n('bookingsPending') },
    accounts: { total: n('accountsTotal'), new7d: n('accountsNew7') },
    queues: {
      applications: n('pendingApplications'),
      publications: n('pendingPublications'),
      boosts: n('pendingBoosts'),
      reports: n('openReports'),
    },
    generatedAt: now.toISO()!,
  }
}

async function count(query: ReturnType<typeof db.from>) {
  const [row] = (await query.count('* as total')) as { total?: string | number }[]
  return Number(row?.total ?? 0)
}

/** Résumé léger pour la vue d’ensemble et les compteurs du menu (sans GA). */
export async function loadPlatformSummary(): Promise<PlatformSummary> {
  const now = DateTime.utc()
  const since7 = now.minus({ days: 7 }).toSQL()!
  const since30 = now.minus({ days: 30 }).toSQL()!

  const entries = await Promise.all(
    (
      [
        ['agenciesTotal', db.from('agencies')],
        ['agenciesActive', db.from('agencies').where('is_active', true)],
        [
          'publishedVehicles',
          db.from('vehicles').where('marketplace_publication_status', 'published'),
        ],
        [
          'bookings30',
          db.from('rentals').where('source', 'marketplace').where('created_at', '>=', since30),
        ],
        [
          'bookingsPending',
          db.from('rentals').where('source', 'marketplace').where('status', 'En attente'),
        ],
        ['accountsTotal', db.from('client_accounts')],
        ['accountsNew7', db.from('client_accounts').where('created_at', '>=', since7)],
        ['pendingApplications', db.from('partner_applications').where('status', 'pending')],
        [
          'pendingPublications',
          db.from('vehicles').where('marketplace_publication_status', 'pending_review'),
        ],
        ['pendingBoosts', db.from('vehicles').where('boost_status', 'pending_review')],
        ['openReports', db.from('marketplace_reports').where('status', 'open')],
      ] as [CountKey, ReturnType<typeof db.from>][]
    ).map(async ([key, query]) => [key, await count(query)] as const)
  )

  return toSummary(Object.fromEntries(entries), now)
}
