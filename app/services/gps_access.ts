import Agency from '#models/agency'
import Owner from '#models/owner'
import type User from '#models/user'
import type { UserRole } from '#models/user'
import { isGpsEnabled } from '#services/traccar_service'

/**
 * Accès au suivi GPS, en cascade :
 * 1. la plateforme (TRACCAR_ENABLED + URL + jeton) ;
 * 2. le super admin ouvre le suivi agence par agence (agencies.gps_enabled) ;
 * 3. l’agence autorise chaque propriétaire (owners.gps_access).
 * Un niveau fermé ferme tous ceux du dessous.
 */
export type GpsAccessInput = {
  platform: boolean
  role: UserRole
  agencyGpsEnabled: boolean
  ownerGpsAccess: boolean
  ownerActive: boolean
}

export function canTrack(input: GpsAccessInput): boolean {
  if (!input.platform) return false
  if (input.role === 'super_admin') return true
  if (!input.agencyGpsEnabled) return false
  if (input.role === 'owner') return input.ownerGpsAccess && input.ownerActive
  return true
}

/** Le suivi est-il ouvert à cette agence (plateforme + décision du super admin) ? */
export async function agencyCanTrack(agencyId: number, platform = isGpsEnabled()) {
  if (!platform) return false
  const agency = await Agency.find(agencyId)
  return Boolean(agency?.gpsEnabled)
}

/** Droit effectif de l’utilisateur connecté à voir des positions GPS. */
export async function gpsAccessFor(user: User, platform = isGpsEnabled()): Promise<boolean> {
  if (!platform) return false
  if (user.role === 'super_admin') return true
  if (!user.agencyId) return false
  const agency = await Agency.find(user.agencyId)
  let owner: Owner | null = null
  if (user.role === 'owner') owner = await Owner.findBy('userId', user.id)
  return canTrack({
    platform,
    role: user.role as UserRole,
    agencyGpsEnabled: Boolean(agency?.gpsEnabled),
    ownerGpsAccess: Boolean(owner?.gpsAccess),
    ownerActive: Boolean(owner?.isActive),
  })
}
