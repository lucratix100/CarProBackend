import { Exception } from '@adonisjs/core/exceptions'

export const TRANSMISSIONS = ['Manuelle', 'Automatique'] as const
export type Transmission = (typeof TRANSMISSIONS)[number]

/** Prix journalier d’une réservation : supplément chauffeur ajouté si demandé. */
export function bookingDailyPrice(
  vehicle: { dailyPrice: number; chauffeurDailyPrice: number | null },
  withChauffeur: boolean
): number {
  const base = Number(vehicle.dailyPrice || 0)
  if (!withChauffeur) return base
  if (vehicle.chauffeurDailyPrice === null || vehicle.chauffeurDailyPrice === undefined) {
    throw new Exception('Ce véhicule ne propose pas de chauffeur.', {
      status: 422,
      code: 'E_CHAUFFEUR_UNAVAILABLE',
    })
  }
  return base + Number(vehicle.chauffeurDailyPrice)
}

/** « (AA-123-BB) » à insérer après un libellé ; vide si le véhicule n’a pas d’immatriculation. */
export function plateSuffix(plate: string | null | undefined, separator: 'parens' | 'dot' = 'parens') {
  if (!plate) return ''
  return separator === 'parens' ? ` (${plate})` : ` · ${plate}`
}

/** Immatriculation obligatoire dès que le véhicule est proposé à la location. */
export function assertPlateForRent(offerType: string | null | undefined, plate: string | null | undefined) {
  if ((offerType === 'rent' || offerType === 'both' || !offerType) && !plate) {
    throw new Exception('L’immatriculation est obligatoire pour un véhicule proposé à la location.', {
      status: 422,
      code: 'E_PLATE_REQUIRED',
    })
  }
}
