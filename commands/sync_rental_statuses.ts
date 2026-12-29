import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import RentalService from '#services/rental_service'
import MarketplaceFavoriteNotifyService from '#services/marketplace_favorite_notify_service'
import MarketplaceReviewInviteService from '#services/marketplace_review_invite_service'
import { notifyEndedBoosts } from '#services/marketplace_boost_service'
import OwnerMonthlyStatementService from '#services/owner_monthly_statement_service'

export default class SyncRentalStatuses extends BaseCommand {
  static commandName = 'rentals:sync-statuses'
  static description =
    'Met à jour les statuts des locations, invite les clients à noter, envoie les alertes favoris, fin de boost et relevés mensuels'

  static options: CommandOptions = {
    startApp: true,
  }

  async run() {
    const service = new RentalService()
    const updated = await service.syncStatusesFromDates()
    this.logger.success(`${updated} location(s) mise(s) à jour`)

    const notify = new MarketplaceFavoriteNotifyService()
    const result = await notify.notifyDueFavorites()
    this.logger.info(`Alertes favoris : ${result.sent} email(s), ${result.reset} réarmée(s)`)

    // Après le passage en « Terminée » ci-dessus : inviter les clients à noter l’agence.
    const reviews = await new MarketplaceReviewInviteService().sendDue()
    this.logger.info(`Avis : ${reviews.invited} invitation(s), ${reviews.reminded} rappel(s)`)

    const boosts = await notifyEndedBoosts()
    this.logger.info(`Boosts terminés : ${boosts.sent} agence(s) prévenue(s)`)

    // Du 1er au 7 du mois : relevé du mois précédent aux propriétaires (agences qui l’ont activé).
    const statements = await new OwnerMonthlyStatementService().sendDue()
    if (statements.period) {
      this.logger.info(
        `Relevés ${statements.period} : ${statements.sent} envoyé(s), ${statements.skipped} sans objet, ${statements.failed} échec(s)`
      )
    }
  }
}
