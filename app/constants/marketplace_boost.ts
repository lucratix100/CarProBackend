export const MARKETPLACE_BOOST_STATUSES = [
  'none',
  'pending_review',
  'approved',
  'rejected',
] as const

export type MarketplaceBoostStatus = (typeof MARKETPLACE_BOOST_STATUSES)[number]

/** Tri catalogue : boost approuvé et dans sa fenêtre de dates en premier. Les deux `?` sont la date du jour. */
export const BOOST_LIVE_ORDER_SQL = `
  CASE
    WHEN boost_status = 'approved'
      AND (boost_starts_at IS NULL OR boost_starts_at <= ?)
      AND (boost_ends_at IS NULL OR boost_ends_at >= ?)
    THEN 0
    ELSE 1
  END
`

/**
 * Ordre du catalogue qui tourne chaque jour, pour qu’aucune annonce ne reste
 * toujours en tête ou toujours en bas :
 * - boostés d’abord ; au tri par défaut, une voiture par agence à chaque tour,
 *   dans un ordre tiré au sort chaque jour ;
 * - puis le prix demandé ;
 * - à prix égal, un ordre tiré au sort chaque jour ;
 * - l’identifiant en dernier recours, pour que les pages ne se chevauchent pas.
 *
 * Le tirage du jour est `md5(id || jour)` : stable toute la journée (même ordre
 * d’une page à l’autre, cache utile) et différent le lendemain.
 */
export type CatalogOrderClause = { sql: string; bindings: (string | number)[] }

export function catalogOrderClauses(options: {
  day: string
  priceColumn: 'daily_price' | 'sale_price'
  direction: 'asc' | 'desc'
  /** Tri par défaut : alterner les agences parmi les boostés. */
  interleaveBoosts: boolean
  /** Catalogue « Tous » : les locations avant les voitures seulement à vendre. */
  rentFirst?: boolean
}): CatalogOrderClause[] {
  const { day, priceColumn, direction, interleaveBoosts, rentFirst = false } = options
  const live = { sql: BOOST_LIVE_ORDER_SQL, bindings: [day, day] }
  const clauses: CatalogOrderClause[] = [{ sql: `${live.sql} asc`, bindings: live.bindings }]

  if (interleaveBoosts) {
    clauses.push(
      {
        // Rang de la voiture dans son agence (1, 2, 3…) : un tour par agence.
        sql: `CASE WHEN ${live.sql} = 0 THEN ROW_NUMBER() OVER (
          PARTITION BY ${live.sql}, vehicles.agency_id
          ORDER BY md5(vehicles.id::text || ?::text)
        ) END asc nulls last`,
        bindings: [...live.bindings, ...live.bindings, day],
      },
      {
        // Dans chaque tour, l’ordre des agences change aussi chaque jour.
        sql: `CASE WHEN ${live.sql} = 0 THEN md5(vehicles.agency_id::text || ?::text) END asc nulls last`,
        bindings: [...live.bindings, day],
      }
    )
  }

  if (rentFirst) {
    // Sinon le prix par jour à 0 des voitures à vendre les place devant les locations.
    clauses.push({ sql: `CASE WHEN vehicles.offer_type = 'sale' THEN 1 ELSE 0 END asc`, bindings: [] })
  }

  clauses.push(
    { sql: `vehicles.${priceColumn} ${direction} nulls last`, bindings: [] },
    { sql: `md5(vehicles.id::text || ?::text) asc`, bindings: [day] },
    { sql: `vehicles.id asc`, bindings: [] }
  )
  return clauses
}
