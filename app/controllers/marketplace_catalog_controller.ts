import { createReadStream } from 'node:fs'
import { normalizeDeliveryOptions } from '#services/delivery_service'
import { LOYALTY_MIN_COMPLETED, normalizeLoyaltyOptions } from '#services/loyalty_service'
import { quoteVehicle } from '#services/pricing_service'
import { quoteValidator } from '#validators/marketplace'
import { bookingDailyPrice } from '#services/vehicle_features_service'
import { access } from 'node:fs/promises'
import type { HttpContext } from '@adonisjs/core/http'
import { Exception } from '@adonisjs/core/exceptions'
import Vehicle from '#models/vehicle'
import VehiclePhoto from '#models/vehicle_photo'
import City from '#models/city'
import Agency from '#models/agency'
import Setting from '#models/setting'
import { depositRule } from '#services/deposit_service'
import Rental from '#models/rental'
import RentalService from '#services/rental_service'
import MarketplaceReviewService from '#services/marketplace_review_service'
import AgencyLogoUploadService, { marketplaceLogoUrl } from '#services/agency_logo_upload_service'
import CityTransformer from '#transformers/city_transformer'
import { todayISO } from '#services/finance_service'
import { includesRent, includesSale } from '#constants/offer_types'
import { catalogOrderClauses } from '#constants/marketplace_boost'
import { createHash } from 'node:crypto'

export default class MarketplaceCatalogController {
  #rentals = new RentalService()
  #reviews = new MarketplaceReviewService()
  #logos = new AgencyLogoUploadService()

  #photoUrls(vehicle: Vehicle) {
    const photos = (vehicle.photos ?? []).map((photo) => ({
      id: photo.id,
      position: photo.position,
      url: `/api/v1/marketplace/vehicles/${vehicle.id}/photos/${photo.id}`,
    }))
    return {
      photos,
      photosCount: photos.length,
      photoUrl: photos[0]?.url ?? null,
    }
  }

  #agencyPayload(
    agency: Agency | null | undefined,
    options?: {
      settings?: Setting | null
      ratingAvg?: number | null
      ratingCount?: number
      includeTerms?: boolean
    }
  ) {
    if (!agency) return null
    const settings = options?.settings ?? null
    return {
      id: agency.id,
      name: agency.name,
      slug: agency.slug,
      isVerified: Boolean(agency.isVerified),
      city: agency.city
        ? {
            id: agency.city.id,
            name: agency.city.name,
            region: agency.city.region,
          }
        : null,
      logoUrl: settings ? marketplaceLogoUrl(agency, settings) : null,
      ...(options?.includeTerms
        ? {
            rentalConditions: settings?.rentalConditions ?? null,
            depositAmount: settings?.depositAmount ?? null,
            delivery: normalizeDeliveryOptions(settings?.deliveryOptions),
            loyalty: (() => {
              const loyalty = normalizeLoyaltyOptions(settings?.loyaltyOptions)
              return loyalty.enabled && (loyalty.loyaltyPercent > 0 || loyalty.referralPercent > 0)
                ? {
                    loyaltyPercent: loyalty.loyaltyPercent,
                    referralPercent: loyalty.referralPercent,
                    fromRental: LOYALTY_MIN_COMPLETED + 1,
                  }
                : null
            })(),
          }
        : {}),
      ratingAvg: options?.ratingAvg ?? null,
      ratingCount: options?.ratingCount ?? 0,
    }
  }

  async #settingsByAgencyIds(agencyIds: number[]) {
    const unique = [...new Set(agencyIds.filter(Boolean))]
    if (unique.length === 0) return new Map<number, Setting>()
    const rows = await Setting.query().whereIn('agencyId', unique)
    return new Map(rows.map((row) => [row.agencyId, row]))
  }

  #publishedVehicleQuery(offerType: 'rent' | 'sale' | 'both' = 'rent') {
    const query = Vehicle.query()
      .where('complianceHold', false)
      .where('marketplacePublicationStatus', 'published')
      .whereNot('status', 'Vendu')
      .whereHas('agency', (agencyQuery) => {
        agencyQuery.where('isActive', true).where('publishOnMarketplace', true)
      })

    if (offerType === 'sale') {
      query
        .whereIn('offerType', ['sale', 'both'])
        .whereIn('status', ['Disponible', 'Loué', 'À vendre'])
        .where('salePrice', '>', 0)
    } else if (offerType === 'both') {
      query.whereIn('status', ['Disponible', 'Loué', 'À vendre'])
    } else {
      // Location (défaut) : exclure les véhicules vente-only
      query.whereIn('offerType', ['rent', 'both']).whereIn('status', ['Disponible', 'Loué'])
    }

    return query
  }

  #catalogCard(vehicle: Vehicle, extras: Record<string, unknown> = {}) {
    return {
      id: vehicle.id,
      brand: vehicle.brand,
      model: vehicle.model,
      year: vehicle.year,
      color: vehicle.color,
      fuel: vehicle.fuel,
      vehicleType: vehicle.vehicleType,
      transmission: vehicle.transmission,
      seats: vehicle.seats,
      chauffeurDailyPrice: vehicle.chauffeurDailyPrice,
      dailyPrice: vehicle.dailyPrice,
      salePrice: vehicle.salePrice,
      saleNegotiable: vehicle.saleNegotiable,
      offerType: vehicle.offerType ?? 'rent',
      status: vehicle.status,
      label: vehicle.label,
      isBoosted: vehicle.isBoostLive(),
      ...extras,
      ...this.#photoUrls(vehicle),
    }
  }

  async cities({ serialize }: HttpContext) {
    const cities = await City.query().where('isActive', true).orderBy('region').orderBy('name')
    return serialize(CityTransformer.transform(cities))
  }

  async vehicles({ request, response }: HttpContext) {
    const cityId = request.input('cityId')
    const startDate = request.input('startDate')
    const endDate = request.input('endDate')
    const fuel = request.input('fuel')
    const vehicleType = request.input('vehicleType')
    const transmission = request.input('transmission')
    const minSeats = Number(request.input('minSeats')) || null
    const chauffeur = ['1', 'true'].includes(String(request.input('chauffeur') ?? ''))
    const agencyId = request.input('agencyId')
    const minPrice = request.input('minPrice')
    const maxPrice = request.input('maxPrice')
    const q = request.input('q')
    const offerTypeRaw = String(request.input('offerType') || 'rent')
    const offerType = (['rent', 'sale', 'both'].includes(offerTypeRaw) ? offerTypeRaw : 'rent') as
      'rent' | 'sale' | 'both'
    const sortRaw = String(request.input('sort') || 'price_asc')
    const sort = ['price_asc', 'price_desc', 'rating_desc'].includes(sortRaw)
      ? sortRaw
      : 'price_asc'
    const page = Math.max(1, Number(request.input('page', 1)) || 1)
    const perPage = Math.min(50, Math.max(1, Number(request.input('perPage', 12)) || 12))
    const isSaleCatalog = offerType === 'sale'

    if (!isSaleCatalog && ((startDate && !endDate) || (!startDate && endDate))) {
      throw new Exception('Indiquez les deux dates de début et de fin.', {
        status: 422,
        code: 'E_DATES_REQUIRED',
      })
    }
    if (!isSaleCatalog && startDate && endDate && endDate < startDate) {
      throw new Exception('La date de fin doit être postérieure ou égale à la date de début.', {
        status: 422,
        code: 'E_INVALID_DATES',
      })
    }

    const query = this.#publishedVehicleQuery(offerType)
    query
      .preload('agency', (aq) => aq.preload('city'))
      .preload('marque')
      .preload('modele')
      .preload('photos', (pq) => pq.orderBy('position').orderBy('id'))

    if (cityId) {
      query.whereHas('agency', (aq) => aq.where('cityId', cityId))
    }
    if (fuel) query.where('fuel', fuel)
    if (vehicleType) query.where('vehicleType', vehicleType)
    if (transmission === 'Manuelle' || transmission === 'Automatique') {
      query.where('transmission', transmission)
    }
    if (minSeats) query.where('seats', '>=', minSeats)
    // Le chauffeur n’a de sens qu’en location : ignoré au catalogue vente.
    if (chauffeur && !isSaleCatalog) {
      query.whereNotNull('chauffeurDailyPrice').whereIn('offerType', ['rent', 'both'])
    }
    if (agencyId) query.where('agencyId', Number(agencyId))
    const priceColumn = isSaleCatalog ? 'salePrice' : 'dailyPrice'
    if (minPrice !== undefined && minPrice !== null && minPrice !== '') {
      query.where(priceColumn, '>=', Number(minPrice))
    }
    if (maxPrice !== undefined && maxPrice !== null && maxPrice !== '') {
      query.where(priceColumn, '<=', Number(maxPrice))
    }
    if (q) {
      const term = `%${String(q).trim()}%`
      query.where((builder) => {
        builder
          .whereILike('brand', term)
          .orWhereILike('model', term)
          .orWhereHas('agency', (aq) => aq.whereILike('name', term))
      })
    }

    let rows: Vehicle[] = []
    let meta = {
      total: 0,
      perPage,
      currentPage: page,
      lastPage: 1,
    }

    const sortPrice = (a: Vehicle, b: Vehicle) => {
      const priceA = isSaleCatalog ? Number(a.salePrice ?? 0) : a.dailyPrice
      const priceB = isSaleCatalog ? Number(b.salePrice ?? 0) : b.dailyPrice
      return priceA - priceB
    }

    if (sort === 'rating_desc') {
      for (const clause of catalogOrderClauses({
        day: todayISO(),
        priceColumn: isSaleCatalog ? 'sale_price' : 'daily_price',
        direction: 'asc',
        interleaveBoosts: false,
        rentFirst: offerType === 'both',
      })) {
        query.orderByRaw(clause.sql, clause.bindings)
      }
      const allRows = await query.limit(200)
      rows = allRows
      const agencyRatings = await this.#reviews.aggregatesForAgencies(
        rows.map((v) => v.agencyId).filter(Boolean)
      )
      const settingsByAgency = await this.#settingsByAgencyIds(
        rows.map((v) => v.agencyId).filter(Boolean)
      )
      rows = [...rows].sort((a, b) => {
        const boostA = a.isBoostLive() ? 0 : 1
        const boostB = b.isBoostLive() ? 0 : 1
        if (boostA !== boostB) return boostA - boostB
        const ratingA = agencyRatings.get(a.agencyId)?.avg ?? -1
        const ratingB = agencyRatings.get(b.agencyId)?.avg ?? -1
        if (ratingB !== ratingA) return ratingB - ratingA
        const countA = agencyRatings.get(a.agencyId)?.count ?? 0
        const countB = agencyRatings.get(b.agencyId)?.count ?? 0
        if (countB !== countA) return countB - countA
        return sortPrice(a, b) || dailyTiebreak(a.id, b.id)
      })
      meta.total = rows.length
      meta.lastPage = Math.max(1, Math.ceil(rows.length / perPage))
      const offset = (page - 1) * perPage
      const pageRows = rows.slice(offset, offset + perPage)
      const busyIds =
        !isSaleCatalog && startDate && endDate
          ? await this.#rentals.conflictingVehicleIds(
              pageRows.map((vehicle) => vehicle.id),
              startDate,
              endDate
            )
          : null
      return response.ok({
        data: pageRows.map((vehicle) => {
          const rating = agencyRatings.get(vehicle.agencyId) ?? { avg: null, count: 0 }
          return this.#catalogCard(vehicle, {
            availableForPeriod: busyIds ? !busyIds.has(vehicle.id) : null,
            ratingAvg: rating.avg,
            ratingCount: rating.count,
            agency: this.#agencyPayload(vehicle.agency, {
              settings: settingsByAgency.get(vehicle.agencyId) ?? null,
              ratingAvg: rating.avg,
              ratingCount: rating.count,
            }),
            marque: vehicle.marque ? { id: vehicle.marque.id, name: vehicle.marque.name } : null,
            modele: vehicle.modele ? { id: vehicle.modele.id, name: vehicle.modele.name } : null,
          })
        }),
        meta,
      })
    }

    const priceOrder = sort === 'price_desc' ? 'desc' : 'asc'
    for (const clause of catalogOrderClauses({
      day: todayISO(),
      priceColumn: isSaleCatalog ? 'sale_price' : 'daily_price',
      direction: priceOrder,
      interleaveBoosts: sort === 'price_asc',
      rentFirst: offerType === 'both',
    })) {
      query.orderByRaw(clause.sql, clause.bindings)
    }
    const paginated = await query.paginate(page, perPage)
    rows = paginated.all()

    const busyIds =
      !isSaleCatalog && startDate && endDate
        ? await this.#rentals.conflictingVehicleIds(
            rows.map((vehicle) => vehicle.id),
            startDate,
            endDate
          )
        : null

    const agencyRatings = await this.#reviews.aggregatesForAgencies(
      rows.map((v) => v.agencyId).filter(Boolean)
    )
    const settingsByAgency = await this.#settingsByAgencyIds(
      rows.map((v) => v.agencyId).filter(Boolean)
    )

    return response.ok({
      data: rows.map((vehicle) => {
        const rating = agencyRatings.get(vehicle.agencyId) ?? { avg: null, count: 0 }
        return this.#catalogCard(vehicle, {
          availableForPeriod: busyIds ? !busyIds.has(vehicle.id) : null,
          ratingAvg: rating.avg,
          ratingCount: rating.count,
          agency: this.#agencyPayload(vehicle.agency, {
            settings: settingsByAgency.get(vehicle.agencyId) ?? null,
            ratingAvg: rating.avg,
            ratingCount: rating.count,
          }),
          marque: vehicle.marque ? { id: vehicle.marque.id, name: vehicle.marque.name } : null,
          modele: vehicle.modele ? { id: vehicle.modele.id, name: vehicle.modele.name } : null,
        })
      }),
      meta: {
        total: paginated.total,
        perPage: paginated.perPage,
        currentPage: paginated.currentPage,
        lastPage: paginated.lastPage,
      },
    })
  }

  async show({ params, request, response }: HttpContext) {
    const offerTypeRaw = String(request.input('offerType') || 'both')
    const offerType = (['rent', 'sale', 'both'].includes(offerTypeRaw) ? offerTypeRaw : 'both') as
      'rent' | 'sale' | 'both'

    const vehicle = await this.#publishedVehicleQuery(offerType)
      .where('id', params.id)
      .preload('agency', (aq) => aq.preload('city'))
      .preload('marque')
      .preload('modele')
      .preload('photos', (pq) => pq.orderBy('position').orderBy('id'))
      .firstOrFail()

    const settings = await Setting.current(vehicle.agencyId)
    const [agencyRating, vehicleRatings] = await Promise.all([
      this.#reviews.aggregateForAgency(vehicle.agencyId),
      this.#reviews.aggregatesForVehicles([vehicle.id]),
    ])
    const vehicleRating = vehicleRatings.get(vehicle.id) ?? { avg: null, count: 0 }

    return response.ok({
      ...this.#catalogCard(vehicle, {
        mileage: vehicle.mileage,
        ratingAvg: agencyRating.avg,
        ratingCount: agencyRating.count,
        vehicleRatingAvg: vehicleRating.avg,
        vehicleRatingCount: vehicleRating.count,
        canRent: includesRent(vehicle.offerType) && ['Disponible', 'Loué'].includes(vehicle.status),
        canBuy: includesSale(vehicle.offerType) && vehicle.status !== 'Vendu',
        agency: this.#agencyPayload(vehicle.agency, {
          settings,
          ratingAvg: agencyRating.avg,
          ratingCount: agencyRating.count,
          includeTerms: true,
        }),
        marque: vehicle.marque ? { id: vehicle.marque.id, name: vehicle.marque.name } : null,
        modele: vehicle.modele ? { id: vehicle.modele.id, name: vehicle.modele.name } : null,
        deposit: depositRule(vehicle, settings),
      }),
    })
  }

  async availability({ params, request, response }: HttpContext) {
    const startDate = request.input('startDate')
    const endDate = request.input('endDate')

    if ((startDate && !endDate) || (!startDate && endDate)) {
      throw new Exception('Indiquez les deux dates de début et de fin.', {
        status: 422,
        code: 'E_DATES_REQUIRED',
      })
    }

    if (startDate && endDate && endDate < startDate) {
      throw new Exception('La date de fin doit être postérieure ou égale à la date de début.', {
        status: 422,
        code: 'E_INVALID_DATES',
      })
    }

    const vehicle = await this.#publishedVehicleQuery().where('id', params.id).firstOrFail()

    const conflict =
      startDate && endDate ? await this.#rentals.findConflict(vehicle.id, startDate, endDate) : null

    const busyRows = await Rental.query()
      .where('vehicleId', vehicle.id)
      .whereNot('status', 'Annulée')
      .where('endDate', '>=', todayISO())
      .orderBy('startDate', 'asc')
      .orderBy('id', 'asc')

    return response.ok({
      available: !conflict,
      conflict: conflict
        ? {
            startDate: conflict.startDate.toISODate(),
            endDate: conflict.endDate.toISODate(),
            status: conflict.status,
          }
        : null,
      busyPeriods: busyRows.map((row) => ({
        startDate: row.startDate.toISODate(),
        endDate: row.endDate.toISODate(),
        status: row.status,
      })),
    })
  }

  /** Devis public : prix exact pour ces dates, avec le détail des règles appliquées. */
  async quote({ params, request }: HttpContext) {
    const payload = await request.validateUsing(quoteValidator)
    if (payload.endDate < payload.startDate) {
      throw new Exception('La date de fin doit être postérieure ou égale à la date de début.', {
        status: 422,
        code: 'E_INVALID_DATES',
      })
    }
    const vehicle = await this.#publishedVehicleQuery().where('id', params.id).firstOrFail()
    const withChauffeur = payload.withChauffeur === true
    // Lève une 422 si le chauffeur est demandé mais non proposé.
    bookingDailyPrice(vehicle, withChauffeur)
    return quoteVehicle(vehicle, payload.startDate, payload.endDate, withChauffeur)
  }

  async photoFile({ params, response }: HttpContext) {
    const vehicle = await this.#publishedVehicleQuery('both').where('id', params.id).firstOrFail()
    const photo = await VehiclePhoto.query()
      .where('id', params.photoId)
      .where('vehicleId', vehicle.id)
      .firstOrFail()

    const absolutePath = photo.path.startsWith('/') ? photo.path : `${process.cwd()}/${photo.path}`

    try {
      await access(absolutePath)
    } catch {
      throw new Exception('Photo introuvable.', { status: 404, code: 'E_PHOTO_MISSING' })
    }

    const lower = absolutePath.toLowerCase()
    if (lower.endsWith('.png')) response.header('Content-Type', 'image/png')
    else if (lower.endsWith('.webp')) response.header('Content-Type', 'image/webp')
    else response.header('Content-Type', 'image/jpeg')
    // Une photo ne change jamais sous le même identifiant : le navigateur et
    // l’optimiseur d’images du site peuvent la garder un jour, puis une semaine
    // en se revalidant en arrière-plan.
    response.header('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800')

    return response.stream(createReadStream(absolutePath))
  }

  async agencyLogo({ params, response }: HttpContext) {
    const agency = await Agency.query()
      .where('id', params.id)
      .where('isActive', true)
      .where('publishOnMarketplace', true)
      .where('canUseCustomLogo', true)
      .firstOrFail()

    const settings = await Setting.current(agency.id)
    if (!settings.logoPath) {
      throw new Exception('Logo introuvable.', { status: 404, code: 'E_AGENCY_LOGO' })
    }

    return this.#logos.streamFile(response, settings.logoPath)
  }
}

/** Même tirage du jour que `md5(id || jour)` en SQL, pour départager à note et prix égaux. */
function dailyTiebreak(idA: number, idB: number, day = todayISO()) {
  const keyA = createHash('md5').update(`${idA}${day}`).digest('hex')
  const keyB = createHash('md5').update(`${idB}${day}`).digest('hex')
  return keyA < keyB ? -1 : keyA > keyB ? 1 : idA - idB
}
