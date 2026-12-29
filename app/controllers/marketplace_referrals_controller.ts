import type { HttpContext } from '@adonisjs/core/http'
import { Exception } from '@adonisjs/core/exceptions'
import type ClientAccount from '#models/client_account'
import Vehicle from '#models/vehicle'
import LoyaltyService from '#services/loyalty_service'
import { quoteVehicle } from '#services/pricing_service'
import { daysBetween } from '#services/finance_service'
import { bookingDailyPrice } from '#services/vehicle_features_service'
import { quoteValidator, referralClaimValidator } from '#validators/marketplace'
import { webClientBase } from '#services/agency_whatsapp_service'

/** Parrainage du client marketplace et aperçu de sa remise avant de réserver. */
export default class MarketplaceReferralsController {
  #loyalty = new LoyaltyService()

  #account(auth: HttpContext['auth']) {
    return auth.use('marketplace').getUserOrFail() as ClientAccount
  }

  async show({ auth }: HttpContext) {
    const account = this.#account(auth)
    const summary = await this.#loyalty.summary(account)
    return { ...summary, shareUrl: `${webClientBase()}/?ref=${summary.code}` }
  }

  async claim({ auth, request }: HttpContext) {
    const account = this.#account(auth)
    const { code } = await request.validateUsing(referralClaimValidator)
    const result = await this.#loyalty.claim(account, code)
    const summary = await this.#loyalty.summary(account)
    return { ...result, ...summary, shareUrl: `${webClientBase()}/?ref=${summary.code}` }
  }

  /** Remise que le client aurait sur ce véhicule et ces dates (null si aucune). */
  async discount({ auth, params, request }: HttpContext) {
    const account = this.#account(auth)
    const payload = await request.validateUsing(quoteValidator)
    if (payload.endDate < payload.startDate) {
      throw new Exception('La date de fin doit être postérieure ou égale à la date de début.', {
        status: 422,
        code: 'E_INVALID_DATES',
      })
    }
    const vehicle = await Vehicle.query()
      .where('id', params.id)
      .where('marketplacePublicationStatus', 'published')
      .firstOrFail()
    const withChauffeur = payload.withChauffeur === true
    bookingDailyPrice(vehicle, withChauffeur)
    const quote = await quoteVehicle(vehicle, payload.startDate, payload.endDate, withChauffeur)
    const discount = await this.#loyalty.quote(account, {
      agencyId: vehicle.agencyId,
      dailyPrice: quote.dailyPrice,
      days: daysBetween(payload.startDate, payload.endDate),
      commissionPerDay: Number(vehicle.commissionPerDay ?? 0),
    })
    return { discount }
  }
}
