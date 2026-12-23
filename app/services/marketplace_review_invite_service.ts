import { DateTime } from 'luxon'
import logger from '@adonisjs/core/services/logger'
import mail from '@adonisjs/mail/services/main'
import db from '@adonisjs/lucid/services/db'
import ClientAccount from '#models/client_account'
import Rental from '#models/rental'
import MarketplaceReviewInvitationNotification from '#mails/marketplace_review_invitation_notification'
import { webClientBase } from '#services/agency_whatsapp_service'

/** On n’invite pas pour des locations finies depuis plus longtemps (ex. au premier déploiement). */
export const REVIEW_INVITE_MAX_AGE_DAYS = 30
/** Délai avant l’unique rappel. */
export const REVIEW_REMINDER_DELAY_DAYS = 3

type InviteState = {
  status: string
  source: string
  endDate: DateTime
  reviewInvitedAt: DateTime | null
  reviewRemindedAt: DateTime | null
}

/**
 * Que faut-il envoyer pour cette location ? (la présence d’un avis est vérifiée à part)
 */
export function reviewInvitationStep(rental: InviteState, now: DateTime): 'invite' | 'remind' | null {
  if (rental.source !== 'marketplace' || rental.status !== 'Terminée') return null
  if (!rental.reviewInvitedAt) {
    const tooOld = rental.endDate < now.minus({ days: REVIEW_INVITE_MAX_AGE_DAYS }).startOf('day')
    return tooOld ? null : 'invite'
  }
  if (rental.reviewRemindedAt) return null
  return rental.reviewInvitedAt <= now.minus({ days: REVIEW_REMINDER_DELAY_DAYS }) ? 'remind' : null
}

export function reviewUrl(rentalId: number) {
  return `${webClientBase()}/reservations?noter=${rentalId}`
}

export default class MarketplaceReviewInviteService {
  /**
   * Envoie les invitations « Notez votre location » et les rappels dus.
   * Une location n’est marquée qu’après un envoi réussi : un échec SMTP est retenté au passage suivant.
   */
  async sendDue(now = DateTime.now()) {
    const rentals = await Rental.query()
      .where('source', 'marketplace')
      .where('status', 'Terminée')
      .whereNull('reviewRemindedAt')
      .where('endDate', '>=', now.minus({ days: REVIEW_INVITE_MAX_AGE_DAYS + REVIEW_REMINDER_DELAY_DAYS + 1 }).toISODate()!)
      .whereNotIn('id', db.from('marketplace_reviews').select('rental_id'))
      .preload('client')
      .preload('vehicle', (vq) => vq.preload('agency'))

    let invited = 0
    let reminded = 0
    for (const rental of rentals) {
      const step = reviewInvitationStep(rental, now)
      if (!step) continue

      const account = rental.client
        ? await ClientAccount.query().where('clientId', rental.client.id).first()
        : null
      const email = account?.email || rental.client?.email || null
      if (!email) continue

      try {
        await mail.send(
          new MarketplaceReviewInvitationNotification({
            email,
            fullName: account?.fullName || rental.client?.fullName || null,
            vehicleLabel: rental.vehicle?.label ?? `Véhicule #${rental.vehicleId}`,
            agencyName: rental.vehicle?.agency?.name ?? null,
            startDate: rental.startDate.toISODate()!,
            endDate: rental.endDate.toISODate()!,
            reviewUrl: reviewUrl(rental.id),
            reminder: step === 'remind',
          })
        )
      } catch (error) {
        logger.error({ err: error, rentalId: rental.id, step }, '[marketplace] Échec e-mail invitation avis')
        continue
      }

      if (step === 'invite') {
        rental.reviewInvitedAt = now
        invited += 1
      } else {
        rental.reviewRemindedAt = now
        reminded += 1
      }
      await rental.save()
    }
    return { invited, reminded }
  }
}
