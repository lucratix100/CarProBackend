import { DateTime } from 'luxon'
import type Rental from '#models/rental'
import Setting from '#models/setting'

export type RentalFinancials = {
  days: number
  /** Total HT (prix/jour × jours) */
  grossTotal: number
  commission: number
  /** Supplément chauffeur (prix/jour × jours) : revient à l’agence. */
  chauffeurTotal: number
  /** Livraison / récupération (montant fixe) : revient à l’agence. */
  deliveryTotal: number
  /** Remise fidélité / parrainage : déduite du total et de la commission de l’agence. */
  discountTotal: number
  netTotal: number
  netDailyPrice: number
  tvaRate: number
  tva: number
  /** Total TTC (HT + TVA) — référentiel client / paiements */
  ttc: number
}

/** Day count in 24h periods (end exclusive). Always >= 1. Ex: 20→25 = 5 days. */
export function daysBetween(start: DateTime | string, end: DateTime | string) {
  const a = typeof start === 'string' ? DateTime.fromISO(start) : start.startOf('day')
  const b = typeof end === 'string' ? DateTime.fromISO(end) : end.startOf('day')
  if (!a.isValid || !b.isValid) return 1
  return Math.max(1, Math.floor(b.diff(a, 'days').days))
}

export function todayISO() {
  return DateTime.now().toISODate()!
}

/**
 * Borne exclusive d'occupation calendaire.
 * Fin exclusive (12→13 occupe le 12, libre le 13). Si start===end (1 jour facturé),
 * occupe [start, start+1).
 */
export function occupancyEndExclusive(startDate: string, endDate: string) {
  if (endDate > startDate) return endDate
  return DateTime.fromISO(startDate).plus({ days: 1 }).toISODate()!
}

/** Chevauchement de périodes avec fin exclusive (turnover le jour de retour autorisé). */
export function rentalsOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
) {
  return startA < occupancyEndExclusive(startB, endB) && occupancyEndExclusive(startA, endA) > startB
}

export type ComputedRentalStatus = 'Réservée' | 'En cours' | 'Terminée'

/** Statut dérivé des dates (hors Annulée). Fin exclusive : terminée dès le jour de retour. */
export function resolveRentalStatus(
  startDate: string,
  endDate: string,
  today: string = todayISO()
): ComputedRentalStatus {
  const occupiedUntil = occupancyEndExclusive(startDate, endDate)
  if (occupiedUntil <= today) return 'Terminée'
  if (startDate <= today && occupiedUntil > today) return 'En cours'
  return 'Réservée'
}

export function invoiceAmounts(amountHt: number, tvaRate: number) {
  const tva = Math.round(amountHt * tvaRate)
  const ttc = amountHt + tva
  return { amountHt, tva, ttc, tvaRate }
}

export async function rentalFinancials(
  rental: Pick<Rental, 'startDate' | 'endDate' | 'dailyPrice'> & {
    agencyId?: number
    /** Commission figée à la création de la location. */
    commissionPerDay?: number | null
    /** Supplément chauffeur inclus dans dailyPrice ; fourni par l’agence. */
    chauffeurDailyPrice?: number | null
    /** Frais de livraison fixes, ajoutés au total, hors part du propriétaire. */
    deliveryFee?: number | null
    /** Remise figée (FCFA), prise sur la commission : la part du propriétaire ne bouge pas. */
    discountAmount?: number | null
  },
  commissionPerDay?: number,
  tvaRate?: number
): Promise<RentalFinancials> {
  let commissionDay = commissionPerDay
  let rate = tvaRate

  if (
    commissionDay === undefined &&
    rental.commissionPerDay !== undefined &&
    rental.commissionPerDay !== null
  ) {
    commissionDay = Number(rental.commissionPerDay)
  }

  if (commissionDay === undefined || rate === undefined) {
    if (!rental.agencyId) {
      throw new Error(
        'agencyId requis pour charger les paramètres financiers, ou passer commissionPerDay et tvaRate.'
      )
    }
    const settings = await Setting.current(rental.agencyId)
    commissionDay = Number(commissionDay ?? settings.commissionPerDay)
    rate = Number(rate ?? settings.tvaRate)
  }

  const days = daysBetween(rental.startDate, rental.endDate)
  const deliveryTotal = Math.max(0, Math.round(Number(rental.deliveryFee ?? 0)))
  const fullCommission = Number(commissionDay) * days
  // La remise ne dépasse jamais la commission de l’agence.
  const discountTotal = Math.min(
    Math.max(0, Math.round(Number(rental.discountAmount ?? 0))),
    Math.max(0, fullCommission)
  )
  const grossTotal = rental.dailyPrice * days + deliveryTotal - discountTotal
  const commission = fullCommission - discountTotal
  const chauffeurDay = Number(rental.chauffeurDailyPrice ?? 0)
  const chauffeurTotal = chauffeurDay * days
  // Le propriétaire touche le loyer hors chauffeur et livraison, moins la commission.
  const netTotal = Math.max(0, grossTotal - deliveryTotal - chauffeurTotal - commission)
  const netDailyPrice = Math.max(0, rental.dailyPrice - chauffeurDay - Number(commissionDay))
  const tax = invoiceAmounts(grossTotal, Number(rate))

  return {
    days,
    grossTotal,
    commission,
    chauffeurTotal,
    deliveryTotal,
    discountTotal,
    netTotal,
    netDailyPrice,
    tvaRate: tax.tvaRate,
    tva: tax.tva,
    ttc: tax.ttc,
  }
}
