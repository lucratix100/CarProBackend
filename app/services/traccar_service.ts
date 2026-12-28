import env from '#start/env'

/**
 * Suivi GPS via un serveur Traccar (https://www.traccar.org/api-reference/).
 *
 * Chaque véhicule peut porter `gpsDeviceId` : l’identifiant (uniqueId, souvent l’IMEI)
 * du traceur déclaré dans Traccar. Tout reste inactif tant que TRACCAR_ENABLED n’est pas
 * à true et que l’URL et le jeton ne sont pas renseignés.
 */

export type TraccarConfig = { enabled: boolean; url: string | null; token: string | null }

export type VehiclePosition = {
  latitude: number
  longitude: number
  /** Vitesse en km/h (Traccar la donne en nœuds). */
  speedKmh: number
  /** Cap en degrés (0 = nord). */
  course: number
  /** Heure du dernier point GPS, ISO 8601. */
  fixedAt: string | null
  address: string | null
  /** Contact moteur, si le traceur le remonte. */
  ignition: boolean | null
}

export type VehicleTracking = {
  status: 'online' | 'offline' | 'unknown'
  lastUpdate: string | null
  position: VehiclePosition | null
}

type TraccarDevice = {
  id: number
  uniqueId: string
  status?: string
  lastUpdate?: string | null
  positionId?: number | null
}

type TraccarPosition = {
  latitude: number
  longitude: number
  speed?: number
  course?: number
  fixTime?: string | null
  address?: string | null
  attributes?: Record<string, unknown>
}

export class TraccarError extends Error {}

const KNOT_TO_KMH = 1.852

export function traccarConfig(): TraccarConfig {
  const url = env.get('TRACCAR_URL')?.replace(/\/+$/, '') || null
  const token = env.get('TRACCAR_TOKEN')?.release() || null
  return { enabled: env.get('TRACCAR_ENABLED') === true, url, token }
}

/** Le suivi est disponible seulement s’il est activé et entièrement configuré. */
export function isGpsEnabled(config: TraccarConfig = traccarConfig()): boolean {
  return config.enabled && Boolean(config.url) && Boolean(config.token)
}

/** Normalise l’identifiant saisi (espaces retirés) ; vide → null. */
export function normalizeDeviceId(value: string | null | undefined): string | null {
  const id = (value ?? '').replace(/\s+/g, '')
  return id.length ? id : null
}

export function mapTracking(
  device: TraccarDevice,
  position: TraccarPosition | null
): VehicleTracking {
  const status =
    device.status === 'online' || device.status === 'offline' ? device.status : 'unknown'
  const ignition = position?.attributes?.ignition
  return {
    status,
    lastUpdate: device.lastUpdate ?? null,
    position: position
      ? {
          latitude: position.latitude,
          longitude: position.longitude,
          speedKmh: Math.round((position.speed ?? 0) * KNOT_TO_KMH),
          course: Math.round(position.course ?? 0),
          fixedAt: position.fixTime ?? null,
          address: position.address ?? null,
          ignition: typeof ignition === 'boolean' ? ignition : null,
        }
      : null,
  }
}

export default class TraccarService {
  constructor(private config: TraccarConfig = traccarConfig()) {}

  get enabled() {
    return isGpsEnabled(this.config)
  }

  async #get<T>(path: string): Promise<T> {
    if (!this.enabled) throw new TraccarError('Suivi GPS désactivé')
    let response: Response
    try {
      response = await fetch(`${this.config.url}${path}`, {
        headers: { Authorization: `Bearer ${this.config.token}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(8000),
      })
    } catch {
      throw new TraccarError('Serveur GPS injoignable')
    }
    if (!response.ok) throw new TraccarError(`Serveur GPS : réponse ${response.status}`)
    return (await response.json()) as T
  }

  /** Dernière position connue du traceur, ou null s’il n’existe pas dans Traccar. */
  async trackingFor(deviceId: string): Promise<VehicleTracking | null> {
    const devices = await this.#get<TraccarDevice[]>(
      `/api/devices?uniqueId=${encodeURIComponent(deviceId)}`
    )
    const device = devices.find((d) => d.uniqueId === deviceId) ?? devices[0]
    if (!device) return null
    if (!device.positionId) return mapTracking(device, null)
    const positions = await this.#get<TraccarPosition[]>(`/api/positions?id=${device.positionId}`)
    return mapTracking(device, positions[0] ?? null)
  }
}
