import { DateTime } from 'luxon'
import { Exception } from '@adonisjs/core/exceptions'
import logger from '@adonisjs/core/services/logger'
import Vehicle from '#models/vehicle'
import AdminNotificationService from '#services/admin_notification_service'
import { ADMIN_NOTIFICATION_TYPES } from '#constants/admin_notification_types'

export function parseBoostDate(value: string | null | undefined) {
  if (!value) return null
  const dt = DateTime.fromISO(value)
  return dt.isValid ? dt : null
}

export function assertBoostDateWindow(startsAt: DateTime | null, endsAt: DateTime | null) {
  if (startsAt && endsAt && endsAt < startsAt) {
    throw new Exception('La date de fin doit être postérieure à la date de début.', {
      status: 422,
      code: 'E_BOOST_DATE_WINDOW',
    })
  }
}

/** Fenêtre terminée : le jour de fin est passé. Sans date de fin, le boost reste ouvert. */
export function boostWindowEnded(vehicle: Vehicle, now = DateTime.now()) {
  if (!vehicle.boostEndsAt) return false
  return now > vehicle.boostEndsAt.endOf('day')
}

export function resetVehicleBoost(vehicle: Vehicle) {
  vehicle.boostStatus = 'none'
  vehicle.boostStartsAt = null
  vehicle.boostEndsAt = null
  vehicle.boostSubmittedAt = null
  vehicle.boostReviewedAt = null
  vehicle.boostReviewedByUserId = null
  vehicle.boostRejectionReason = null
  vehicle.boostEndNotifiedAt = null
}

/**
 * Prévient l’agence une fois, le lendemain du dernier jour d’un boost validé,
 * pour qu’elle puisse en demander un autre.
 */
export async function notifyEndedBoosts(now = DateTime.now()) {
  const vehicles = await Vehicle.query()
    .where('boostStatus', 'approved')
    .whereNotNull('boostEndsAt')
    .where('boostEndsAt', '<', now.toISODate()!)
    .whereNull('boostEndNotifiedAt')
  const notifications = new AdminNotificationService()
  let sent = 0
  for (const vehicle of vehicles) {
    try {
      if (vehicle.marketplacePublicationStatus === 'published') {
        await notifications.notifyAgencyAdmins(vehicle.agencyId, {
          type: ADMIN_NOTIFICATION_TYPES.MARKETPLACE_BOOST_ENDED,
          title: 'Boost terminé',
          body: `${vehicle.label} n’est plus mis en avant sur le catalogue. Vous pouvez demander un nouveau boost.`,
          href: '/admin/vehicles',
          meta: { vehicleId: vehicle.id },
        })
        sent++
      }
      vehicle.boostEndNotifiedAt = now
      await vehicle.save()
    } catch (error) {
      logger.warn({ err: error, vehicleId: vehicle.id }, '[boost] alerte fin de boost échouée')
    }
  }
  return { checked: vehicles.length, sent }
}

export function boostDatePayload(vehicle: Vehicle) {
  return {
    boostStatus: vehicle.boostStatus || 'none',
    boostStartsAt: vehicle.boostStartsAt?.toISODate?.() ?? null,
    boostEndsAt: vehicle.boostEndsAt?.toISODate?.() ?? null,
    boostSubmittedAt: vehicle.boostSubmittedAt?.toISO?.() ?? null,
    boostReviewedAt: vehicle.boostReviewedAt?.toISO?.() ?? null,
    boostRejectionReason: vehicle.boostRejectionReason,
    boostIsLive: vehicle.isBoostLive(),
  }
}
