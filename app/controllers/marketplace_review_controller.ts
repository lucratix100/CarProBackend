import type { HttpContext } from '@adonisjs/core/http'
import { Exception } from '@adonisjs/core/exceptions'
import app from '@adonisjs/core/services/app'
import db from '@adonisjs/lucid/services/db'
import { access } from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import type ClientAccount from '#models/client_account'
import MarketplaceReview from '#models/marketplace_review'
import MarketplaceReviewPhoto from '#models/marketplace_review_photo'
import Rental from '#models/rental'
import Vehicle from '#models/vehicle'
import AuditService from '#services/audit_service'
import MarketplaceReviewService from '#services/marketplace_review_service'
import { MAX_REVIEW_PHOTOS, REVIEW_PHOTO_EXTENSIONS } from '#services/review_photo_service'
import { listReviewsValidator, marketplaceReviewValidator } from '#validators/marketplace'

export default class MarketplaceReviewController {
  #reviews = new MarketplaceReviewService()

  async #account(auth: HttpContext['auth']) {
    return auth.use('marketplace').getUserOrFail() as ClientAccount
  }

  async store({ auth, params, request, response }: HttpContext) {
    const account = await this.#account(auth)
    const payload = await request.validateUsing(marketplaceReviewValidator)
    const rental = await Rental.query()
      .where('id', params.id)
      .where('clientId', account.clientId)
      .where('source', 'marketplace')
      .firstOrFail()

    // Envoi en multipart quand le client joint des photos (champ « photos »).
    const photos = request
      .files('photos', { size: '4mb', extnames: REVIEW_PHOTO_EXTENSIONS })
      .slice(0, MAX_REVIEW_PHOTOS + 1)

    const { review } = await this.#reviews.createForBooking(
      rental,
      account.clientId,
      {
        cleanliness: payload.cleanliness,
        punctuality: payload.punctuality,
        vehicleCondition: payload.vehicleCondition,
        communication: payload.communication,
      },
      payload.comment ?? null,
      photos
    )

    return response.created(this.#reviews.serialize(review, rental))
  }

  /** Avis de l’agence (toutes ses voitures) affichés sur l’annonce, la note du véhicule à part. */
  async forVehicle({ params, response }: HttpContext) {
    const vehicle = await Vehicle.query()
      .where('id', params.id)
      .whereIn('status', ['Disponible', 'Loué'])
      .where('complianceHold', false)
      .where('marketplacePublicationStatus', 'published')
      .whereHas('agency', (aq) => {
        aq.where('isActive', true).where('publishOnMarketplace', true)
      })
      .preload('agency')
      .firstOrFail()

    const [agencyRating, vehicleRating, reviews] = await Promise.all([
      this.#reviews.aggregateForAgency(vehicle.agencyId),
      this.#reviews.aggregatesForVehicles([vehicle.id]).then((m) => m.get(vehicle.id)!),
      this.#reviews.listForAgency(vehicle.agencyId, 30),
    ])

    return response.ok({
      agencyRating,
      vehicleRating,
      data: reviews,
    })
  }

  /** Photo d’un avis publié. Un avis masqué par la modération ne sert plus ses photos. */
  async photoFile({ params, response }: HttpContext) {
    const photo = await MarketplaceReviewPhoto.query()
      .where('id', params.photoId)
      .where('reviewId', params.id)
      .whereIn('reviewId', db.from('marketplace_reviews').select('id').where('status', 'published'))
      .firstOrFail()
    return this.#stream(photo, response, 'public, max-age=3600, stale-while-revalidate=86400')
  }

  /** Super admin : toutes les photos, y compris celles d’un avis masqué. */
  async moderationPhotoFile({ params, response }: HttpContext) {
    const photo = await MarketplaceReviewPhoto.query()
      .where('id', params.photoId)
      .where('reviewId', params.id)
      .firstOrFail()
    return this.#stream(photo, response, 'private, no-store')
  }

  async #stream(photo: MarketplaceReviewPhoto, response: HttpContext['response'], cache: string) {
    const absolutePath = app.makePath(photo.path)
    try {
      await access(absolutePath)
    } catch {
      throw new Exception('Photo introuvable.', { status: 404, code: 'E_PHOTO_MISSING' })
    }
    response.header('Content-Type', 'image/jpeg')
    response.header('Cache-Control', cache)
    return response.stream(createReadStream(absolutePath))
  }

  /** Super admin : derniers avis, pour modérer textes et photos. */
  async index({ request, response }: HttpContext) {
    const filters = await request.validateUsing(listReviewsValidator)
    const page = filters.page ?? 1
    const perPage = filters.perPage ?? 20
    const query = MarketplaceReview.query()
      .preload('photos')
      .preload('client', (q) => q.select('id', 'fullName'))
      .preload('vehicle', (q) => q.select('id', 'brand', 'model'))
      .preload('agency', (q) => q.select('id', 'name'))
      .orderBy('id', 'desc')
    if (filters.status) query.where('status', filters.status)
    if (filters.withPhotos) query.whereHas('photos', () => {})
    const result = await query.paginate(page, perPage)
    const rows = await this.#reviews.serializeMany(result.all())
    return response.ok({
      data: rows.map((row) => ({
        ...row,
        agencyName: result.all().find((r) => r.id === row.id)?.agency?.name ?? null,
        photos: row.photos.map((photo) => ({
          id: photo.id,
          url: `/marketplace-reviews/${row.id}/photos/${photo.id}`,
        })),
      })),
      meta: {
        total: result.total,
        perPage: result.perPage,
        currentPage: result.currentPage,
        lastPage: result.lastPage,
      },
    })
  }

  async hide(ctx: HttpContext) {
    return this.#moderate(ctx, 'hidden')
  }

  async publish(ctx: HttpContext) {
    return this.#moderate(ctx, 'published')
  }

  async #moderate(
    { auth, params, request, response }: HttpContext,
    status: 'published' | 'hidden'
  ) {
    const review = await MarketplaceReview.query()
      .where('id', params.id)
      .preload('agency', (q) => q.select('id', 'name'))
      .firstOrFail()
    const previous = review.status
    if (previous !== status) {
      await this.#reviews.setStatus(review, status)
      await new AuditService().log({
        actor: auth.use('api').getUserOrFail(),
        agencyId: review.agencyId,
        action: status === 'hidden' ? 'marketplace_review.hide' : 'marketplace_review.publish',
        module: 'marketplace',
        entityType: 'marketplace_review',
        entityId: review.id,
        oldValues: { status: previous },
        newValues: { status },
        summary: `Avis n°${review.id} (${review.agency?.name ?? 'agence'}) ${status === 'hidden' ? 'masqué' : 'republié'} par la modération`,
        ip: request.ip(),
      })
    }
    return response.ok({ id: review.id, status: review.status })
  }
}
