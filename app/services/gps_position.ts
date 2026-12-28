import logger from '@adonisjs/core/services/logger'
import type Vehicle from '#models/vehicle'
import TraccarService, { TraccarError, type VehicleTracking } from '#services/traccar_service'

export type GpsPositionPayload = {
  /** Suivi activé côté serveur (TRACCAR_ENABLED + URL + jeton). */
  enabled: boolean
  /** Un traceur est associé au véhicule. */
  linked: boolean
  tracking: VehicleTracking | null
  /** Message lisible si le serveur GPS n’a pas répondu. */
  error: string | null
}

/** Réponse quand le suivi n’est pas ouvert à cet utilisateur : la carte reste masquée. */
export const GPS_CLOSED: GpsPositionPayload = Object.freeze({
  enabled: false,
  linked: false,
  tracking: null,
  error: null,
})

/** Réponse commune agence / propriétaire pour la position d’un véhicule. */
export async function gpsPositionFor(
  vehicle: Pick<Vehicle, 'id' | 'gpsDeviceId'>,
  service = new TraccarService()
): Promise<GpsPositionPayload> {
  if (!service.enabled) return GPS_CLOSED
  if (!vehicle.gpsDeviceId) return { enabled: true, linked: false, tracking: null, error: null }
  try {
    const tracking = await service.trackingFor(vehicle.gpsDeviceId)
    return {
      enabled: true,
      linked: true,
      tracking,
      error: tracking ? null : 'Traceur introuvable sur le serveur GPS',
    }
  } catch (error) {
    if (!(error instanceof TraccarError)) throw error
    logger.warn({ vehicleId: vehicle.id, err: error.message }, 'traccar position failed')
    return { enabled: true, linked: true, tracking: null, error: error.message }
  }
}
