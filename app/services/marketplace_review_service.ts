import { Exception } from '@adonisjs/core/exceptions'
import db from '@adonisjs/lucid/services/db'
import MarketplaceReview from '#models/marketplace_review'
import Rental from '#models/rental'
import RentalService from '#services/rental_service'
import { resolveRentalStatus, todayISO } from '#services/finance_service'
import type { MultipartFile } from '@adonisjs/bodyparser/types'
import MarketplaceReviewPhoto from '#models/marketplace_review_photo'
import {
  removeReviewPhotoFile,
  reviewAuthorName,
  storeReviewPhoto,
  validateReviewPhotos,
} from '#services/review_photo_service'

export type ReviewCriteria = {
  cleanliness: number
  punctuality: number
  vehicleCondition: number
  communication: number
}

export type RatingAggregate = {
  avg: number | null
  count: number
}

function clampScore(value: number) {
  return Math.min(5, Math.max(1, Math.round(value)))
}

export function overallFromCriteria(criteria: ReviewCriteria) {
  const avg =
    (criteria.cleanliness +
      criteria.punctuality +
      criteria.vehicleCondition +
      criteria.communication) /
    4
  return Math.round(avg * 100) / 100
}

export default class MarketplaceReviewService {
  #rentals = new RentalService()

  serialize(review: MarketplaceReview, rental?: Pick<Rental, 'startDate' | 'endDate'> | null) {
    const photos = review.$preloaded.photos ? review.photos : []
    const client = review.$preloaded.client ? review.client : null
    const vehicle = review.$preloaded.vehicle ? review.vehicle : null
    return {
      id: review.id,
      rentalId: review.rentalId,
      agencyId: review.agencyId,
      vehicleId: review.vehicleId,
      overallScore: Number(review.overallScore),
      cleanliness: review.cleanliness,
      punctuality: review.punctuality,
      vehicleCondition: review.vehicleCondition,
      communication: review.communication,
      comment: review.comment,
      status: review.status,
      createdAt: review.createdAt?.toISO() ?? null,
      /** Toujours vrai : un avis n’existe que pour une location marketplace terminée. */
      verified: true,
      authorName: client ? reviewAuthorName(client.fullName) : null,
      vehicleLabel: vehicle ? [vehicle.brand, vehicle.model].filter(Boolean).join(' ') : null,
      rentalStartDate: rental?.startDate?.toISODate() ?? null,
      rentalEndDate: rental?.endDate?.toISODate() ?? null,
      photos: [...photos]
        .sort((a, b) => a.position - b.position)
        .map((photo) => ({
          id: photo.id,
          url: `/api/v1/marketplace/reviews/${review.id}/photos/${photo.id}`,
        })),
    }
  }

  #withDetails() {
    return MarketplaceReview.query()
      .preload('photos')
      .preload('client', (q) => q.select('id', 'fullName'))
      .preload('vehicle', (q) => q.select('id', 'brand', 'model'))
  }

  async loadDetails(review: MarketplaceReview) {
    await review.load('photos')
    await review.load('client', (q) => q.select('id', 'fullName'))
    await review.load('vehicle', (q) => q.select('id', 'brand', 'model'))
    return review
  }

  async serializeMany(reviews: MarketplaceReview[]) {
    const ids = [...new Set(reviews.map((r) => r.rentalId))]
    const rentals = ids.length
      ? await Rental.query().whereIn('id', ids).select('id', 'startDate', 'endDate')
      : []
    const byId = new Map(rentals.map((r) => [r.id, r]))
    return reviews.map((r) => this.serialize(r, byId.get(r.rentalId) ?? null))
  }

  async aggregateForAgency(agencyId: number): Promise<RatingAggregate> {
    const map = await this.aggregatesForAgencies([agencyId])
    return map.get(agencyId) ?? { avg: null, count: 0 }
  }

  async aggregatesForAgencies(agencyIds: number[]): Promise<Map<number, RatingAggregate>> {
    const map = new Map<number, RatingAggregate>()
    const unique = [...new Set(agencyIds.filter(Boolean))]
    for (const id of unique) {
      map.set(id, { avg: null, count: 0 })
    }
    if (unique.length === 0) return map

    const rows = await db
      .from('marketplace_reviews')
      .whereIn('agency_id', unique)
      .where('status', 'published')
      .groupBy('agency_id')
      .select('agency_id')
      .avg('overall_score as avg')
      .count('* as total')

    for (const row of rows) {
      const agencyId = Number(row.agency_id)
      const count = Number(row.total || 0)
      const avg = count === 0 ? null : Math.round(Number(row.avg) * 10) / 10
      map.set(agencyId, { avg, count })
    }
    return map
  }

  async aggregatesForVehicles(vehicleIds: number[]): Promise<Map<number, RatingAggregate>> {
    const map = new Map<number, RatingAggregate>()
    const unique = [...new Set(vehicleIds.filter(Boolean))]
    for (const id of unique) {
      map.set(id, { avg: null, count: 0 })
    }
    if (unique.length === 0) return map

    const rows = await db
      .from('marketplace_reviews')
      .whereIn('vehicle_id', unique)
      .where('status', 'published')
      .groupBy('vehicle_id')
      .select('vehicle_id')
      .avg('overall_score as avg')
      .count('* as total')

    for (const row of rows) {
      const vehicleId = Number(row.vehicle_id)
      const count = Number(row.total || 0)
      const avg = count === 0 ? null : Math.round(Number(row.avg) * 10) / 10
      map.set(vehicleId, { avg, count })
    }
    return map
  }

  async listForAgency(agencyId: number, limit = 20) {
    const reviews = await this.#withDetails()
      .where('agencyId', agencyId)
      .where('status', 'published')
      .orderBy('id', 'desc')
      .limit(limit)
    return this.serializeMany(reviews)
  }

  async listForVehicle(vehicleId: number, limit = 20) {
    const reviews = await this.#withDetails()
      .where('vehicleId', vehicleId)
      .where('status', 'published')
      .orderBy('id', 'desc')
      .limit(limit)
    return this.serializeMany(reviews)
  }

  async findByRentalIds(rentalIds: number[]) {
    if (rentalIds.length === 0) return new Map<number, MarketplaceReview>()
    const reviews = await MarketplaceReview.query().whereIn('rentalId', rentalIds).preload('photos')
    return new Map(reviews.map((r) => [r.rentalId, r]))
  }

  /**
   * Recalcule le statut calendaire d’une location confirmée (hors En attente / Annulée).
   */
  async syncRentalStatus(rental: Rental) {
    if (['Annulée', 'En attente'].includes(rental.status)) return rental

    const startDate = rental.startDate.toISODate()!
    const endDate = rental.endDate.toISODate()!
    const next = resolveRentalStatus(startDate, endDate, todayISO())
    if (rental.status === next) return rental

    rental.status = next
    await rental.save()
    await this.#rentals.syncVehicleStatus(rental.vehicleId)
    await this.#rentals.upsertInvoiceForRental(rental)
    return rental
  }

  async createForBooking(
    rental: Rental,
    clientId: number,
    criteria: ReviewCriteria,
    comment?: string | null,
    photoFiles: MultipartFile[] = []
  ) {
    validateReviewPhotos(photoFiles)
    await this.syncRentalStatus(rental)

    if (rental.clientId !== clientId) {
      throw new Exception('Cette réservation ne vous appartient pas.', {
        status: 403,
        code: 'E_REVIEW_FORBIDDEN',
      })
    }
    if (rental.source !== 'marketplace') {
      throw new Exception('Seules les locations marketplace peuvent être notées.', {
        status: 422,
        code: 'E_REVIEW_SOURCE',
      })
    }
    if (rental.status !== 'Terminée') {
      throw new Exception('Vous pourrez noter cette location une fois terminée.', {
        status: 422,
        code: 'E_REVIEW_NOT_READY',
      })
    }

    const existing = await MarketplaceReview.query().where('rentalId', rental.id).first()
    if (existing) {
      throw new Exception('Vous avez déjà noté cette réservation.', {
        status: 422,
        code: 'E_REVIEW_EXISTS',
      })
    }

    const payload = {
      cleanliness: clampScore(criteria.cleanliness),
      punctuality: clampScore(criteria.punctuality),
      vehicleCondition: clampScore(criteria.vehicleCondition),
      communication: clampScore(criteria.communication),
    }

    const review = await MarketplaceReview.create({
      rentalId: rental.id,
      clientId,
      agencyId: rental.agencyId,
      vehicleId: rental.vehicleId,
      overallScore: String(overallFromCriteria(payload)),
      cleanliness: payload.cleanliness,
      punctuality: payload.punctuality,
      vehicleCondition: payload.vehicleCondition,
      communication: payload.communication,
      comment: comment?.trim() ? comment.trim().slice(0, 2000) : null,
      status: 'published',
    })

    const stored: string[] = []
    try {
      for (const [position, file] of photoFiles.entries()) {
        const path = await storeReviewPhoto(file, review.id, position)
        stored.push(path)
        await MarketplaceReviewPhoto.create({ reviewId: review.id, path, position })
      }
    } catch (error) {
      // Tout ou rien : le client renvoie son avis plutôt qu’un avis à moitié enregistré.
      await review.delete()
      await Promise.all(stored.map((path) => removeReviewPhotoFile(path)))
      throw error
    }

    await this.loadDetails(review)
    return { review, rental }
  }

  /** Masque ou republie un avis (modération super admin). */
  async setStatus(review: MarketplaceReview, status: 'published' | 'hidden') {
    review.status = status
    await review.save()
    return review
  }
}
