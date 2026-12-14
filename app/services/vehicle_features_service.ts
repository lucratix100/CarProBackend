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
