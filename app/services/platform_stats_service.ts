import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'

/** Statuts d’une réservation, dans l’ordre du parcours client. */
const BOOKING_STATUSES = ['En attente', 'Réservée', 'En cours', 'Terminée', 'Annulée'] as const

const SERIES_MONTHS = 6

type MonthRow = { month: string; total: string | number }

export type PlatformStats = {
  /** Activité mensuelle du marketplace, du plus ancien au mois en cours */
  monthly: { month: string; bookings: number; accounts: number; saleRequests: number }[]
  /** Réservations marketplace des 90 derniers jours, par statut */
  bookingStatuses: { status: string; count: number }[]
  /** Réservations marketplace non annulées des 30 derniers jours vs les 30 précédents */
  bookings30: {
    count: number
    previousCount: number
    countChange: number | null
    /** Montant HT (jours × prix jour, chauffeur compris) */
    volume: number
    previousVolume: number
    volumeChange: number | null
  }
  sales30: { requests: number; sold: number; interests: number }
  catalog: { rent: number; sale: number; both: number }
  topAgencies: { id: number; name: string; bookings: number; publishedVehicles: number }[]
  topCities: { name: string; publishedVehicles: number }[]
  generatedAt: string
}

/** Complète la série : un point par mois sur la fenêtre, à 0 quand il n’y a rien. */
export function fillMonthlySeries(
  rows: { bookings: MonthRow[]; accounts: MonthRow[]; saleRequests: MonthRow[] },
  now: DateTime,
  months = SERIES_MONTHS
): PlatformStats['monthly'] {
  const index = (list: MonthRow[]) => new Map(list.map((row) => [row.month, Number(row.total)]))
  const bookings = index(rows.bookings)
  const accounts = index(rows.accounts)
  const saleRequests = index(rows.saleRequests)

  const start = now.startOf('month').minus({ months: months - 1 })
  return Array.from({ length: months }, (_, i) => {
    const month = start.plus({ months: i }).toFormat('yyyy-MM')
    return {
      month,
      bookings: bookings.get(month) ?? 0,
      accounts: accounts.get(month) ?? 0,
      saleRequests: saleRequests.get(month) ?? 0,
    }
  })
}

/** Évolution en % (arrondie) ; null quand la période précédente est vide. */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null
  return Math.round(((current - previous) / previous) * 100)
}

export function toStatusBreakdown(rows: { status: string; total: string | number }[]) {
  const counts = new Map(rows.map((row) => [row.status, Number(row.total)]))
  return BOOKING_STATUSES.map((status) => ({ status, count: counts.get(status) ?? 0 }))
}

const marketplaceRentals = () => db.from('rentals').where('source', 'marketplace')

/** Montant HT d’une location : jours (au moins 1) × (prix jour + chauffeur), plus la livraison, moins la remise. */
const VOLUME_SQL =
  'COALESCE(SUM(GREATEST(1, end_date - start_date) * (daily_price + chauffeur_daily_price) + delivery_fee - discount_amount), 0)'

async function monthly(query: ReturnType<typeof db.from>, since: string): Promise<MonthRow[]> {
  return query
    .where('created_at', '>=', since)
    .select(db.raw(`to_char(created_at, 'YYYY-MM') as month`))
    .count('* as total')
    .groupByRaw(`to_char(created_at, 'YYYY-MM')`)
}

async function bookingsWindow(from: string, to: string) {
  const [row] = await marketplaceRentals()
    .whereNot('status', 'Annulée')
    .where('created_at', '>=', from)
    .where('created_at', '<', to)
    .select(db.raw('COUNT(*) as total'), db.raw(`${VOLUME_SQL} as volume`))
  return { count: Number(row?.total ?? 0), volume: Number(row?.volume ?? 0) }
}

async function countOf(query: ReturnType<typeof db.from>) {
  const [row] = (await query.count('* as total')) as { total?: string | number }[]
  return Number(row?.total ?? 0)
}

/** Statistiques détaillées de la vue d’ensemble super admin. */
export async function loadPlatformStats(): Promise<PlatformStats> {
  const now = DateTime.utc()
  const seriesStart = now
    .startOf('month')
    .minus({ months: SERIES_MONTHS - 1 })
    .toSQL()!
  const since30 = now.minus({ days: 30 }).toSQL()!
  const since60 = now.minus({ days: 60 }).toSQL()!
  const since90 = now.minus({ days: 90 }).toSQL()!
  const nowSql = now.toSQL()!

  const [
    bookingsByMonth,
    accountsByMonth,
    salesByMonth,
    statusRows,
    current,
    previous,
    saleRequests,
    sold,
    interests,
    catalogRows,
    agencyRows,
    cityRows,
  ] = await Promise.all([
    monthly(marketplaceRentals(), seriesStart),
    monthly(db.from('client_accounts'), seriesStart),
    monthly(db.from('vehicle_sales').whereNotNull('client_account_id'), seriesStart),
    marketplaceRentals()
      .where('created_at', '>=', since90)
      .select('status')
      .count('* as total')
      .groupBy('status'),
    bookingsWindow(since30, nowSql),
    bookingsWindow(since60, since30),
    countOf(
      db.from('vehicle_sales').whereNotNull('client_account_id').where('created_at', '>=', since30)
    ),
    countOf(db.from('vehicle_sales').where('status', 'sold').where('sold_at', '>=', since30)),
    countOf(db.from('marketplace_interests').where('created_at', '>=', since30)),
    db
      .from('vehicles')
      .where('marketplace_publication_status', 'published')
      .select('offer_type')
      .count('* as total')
      .groupBy('offer_type'),
    db
      .from('agencies')
      .where('agencies.is_active', true)
      .select('agencies.id', 'agencies.name')
      .select(
        db.raw(
          `(SELECT COUNT(*) FROM rentals r WHERE r.agency_id = agencies.id
             AND r.source = 'marketplace' AND r.status <> 'Annulée' AND r.created_at >= ?) as bookings`,
          [since30]
        ),
        db.raw(
          `(SELECT COUNT(*) FROM vehicles v WHERE v.agency_id = agencies.id
             AND v.marketplace_publication_status = 'published') as published`
        )
      )
      .orderByRaw('bookings DESC, published DESC, agencies.name ASC')
      .limit(5),
    db
      .from('vehicles')
      .join('agencies', 'agencies.id', 'vehicles.agency_id')
      .join('cities', 'cities.id', 'agencies.city_id')
      .where('vehicles.marketplace_publication_status', 'published')
      .select('cities.name')
      .count('* as total')
      .groupBy('cities.name')
      .orderBy('total', 'desc')
      .limit(5),
  ])

  const catalog = { rent: 0, sale: 0, both: 0 }
  for (const row of catalogRows as { offer_type: string; total: string | number }[]) {
    const key = (row.offer_type || 'rent') as keyof typeof catalog
    if (key in catalog) catalog[key] += Number(row.total)
  }

  return {
    monthly: fillMonthlySeries(
      { bookings: bookingsByMonth, accounts: accountsByMonth, saleRequests: salesByMonth },
      now
    ),
    bookingStatuses: toStatusBreakdown(statusRows as { status: string; total: string | number }[]),
    bookings30: {
      count: current.count,
      previousCount: previous.count,
      countChange: percentChange(current.count, previous.count),
      volume: current.volume,
      previousVolume: previous.volume,
      volumeChange: percentChange(current.volume, previous.volume),
    },
    sales30: { requests: saleRequests, sold, interests },
    catalog,
    topAgencies: (agencyRows as { id: number; name: string; bookings: string; published: string }[])
      .filter((row) => Number(row.bookings) > 0 || Number(row.published) > 0)
      .map((row) => ({
        id: row.id,
        name: row.name,
        bookings: Number(row.bookings),
        publishedVehicles: Number(row.published),
      })),
    topCities: (cityRows as { name: string; total: string | number }[]).map((row) => ({
      name: row.name,
      publishedVehicles: Number(row.total),
    })),
    generatedAt: now.toISO()!,
  }
}
