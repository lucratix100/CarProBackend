import { createReadStream } from 'node:fs'
import { quoteVehicle } from '#services/pricing_service'
import { quoteValidator } from '#validators/marketplace'
import AdminNotificationService, {
  type AdminNotifyPayload,
} from '#services/admin_notification_service'
import { ADMIN_NOTIFICATION_TYPES } from '#constants/admin_notification_types'
import logger from '@adonisjs/core/services/logger'
import { assertPlateForRent, plateSuffix } from '#services/vehicle_features_service'
import { access } from 'node:fs/promises'
import { DateTime } from 'luxon'
import type { HttpContext } from '@adonisjs/core/http'
import { Exception } from '@adonisjs/core/exceptions'
import Vehicle from '#models/vehicle'
import VehicleSale from '#models/vehicle_sale'
import VehiclePhoto from '#models/vehicle_photo'
import MarketplaceFavorite from '#models/marketplace_favorite'
import Owner from '#models/owner'
import Marque from '#models/marque'
import Modele from '#models/modele'
import Maintenance from '#models/maintenance'
import VehicleTransformer from '#transformers/vehicle_transformer'
import OwnerNotificationService from '#services/owner_notification_service'
import VehicleComplianceService from '#services/vehicle_compliance_service'
import VehicleSummaryService from '#services/vehicle_summary_service'
import VehiclePhotoUploadService, {
  VEHICLE_PHOTOS_MAX,
  VEHICLE_PHOTOS_MIN,
} from '#services/vehicle_photo_upload_service'
import Agency from '#models/agency'
import Setting from '#models/setting'
import { depositRule } from '#services/deposit_service'
import { agencyCanTrack } from '#services/gps_access'
import { gpsPositionFor, GPS_CLOSED } from '#services/gps_position'
import { normalizeDeviceId } from '#services/traccar_service'
import MarketplacePublicationModerationService from '#services/marketplace_publication_moderation_service'
import { OWNER_NOTIFICATION_TYPES } from '#constants/owner_notification_types'
import { isExpenseApplied, isOwnerCharge } from '#services/maintenance_expense_service'
import {
  complianceDocumentsForVehicles,
  complianceKindLabel,
  complianceSpentOn,
  isComplianceCostApplied,
} from '#services/compliance_document_service'
import { createVehicleValidator, updateVehicleValidator } from '#validators/vehicle'
import AgencyPlanService from '#services/agency_plan_service'
import AuditService from '#services/audit_service'
import ValidationService, { pendingValidationResponse } from '#services/validation_service'
import { assertVehicleDeletable } from '#services/vehicle_deletion_guard'
import { isPaginatedRequest, paginationMeta, readPage } from '#services/pagination'
import { whereVisibleCatalog } from '#services/catalog_scope'
import { includesRent, includesSale } from '#constants/offer_types'
import { requestMarketplaceBoostValidator } from '#validators/marketplace_boost'
import {
  assertBoostDateWindow,
  boostWindowEnded,
  parseBoostDate,
  resetVehicleBoost,
} from '#services/marketplace_boost_service'

function toDate(value: string | null | undefined) {
  if (value === undefined) return undefined
  if (value === null || value === '') return null
  return DateTime.fromISO(value)
}

async function resolveMarqueModele(marqueId: number, modeleId: number, agencyId: number) {
  const marqueQuery = Marque.query().where('id', marqueId)
  whereVisibleCatalog(marqueQuery, agencyId)
  const marque = await marqueQuery.firstOrFail()

  const modeleQuery = Modele.query().where('id', modeleId).where('marqueId', marqueId)
  whereVisibleCatalog(modeleQuery, agencyId)
  const modele = await modeleQuery.first()

  if (!modele) {
    throw new Exception('Ce modèle n’appartient pas à la marque sélectionnée.', {
      status: 422,
      code: 'E_MODELE_MARQUE_MISMATCH',
    })
  }

  return { marque, modele }
}

async function safeNotify(
  ownerId: number | null | undefined,
  payload: Parameters<OwnerNotificationService['notify']>[1]
) {
  if (!ownerId) return
  try {
    await new OwnerNotificationService().notify(ownerId, payload)
  } catch {
    // ignore notification failures
  }
}

export default class VehiclesController {
  #photos = new VehiclePhotoUploadService()
  #moderation = new MarketplacePublicationModerationService()
  #audit = new AuditService()
  #validation = new ValidationService()
  #plan = new AgencyPlanService()

  async #requireRereviewIfPublished(vehicle: Vehicle) {
    if (vehicle.marketplacePublicationStatus !== 'published') return false
    vehicle.marketplacePublicationStatus = 'pending_review'
    vehicle.marketplaceSubmittedAt = DateTime.now()
    vehicle.marketplaceReviewedAt = null
    vehicle.marketplaceReviewedByUserId = null
    vehicle.marketplaceRejectionReason = null
    vehicle.marketplaceIsRereview = true
    await vehicle.save()
    await this.#moderation.logEvent({
      vehicle,
      action: 'rereview_requested',
    })
    await this.#notifySuper({
      type: ADMIN_NOTIFICATION_TYPES.MARKETPLACE_PUBLICATION_REQUEST,
      title: 'Annonce modifiée à revalider',
      body: `${vehicle.label} a été modifié par son agence et attend une nouvelle validation.`,
      href: '/super/publications',
      meta: { vehicleId: vehicle.id, agencyId: vehicle.agencyId, rereview: true },
    })
    return true
  }

  /** Alerte super admin : ne bloque jamais l’action de l’agence. */
  async #notifySuper(payload: AdminNotifyPayload) {
    try {
      await new AdminNotificationService().notifySuperAdmins(payload)
    } catch (error) {
      logger.warn({ err: error }, '[super] notification échouée')
    }
  }

  #photoPayload(vehicle: Vehicle) {
    const photos = (vehicle.photos ?? []).map((photo) => ({
      id: photo.id,
      position: photo.position,
      url: `/vehicles/${vehicle.id}/photos/${photo.id}`,
    }))
    return {
      photos,
      photosCount: photos.length,
      photoUrl: photos[0]?.url ?? vehicle.photoUrl ?? null,
    }
  }

  async #withPhotos(vehicle: Vehicle, serialize: HttpContext['serialize']) {
    const serialized = await serialize(VehicleTransformer.transform(vehicle))
    const base =
      serialized && typeof serialized === 'object' && 'data' in serialized
        ? (serialized as { data: Record<string, unknown> }).data
        : (serialized as Record<string, unknown>)
    try {
      await vehicle.load('createdBy')
      await vehicle.load('updatedBy')
    } catch {
      // ignore
    }
    return {
      ...base,
      ...this.#photoPayload(vehicle),
      createdBy: vehicle.createdBy
        ? { id: vehicle.createdBy.id, fullName: vehicle.createdBy.fullName }
        : null,
      updatedBy: vehicle.updatedBy
        ? { id: vehicle.updatedBy.id, fullName: vehicle.updatedBy.fullName }
        : null,
    }
  }

  async #loadVehicle(id: number | string, agencyId: number) {
    return Vehicle.query()
      .where('id', id)
      .where('agencyId', agencyId)
      .preload('owner', (ownerQuery) => ownerQuery.preload('user'))
      .preload('marque')
      .preload('modele')
      .preload('photos', (q) => q.orderBy('position', 'asc').orderBy('id', 'asc'))
      .firstOrFail()
  }

  async #syncCoverPhoto(vehicle: Vehicle) {
    await vehicle.load('photos', (q) => q.orderBy('position', 'asc').orderBy('id', 'asc'))
    const cover = vehicle.photos[0]
    vehicle.photoUrl = cover ? `/vehicles/${vehicle.id}/photos/${cover.id}` : null
    await vehicle.save()
  }

  async #assertOwnerInAgency(ownerId: number, agencyId: number) {
    const owner = await Owner.query().where('id', ownerId).where('agencyId', agencyId).first()
    if (!owner) {
      throw new Exception('Propriétaire introuvable pour cette agence.', {
        status: 422,
        code: 'E_OWNER_AGENCY',
      })
    }
    return owner
  }

  #vehicleFilterQuery(
    agencyId: number,
    filters: { status?: string; ownerId?: string | number; q?: string }
  ) {
    const query = Vehicle.query().where('agencyId', agencyId)
    if (filters.status) query.where('status', filters.status)
    if (filters.ownerId) query.where('ownerId', filters.ownerId)
    if (filters.q) {
      const like = `%${filters.q}%`
      query.where((builder) => {
        builder.whereILike('brand', like).orWhereILike('model', like).orWhereILike('plate', like)
      })
    }
    return query
  }

  #vehicleListQuery(
    agencyId: number,
    filters: { status?: string; ownerId?: string | number; q?: string }
  ) {
    return this.#vehicleFilterQuery(agencyId, filters)
      .preload('owner', (ownerQuery) => ownerQuery.preload('user'))
      .preload('marque')
      .preload('modele')
      .preload('photos', (photoQuery) => photoQuery.orderBy('position', 'asc').orderBy('id', 'asc'))
  }

  async #catalogSummary(
    agencyId: number,
    filters: { status?: string; ownerId?: string | number; q?: string }
  ) {
    const countOf = async (publication?: string | string[]) => {
      const query = this.#vehicleFilterQuery(agencyId, filters)
      if (typeof publication === 'string') {
        query.where('marketplacePublicationStatus', publication)
      } else if (publication) {
        query.where((builder) => {
          builder
            .whereIn('marketplacePublicationStatus', publication)
            .orWhereNull('marketplacePublicationStatus')
        })
      }
      const rows = await query.count('* as total')
      return Number(rows[0]?.$extras?.total ?? 0)
    }

    const countStatus = async (status: string) => {
      const rows = await this.#vehicleFilterQuery(agencyId, {
        ownerId: filters.ownerId,
        q: filters.q,
        status,
      }).count('* as total')
      return Number(rows[0]?.$extras?.total ?? 0)
    }

    const [total, published, pending, draft, rented, outOfService] = await Promise.all([
      countOf(),
      countOf('published'),
      countOf('pending_review'),
      countOf(['draft', 'rejected']),
      countStatus('Loué'),
      countStatus('Hors service'),
    ])
    return { total, published, pending, draft, rented, outOfService }
  }

  async #saleByVehicle(vehicleIds: number[]) {
    const unique = [...new Set(vehicleIds.filter(Boolean))]
    const map = new Map<
      number,
      { status: string; offeredPrice: number; finalPrice: number | null; agencyCommission: number }
    >()
    if (unique.length === 0) return map
    const sales = await VehicleSale.query().whereIn('vehicleId', unique).orderBy('id', 'desc')
    for (const sale of sales) {
      const current = map.get(sale.vehicleId)
      if (!current) {
        map.set(sale.vehicleId, {
          status: sale.status,
          offeredPrice: sale.offeredPrice,
          finalPrice: sale.finalPrice,
          agencyCommission: sale.agencyCommission,
        })
        continue
      }
      if (current.status !== 'sold' && sale.status === 'sold') {
        map.set(sale.vehicleId, {
          status: sale.status,
          offeredPrice: sale.offeredPrice,
          finalPrice: sale.finalPrice,
          agencyCommission: sale.agencyCommission,
        })
      }
    }
    return map
  }

  #withSale(
    row: Record<string, unknown>,
    sales: Map<
      number,
      { status: string; offeredPrice: number; finalPrice: number | null; agencyCommission: number }
    >
  ) {
    return { ...row, sale: sales.get(Number(row.id)) ?? null }
  }

  async #likesByVehicle(vehicleIds: number[]) {
    const unique = [...new Set(vehicleIds.filter(Boolean))]
    const map = new Map<number, number>()
    if (unique.length === 0) return map
    const rows = await MarketplaceFavorite.query()
      .whereIn('vehicleId', unique)
      .groupBy('vehicle_id')
      .select('vehicle_id')
      .count('* as total')
    for (const row of rows) {
      map.set(Number(row.vehicleId), Number(row.$extras.total ?? 0))
    }
    return map
  }

  #withLikes(row: Record<string, unknown>, likes: Map<number, number>) {
    const id = Number(row.id)
    return { ...row, likesCount: likes.get(id) ?? 0 }
  }

  async index({ request, serialize, agencyId }: HttpContext) {
    const status = request.input('status')
    const ownerId = request.input('ownerId')
    const q = String(request.input('q', '') || '').trim()
    const publication = String(request.input('publication', '') || '').trim()
    const filters = { status, ownerId, q: q || undefined }

    if (!isPaginatedRequest(request)) {
      const vehicles = await this.#vehicleListQuery(agencyId!, filters).orderBy('id', 'desc')
      const rows = await Promise.all(
        vehicles.map((vehicle) => this.#withPhotos(vehicle, serialize))
      )
      const ids = rows.map((row) => Number((row as unknown as Record<string, unknown>).id))
      const sales = await this.#saleByVehicle(ids)
      const likes = await this.#likesByVehicle(ids)
      return rows.map((row) =>
        this.#withLikes(this.#withSale(row as unknown as Record<string, unknown>, sales), likes)
      )
    }

    const { page, perPage } = readPage(request)
    const query = this.#vehicleListQuery(agencyId!, filters)
    // « offline » = hors catalogue : brouillons et refusés (comme le compteur `draft`).
    if (publication === 'offline') {
      query.whereIn('marketplacePublicationStatus', ['draft', 'rejected'])
    } else if (publication) {
      query.where('marketplacePublicationStatus', publication)
    }
    const paginator = await query.orderBy('id', 'desc').paginate(page, perPage)
    const data = await Promise.all(
      paginator.all().map((vehicle) => this.#withPhotos(vehicle, serialize))
    )
    const ids = data.map((row) => Number((row as unknown as Record<string, unknown>).id))
    const sales = await this.#saleByVehicle(ids)
    const likes = await this.#likesByVehicle(ids)

    return {
      data: data.map((row) =>
        this.#withLikes(this.#withSale(row as unknown as Record<string, unknown>, sales), likes)
      ),
      meta: paginationMeta(paginator, page, perPage),
      summary: await this.#catalogSummary(agencyId!, filters),
    }
  }

  async store({ request, response, serialize, auth, agencyId }: HttpContext) {
    await this.#plan.assertCanCreateVehicle(agencyId!)
    const payload = await request.validateUsing(createVehicleValidator)
    const ownerId = payload.ownerId ?? null
    if (ownerId !== null) {
      await this.#assertOwnerInAgency(ownerId, agencyId!)
    }
    if (payload.purchasePrice !== undefined && payload.purchasePrice > 0 && ownerId !== null) {
      throw new Exception(
        'Le prix d’achat ne peut être renseigné que pour un véhicule appartenant à l’agence.',
        { status: 422, code: 'E_ACHAT_AGENCY_ONLY' }
      )
    }

    const { marque, modele } = await resolveMarqueModele(
      payload.marqueId,
      payload.modeleId,
      agencyId!
    )

    const plate = payload.plate?.trim() || null
    const existing = plate
      ? await Vehicle.query().where('agencyId', agencyId!).where('plate', plate).first()
      : null
    if (existing) {
      throw new Exception('Cette immatriculation existe déjà.', {
        status: 422,
        code: 'E_PLATE_TAKEN',
      })
    }

    const offerType = payload.offerType ?? 'rent'
    assertPlateForRent(offerType, plate)
    if (includesSale(offerType) && (!payload.salePrice || Number(payload.salePrice) <= 0)) {
      throw new Exception('Indiquez un prix de vente valide.', {
        status: 422,
        code: 'E_SALE_PRICE_REQUIRED',
      })
    }

    const vehicle = await Vehicle.create({
      agencyId: agencyId!,
      ownerId,
      marqueId: marque.id,
      modeleId: modele.id,
      brand: marque.name,
      model: modele.name,
      plate,
      year: payload.year ?? null,
      color: payload.color ?? null,
      fuel: payload.fuel,
      vehicleType: payload.vehicleType,
      status: payload.status,
      offerType,
      mileage: payload.mileage ?? 0,
      transmission: payload.transmission ?? null,
      seats: payload.seats ?? null,
      chauffeurDailyPrice: payload.chauffeurDailyPrice ?? null,
      dailyPrice: payload.dailyPrice,
      salePrice: payload.salePrice ?? null,
      saleNegotiable: payload.saleNegotiable ?? true,
      depositAmount: payload.depositAmount || null,
      gpsDeviceId: normalizeDeviceId(payload.gpsDeviceId),
      commissionPerDay:
        payload.commissionPerDay ?? (await Setting.current(agencyId!)).commissionPerDay,
      insuranceCompany: payload.insuranceCompany ?? null,
      insuranceExpiresAt: toDate(payload.insuranceExpiresAt) ?? null,
      technicalVisitAt: toDate(payload.technicalVisitAt) ?? null,
      photoUrl: payload.photoUrl ?? null,
      notes: payload.notes ?? null,
      insuranceAlertStage: null,
      technicalVisitAlertStage: null,
      complianceHold: false,
      marketplacePublicationStatus: 'draft',
      marketplaceSubmittedAt: null,
      marketplaceReviewedAt: null,
      marketplaceReviewedByUserId: null,
      marketplaceRejectionReason: null,
      createdByUserId: auth.use('api').getUserOrFail().id,
      updatedByUserId: auth.use('api').getUserOrFail().id,
    })

    const actor = auth.use('api').getUserOrFail()
    await this.#audit.log({
      actor,
      agencyId: agencyId!,
      action: 'vehicle.create',
      module: 'vehicles',
      entityType: 'vehicle',
      entityId: vehicle.id,
      vehicleId: vehicle.id,
      newValues: {
        brand: vehicle.brand,
        model: vehicle.model,
        plate: vehicle.plate,
        status: vehicle.status,
        dailyPrice: vehicle.dailyPrice,
        commissionPerDay: vehicle.commissionPerDay,
      },
      summary: `Création du véhicule ${vehicle.brand} ${vehicle.model}${plateSuffix(vehicle.plate)}`,
      ip: request.ip(),
    })

    if (payload.purchasePrice !== undefined && payload.purchasePrice > 0) {
      const VehicleExpense = (await import('#models/vehicle_expense')).default
      const user = auth.use('api').getUserOrFail()
      await VehicleExpense.create({
        agencyId: agencyId!,
        vehicleId: vehicle.id,
        type: 'Achat',
        amount: payload.purchasePrice,
        spentOn: payload.purchaseDate
          ? DateTime.fromISO(payload.purchaseDate)
          : DateTime.now().startOf('day'),
        provider: null,
        notes: 'Prix d’acquisition',
        cancelledAt: null,
        cancelReason: null,
        createdByUserId: user.id,
      })
    }

    await vehicle.load('owner', (ownerQuery) => ownerQuery.preload('user'))
    await vehicle.load('marque')
    await vehicle.load('modele')
    await vehicle.load('photos', (q) => q.orderBy('position', 'asc'))

    try {
      await new VehicleComplianceService().syncVehicle(vehicle)
      await vehicle.refresh()
      await vehicle.load('owner', (ownerQuery) => ownerQuery.preload('user'))
      await vehicle.load('marque')
      await vehicle.load('modele')
      await vehicle.load('photos', (q) => q.orderBy('position', 'asc'))
    } catch {
      // ignore
    }

    await safeNotify(vehicle.ownerId, {
      type: OWNER_NOTIFICATION_TYPES.VEHICLE_ADDED,
      title: 'Véhicule ajouté à votre flotte',
      body: `${vehicle.label}${plateSuffix(vehicle.plate)} a été enregistré sous votre mandat.`,
      href: `/portal/vehicles/${vehicle.id}`,
      meta: { vehicleId: vehicle.id },
    })

    return response.created(await this.#withPhotos(vehicle, serialize))
  }

  /**
   * Dernière position GPS du véhicule (Traccar). `enabled: false` tant que le suivi
   * n’est pas ouvert (plateforme + agence autorisée par le super admin).
   */
  async position({ params, agencyId }: HttpContext) {
    const vehicle = await Vehicle.query()
      .where('id', params.id)
      .where('agencyId', agencyId!)
      .firstOrFail()
    if (!(await agencyCanTrack(agencyId!))) return GPS_CLOSED
    return gpsPositionFor(vehicle)
  }

  /** Devis selon les règles de prix de l’agence (week-end, saisons, longue durée). */
  async quote({ params, request, agencyId }: HttpContext) {
    const vehicle = await Vehicle.query()
      .where('id', params.id)
      .where('agencyId', agencyId!)
      .firstOrFail()
    const payload = await request.validateUsing(quoteValidator)
    if (payload.endDate < payload.startDate) {
      throw new Exception('La date de fin doit être postérieure ou égale à la date de début.', {
        status: 422,
        code: 'E_INVALID_DATES',
      })
    }
    return quoteVehicle(vehicle, payload.startDate, payload.endDate, payload.withChauffeur === true)
  }

  async show({ params, serialize, agencyId }: HttpContext) {
    const vehicle = await this.#loadVehicle(params.id, agencyId!)
    const row = await this.#withPhotos(vehicle, serialize)
    const likes = await this.#likesByVehicle([vehicle.id])
    return this.#withLikes(row as unknown as Record<string, unknown>, likes)
  }

  async uploadPhotos({ params, request, response, serialize, agencyId }: HttpContext) {
    const vehicle = await this.#loadVehicle(params.id, agencyId!)
    const replace = ['1', 'true', true].includes(request.input('replace'))
    const files = request.files('photos')
    const validFiles = files
      .map((file, index) => this.#photos.validateFile(file, `Photo ${index + 1}`))
      .filter(Boolean)

    if (validFiles.length === 0) {
      throw new Exception('Ajoutez au moins une photo (JPG, PNG ou WEBP).', {
        status: 422,
        code: 'E_VEHICLE_PHOTOS_REQUIRED',
      })
    }

    const currentCount = vehicle.photos.length
    if (replace || currentCount === 0) {
      if (validFiles.length < 1 || validFiles.length > VEHICLE_PHOTOS_MAX) {
        throw new Exception(`Ajoutez entre 1 et ${VEHICLE_PHOTOS_MAX} photos du véhicule.`, {
          status: 422,
          code: 'E_VEHICLE_PHOTOS_COUNT',
        })
      }
    } else if (currentCount + validFiles.length > VEHICLE_PHOTOS_MAX) {
      throw new Exception(
        `Maximum ${VEHICLE_PHOTOS_MAX} photos. Il reste ${VEHICLE_PHOTOS_MAX - currentCount} emplacement(s).`,
        { status: 422, code: 'E_VEHICLE_PHOTOS_MAX' }
      )
    }

    if (replace || currentCount === 0) {
      for (const photo of vehicle.photos) {
        await this.#photos.removeIfExists(photo.path)
        await photo.delete()
      }
    }

    const startPosition =
      replace || currentCount === 0 ? 0 : Math.max(...vehicle.photos.map((p) => p.position), -1) + 1

    for (const [index, file] of validFiles.entries()) {
      const position = startPosition + index
      const path = await this.#photos.store(file!, vehicle.id, position)
      await VehiclePhoto.create({
        vehicleId: vehicle.id,
        path,
        position,
      })
    }

    await this.#syncCoverPhoto(vehicle)
    await this.#requireRereviewIfPublished(vehicle)
    const refreshed = await this.#loadVehicle(vehicle.id, agencyId!)
    return response.ok(await this.#withPhotos(refreshed, serialize))
  }

  async photoFile({ params, response, agencyId }: HttpContext) {
    const vehicle = await Vehicle.query()
      .where('id', params.id)
      .where('agencyId', agencyId!)
      .firstOrFail()

    const photo = await VehiclePhoto.query()
      .where('id', params.photoId)
      .where('vehicleId', vehicle.id)
      .firstOrFail()

    const absolutePath = this.#photos.absolutePath(photo.path)
    try {
      await access(absolutePath)
    } catch {
      throw new Exception('Fichier introuvable sur le serveur.', {
        status: 404,
        code: 'E_VEHICLE_PHOTO_MISSING',
      })
    }

    const ext = photo.path.split('.').pop()?.toLowerCase()
    const contentType = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg'

    response.header('Content-Type', contentType)
    response.header(
      'Content-Disposition',
      `inline; filename="vehicle-${vehicle.id}-${photo.id}.${ext}"`
    )
    return response.stream(createReadStream(absolutePath))
  }

  async destroyPhoto({ params, response, serialize, agencyId }: HttpContext) {
    const vehicle = await this.#loadVehicle(params.id, agencyId!)
    const photo = vehicle.photos.find((p) => p.id === Number(params.photoId))
    if (!photo) {
      throw new Exception('Photo introuvable.', { status: 404, code: 'E_VEHICLE_PHOTO' })
    }

    const onCatalogue =
      vehicle.marketplacePublicationStatus === 'published' ||
      vehicle.marketplacePublicationStatus === 'pending_review'

    if (onCatalogue && vehicle.photos.length <= VEHICLE_PHOTOS_MIN) {
      throw new Exception(
        `Conservez au moins ${VEHICLE_PHOTOS_MIN} photos tant que l’annonce est en revue ou publiée. Remplacez-les plutôt que de supprimer.`,
        { status: 422, code: 'E_VEHICLE_PHOTOS_MIN' }
      )
    }

    await this.#photos.removeIfExists(photo.path)
    await photo.delete()
    await this.#syncCoverPhoto(vehicle)
    await this.#requireRereviewIfPublished(vehicle)
    const refreshed = await this.#loadVehicle(vehicle.id, agencyId!)
    return response.ok(await this.#withPhotos(refreshed, serialize))
  }

  /**
   * Synthèse complète d’un véhicule (locations, dépenses, KPIs).
   */
  async summary({ params, serialize, agencyId }: HttpContext) {
    const vehicle = await Vehicle.query()
      .where('id', params.id)
      .where('agencyId', agencyId!)
      .preload('owner', (ownerQuery) => ownerQuery.preload('user'))
      .firstOrFail()

    const summary = await new VehicleSummaryService().build(vehicle, { ownerView: false })
    return serialize(summary)
  }

  /**
   * Toutes les dépenses d’entretien d’un véhicule (admin).
   */
  async expenses({ params, serialize, agencyId }: HttpContext) {
    const vehicle = await Vehicle.query()
      .where('id', params.id)
      .where('agencyId', agencyId!)
      .preload('owner', (ownerQuery) => ownerQuery.preload('user'))
      .firstOrFail()

    const rows = await Maintenance.query()
      .where('vehicleId', vehicle.id)
      .whereNull('cancelledAt')
      .orderBy('performedOn', 'desc')
      .orderBy('id', 'desc')

    let totalExpenses = 0
    const expenses = rows.map((row) => {
      const cost = Number(row.cost || 0)
      const applied = isExpenseApplied(row)
      if (applied) totalExpenses += cost
      return {
        maintenanceId: row.id,
        vehicleId: row.vehicleId,
        type: row.type,
        performedOn: row.performedOn,
        cost,
        chargedTo: isOwnerCharge(vehicle.ownerId, row.chargedTo) ? 'owner' : 'agency',
        mileage: row.mileage,
        provider: row.provider,
        nextDueOn: row.nextDueOn,
        description: row.description,
        isApplied: applied,
      }
    })

    const documents = await complianceDocumentsForVehicles([vehicle.id])
    for (const row of documents) {
      const cost = Number(row.cost || 0)
      const applied = isComplianceCostApplied(row)
      if (applied) totalExpenses += cost
      expenses.push({
        maintenanceId: row.id,
        vehicleId: row.vehicleId,
        type: complianceKindLabel(row.kind),
        performedOn: complianceSpentOn(row),
        cost,
        chargedTo: isOwnerCharge(vehicle.ownerId, row.chargedTo) ? 'owner' : 'agency',
        mileage: null,
        provider: row.provider,
        nextDueOn: row.expiresOn,
        description: row.notes,
        isApplied: applied,
      })
    }

    return serialize({
      vehicle: {
        id: vehicle.id,
        label: vehicle.label,
        plate: vehicle.plate,
        brand: vehicle.brand,
        model: vehicle.model,
        ownerId: vehicle.ownerId,
        ownerName: vehicle.owner?.user?.fullName ?? null,
      },
      totalExpenses,
      count: expenses.filter((e) => e.isApplied).length,
      expenses,
    })
  }

  async update({ params, request, serialize, agencyId, auth }: HttpContext) {
    const vehicle = await Vehicle.query()
      .where('id', params.id)
      .where('agencyId', agencyId!)
      .firstOrFail()
    const payload = await request.validateUsing(updateVehicleValidator)
    const user = auth.use('api').getUserOrFail()
    const previousOwnerId = vehicle.ownerId
    const previousStatus = vehicle.status
    const previousDailyPrice = vehicle.dailyPrice
    const beforeSnapshot = {
      status: vehicle.status,
      dailyPrice: vehicle.dailyPrice,
      commissionPerDay: vehicle.commissionPerDay,
      plate: vehicle.plate,
      ownerId: vehicle.ownerId,
      mileage: vehicle.mileage,
    }

    if (payload.ownerId !== undefined && payload.ownerId !== vehicle.ownerId) {
      const gate = await this.#validation.gate({
        agencyId: agencyId!,
        actor: user,
        actionCode: 'vehicles.change_owner',
        module: 'vehicles',
        entityType: 'vehicle',
        entityId: vehicle.id,
        vehicleId: vehicle.id,
        oldValues: { ownerId: vehicle.ownerId },
        newValues: { ownerId: payload.ownerId },
        payload: { ownerId: payload.ownerId },
        summary: `Changement de propriétaire — ${vehicle.brand} ${vehicle.model}${plateSuffix(vehicle.plate)}`,
        ip: request.ip(),
      })
      if (gate.outcome === 'pending') {
        return pendingValidationResponse(gate.request)
      }
    }

    if (payload.ownerId !== undefined && payload.ownerId !== null) {
      await this.#assertOwnerInAgency(payload.ownerId, agencyId!)
    }

    if (payload.plate && payload.plate !== vehicle.plate) {
      const existing = await Vehicle.query()
        .where('agencyId', agencyId!)
        .where('plate', payload.plate)
        .whereNot('id', vehicle.id)
        .first()
      if (existing) {
        throw new Exception('Cette immatriculation existe déjà.', {
          status: 422,
          code: 'E_PLATE_TAKEN',
        })
      }
    }

    const nextMarqueId = payload.marqueId ?? vehicle.marqueId
    const nextModeleId = payload.modeleId ?? vehicle.modeleId

    if (
      (payload.marqueId !== undefined || payload.modeleId !== undefined) &&
      nextMarqueId &&
      nextModeleId
    ) {
      const { marque, modele } = await resolveMarqueModele(nextMarqueId, nextModeleId, agencyId!)
      vehicle.marqueId = marque.id
      vehicle.modeleId = modele.id
      vehicle.brand = marque.name
      vehicle.model = modele.name
    }

    const nextOfferType = payload.offerType ?? vehicle.offerType
    const nextPlate = payload.plate === undefined ? vehicle.plate : payload.plate?.trim() || null
    assertPlateForRent(nextOfferType, nextPlate)
    const nextSalePrice = payload.salePrice === undefined ? vehicle.salePrice : payload.salePrice
    if (includesSale(nextOfferType) && (!nextSalePrice || Number(nextSalePrice) <= 0)) {
      throw new Exception('Indiquez un prix de vente valide.', {
        status: 422,
        code: 'E_SALE_PRICE_REQUIRED',
      })
    }

    vehicle.merge({
      ownerId: payload.ownerId === undefined ? vehicle.ownerId : payload.ownerId,
      plate: nextPlate,
      year: payload.year === undefined ? vehicle.year : payload.year,
      color: payload.color === undefined ? vehicle.color : payload.color,
      fuel: payload.fuel ?? vehicle.fuel,
      vehicleType: payload.vehicleType ?? vehicle.vehicleType,
      status: payload.status ?? vehicle.status,
      offerType: nextOfferType,
      mileage: payload.mileage ?? vehicle.mileage,
      transmission:
        payload.transmission === undefined ? vehicle.transmission : payload.transmission,
      seats: payload.seats === undefined ? vehicle.seats : payload.seats,
      chauffeurDailyPrice:
        payload.chauffeurDailyPrice === undefined
          ? vehicle.chauffeurDailyPrice
          : payload.chauffeurDailyPrice,
      dailyPrice: payload.dailyPrice ?? vehicle.dailyPrice,
      salePrice: nextSalePrice,
      depositAmount:
        payload.depositAmount === undefined ? vehicle.depositAmount : payload.depositAmount || null,
      gpsDeviceId:
        payload.gpsDeviceId === undefined
          ? vehicle.gpsDeviceId
          : normalizeDeviceId(payload.gpsDeviceId),
      saleNegotiable:
        payload.saleNegotiable === undefined ? vehicle.saleNegotiable : payload.saleNegotiable,
      commissionPerDay: payload.commissionPerDay ?? vehicle.commissionPerDay,
      insuranceCompany:
        payload.insuranceCompany === undefined
          ? vehicle.insuranceCompany
          : payload.insuranceCompany,
      photoUrl: payload.photoUrl === undefined ? vehicle.photoUrl : payload.photoUrl,
      notes: payload.notes === undefined ? vehicle.notes : payload.notes,
    })

    if (payload.insuranceExpiresAt !== undefined) {
      vehicle.insuranceExpiresAt = toDate(payload.insuranceExpiresAt) ?? null
    }
    if (payload.technicalVisitAt !== undefined) {
      vehicle.technicalVisitAt = toDate(payload.technicalVisitAt) ?? null
    }

    const sensitiveChanged =
      (payload.dailyPrice !== undefined && payload.dailyPrice !== previousDailyPrice) ||
      payload.plate !== undefined ||
      payload.fuel !== undefined ||
      payload.vehicleType !== undefined ||
      payload.color !== undefined ||
      payload.year !== undefined ||
      payload.notes !== undefined ||
      payload.marqueId !== undefined ||
      payload.modeleId !== undefined ||
      payload.photoUrl !== undefined

    await vehicle.save()
    vehicle.updatedByUserId = user.id
    await vehicle.save()

    await this.#audit.log({
      actor: user,
      agencyId: agencyId!,
      action:
        payload.status !== undefined && payload.status !== previousStatus
          ? 'vehicle.availability'
          : 'vehicle.update',
      module: 'vehicles',
      entityType: 'vehicle',
      entityId: vehicle.id,
      vehicleId: vehicle.id,
      oldValues: beforeSnapshot,
      newValues: {
        status: vehicle.status,
        dailyPrice: vehicle.dailyPrice,
        commissionPerDay: vehicle.commissionPerDay,
        plate: vehicle.plate,
        ownerId: vehicle.ownerId,
        mileage: vehicle.mileage,
      },
      summary: `Modification du véhicule ${vehicle.brand} ${vehicle.model}${plateSuffix(vehicle.plate)}`,
      ip: request.ip(),
    })

    if (sensitiveChanged) {
      await this.#requireRereviewIfPublished(vehicle)
    }
    await vehicle.load('owner', (ownerQuery) => ownerQuery.preload('user'))
    await vehicle.load('marque')
    await vehicle.load('modele')
    await vehicle.load('photos', (q) => q.orderBy('position', 'asc').orderBy('id', 'asc'))

    try {
      await new VehicleComplianceService().syncVehicle(vehicle)
      await vehicle.refresh()
      await vehicle.load('owner', (ownerQuery) => ownerQuery.preload('user'))
      await vehicle.load('marque')
      await vehicle.load('modele')
      await vehicle.load('photos', (q) => q.orderBy('position', 'asc').orderBy('id', 'asc'))
    } catch {
      // ne bloque pas la mise à jour
    }

    const label = vehicle.label
    if (vehicle.ownerId !== previousOwnerId) {
      await safeNotify(previousOwnerId, {
        type: OWNER_NOTIFICATION_TYPES.VEHICLE_REMOVED,
        title: 'Véhicule retiré de votre flotte',
        body: `${label}${plateSuffix(vehicle.plate)} n’est plus rattaché à votre mandat.`,
        href: '/portal/vehicles',
        meta: { vehicleId: vehicle.id },
      })
      await safeNotify(vehicle.ownerId, {
        type: OWNER_NOTIFICATION_TYPES.VEHICLE_ADDED,
        title: 'Véhicule ajouté à votre flotte',
        body: `${label}${plateSuffix(vehicle.plate)} a été rattaché à votre mandat.`,
        href: `/portal/vehicles/${vehicle.id}`,
        meta: { vehicleId: vehicle.id },
      })
    } else {
      if (payload.status !== undefined && vehicle.status !== previousStatus) {
        await safeNotify(vehicle.ownerId, {
          type: OWNER_NOTIFICATION_TYPES.VEHICLE_STATUS_CHANGED,
          title: 'Statut véhicule modifié',
          body: `${label}${plateSuffix(vehicle.plate)} : ${previousStatus} → ${vehicle.status}.`,
          href: `/portal/vehicles/${vehicle.id}`,
          meta: { vehicleId: vehicle.id, previousStatus, status: vehicle.status },
        })
      }
      if (payload.dailyPrice !== undefined && vehicle.dailyPrice !== previousDailyPrice) {
        await safeNotify(vehicle.ownerId, {
          type: OWNER_NOTIFICATION_TYPES.VEHICLE_PRICE_CHANGED,
          title: 'Tarif journalier modifié',
          body: `${label}${plateSuffix(vehicle.plate)} : tarif passé de ${previousDailyPrice} à ${vehicle.dailyPrice} FCFA/jour.`,
          href: `/portal/vehicles/${vehicle.id}`,
          meta: {
            vehicleId: vehicle.id,
            previousDailyPrice,
            dailyPrice: vehicle.dailyPrice,
          },
        })
      }
    }

    return this.#withPhotos(vehicle, serialize)
  }

  async submitMarketplace({ params, response, serialize, agencyId }: HttpContext) {
    const vehicle = await this.#loadVehicle(params.id, agencyId!)
    const agency = await Agency.findOrFail(agencyId!)

    if (!agency.publishOnMarketplace) {
      throw new Exception(
        'Votre agence n’est pas encore publiée sur le catalogue mobiprofil. Contactez le support.',
        { status: 422, code: 'E_AGENCY_NOT_ON_MARKETPLACE' }
      )
    }

    if (this.#moderation.isPublishBanned(agency)) {
      const until = agency.marketplacePublishBannedUntil?.toFormat('dd/LL/yyyy HH:mm')
      throw new Exception(
        `Publication temporairement suspendue suite à trop de refus. Réessayez après le ${until}.`,
        { status: 422, code: 'E_PUBLISH_BANNED' }
      )
    }

    if (!['draft', 'rejected'].includes(vehicle.marketplacePublicationStatus)) {
      throw new Exception('Ce véhicule ne peut pas être soumis (déjà en revue ou publié).', {
        status: 422,
        code: 'E_INVALID_PUBLICATION_STATUS',
      })
    }

    if (vehicle.complianceHold) {
      throw new Exception(
        'Impossible de publier : documents (assurance / visite technique) en alerte.',
        { status: 422, code: 'E_COMPLIANCE_HOLD' }
      )
    }

    if (vehicle.photos.length < VEHICLE_PHOTOS_MIN) {
      throw new Exception(
        `Ajoutez au moins ${VEHICLE_PHOTOS_MIN} photos avant de demander la publication.`,
        { status: 422, code: 'E_PHOTOS_REQUIRED' }
      )
    }

    if (!vehicle.vehicleType) {
      throw new Exception('Indiquez le type de véhicule.', {
        status: 422,
        code: 'E_TYPE_REQUIRED',
      })
    }

    if (vehicle.status === 'Vendu') {
      throw new Exception('Un véhicule vendu ne peut pas être publié sur le catalogue.', {
        status: 422,
        code: 'E_VEHICLE_SOLD',
      })
    }

    if (includesRent(vehicle.offerType)) {
      if (!vehicle.dailyPrice || Number(vehicle.dailyPrice) <= 0) {
        throw new Exception('Indiquez un prix journalier valide.', {
          status: 422,
          code: 'E_PRICE_REQUIRED',
        })
      }

      const settings = await Setting.current(agencyId!)
      if (!depositRule(vehicle, settings)) {
        throw new Exception(
          'Renseignez une caution dans Paramètres (montant ou pourcentage), ou sur ce véhicule, avant de demander la publication.',
          { status: 422, code: 'E_DEPOSIT_REQUIRED' }
        )
      }

      if (!settings.rentalConditions?.trim()) {
        throw new Exception(
          'Renseignez les conditions de location dans Paramètres avant de demander la publication.',
          { status: 422, code: 'E_CONDITIONS_REQUIRED' }
        )
      }
    }

    if (includesSale(vehicle.offerType)) {
      if (!vehicle.salePrice || Number(vehicle.salePrice) <= 0) {
        throw new Exception('Indiquez un prix de vente valide.', {
          status: 422,
          code: 'E_SALE_PRICE_REQUIRED',
        })
      }
    }

    if (!includesRent(vehicle.offerType) && !includesSale(vehicle.offerType)) {
      throw new Exception('Choisissez un type d’offre (location, vente ou les deux).', {
        status: 422,
        code: 'E_OFFER_TYPE_REQUIRED',
      })
    }

    vehicle.marketplacePublicationStatus = 'pending_review'
    vehicle.marketplaceSubmittedAt = DateTime.now()
    vehicle.marketplaceReviewedAt = null
    vehicle.marketplaceReviewedByUserId = null
    vehicle.marketplaceRejectionReason = null
    vehicle.marketplaceIsRereview = false
    await vehicle.save()

    await this.#moderation.logEvent({
      vehicle,
      action: 'submitted',
    })
    await this.#notifySuper({
      type: ADMIN_NOTIFICATION_TYPES.MARKETPLACE_PUBLICATION_REQUEST,
      title: 'Annonce à valider',
      body: `${agency.name} demande la publication de ${vehicle.label}.`,
      href: '/super/publications',
      meta: { vehicleId: vehicle.id, agencyId: vehicle.agencyId },
    })

    return response.ok({
      ...(await this.#withPhotos(vehicle, serialize)),
      message: 'Demande envoyée. mobiprofil vérifiera l’annonce avant publication.',
    })
  }

  async unpublishMarketplace({ params, response, serialize, agencyId }: HttpContext) {
    const vehicle = await this.#loadVehicle(params.id, agencyId!)

    if (!['published', 'pending_review'].includes(vehicle.marketplacePublicationStatus)) {
      throw new Exception('Ce véhicule n’est pas publié ni en revue.', {
        status: 422,
        code: 'E_NOT_ON_MARKETPLACE',
      })
    }

    const wasPublished = vehicle.marketplacePublicationStatus === 'published'
    vehicle.marketplacePublicationStatus = 'draft'
    vehicle.marketplaceSubmittedAt = null
    vehicle.marketplaceReviewedAt = null
    vehicle.marketplaceReviewedByUserId = null
    vehicle.marketplaceRejectionReason = null
    vehicle.marketplaceIsRereview = false
    resetVehicleBoost(vehicle)
    await vehicle.save()

    await this.#moderation.logEvent({
      vehicle,
      action: 'agency_unpublished',
    })

    return response.ok({
      ...(await this.#withPhotos(vehicle, serialize)),
      message: wasPublished ? 'Véhicule retiré du catalogue.' : 'Demande de publication annulée.',
    })
  }

  async requestBoost({ params, request, response, serialize, agencyId }: HttpContext) {
    const vehicle = await this.#loadVehicle(params.id, agencyId!)
    const payload = await request.validateUsing(requestMarketplaceBoostValidator)

    if (vehicle.marketplacePublicationStatus !== 'published') {
      throw new Exception('Seule une annonce déjà publiée peut être boostée.', {
        status: 422,
        code: 'E_BOOST_NOT_PUBLISHED',
      })
    }

    if (vehicle.boostStatus === 'pending_review') {
      throw new Exception('Une demande de boost est déjà en attente de validation.', {
        status: 422,
        code: 'E_BOOST_PENDING',
      })
    }

    if (vehicle.boostStatus === 'approved' && !boostWindowEnded(vehicle)) {
      throw new Exception('Ce boost est déjà validé. Annulez-le avant d’en demander un autre.', {
        status: 422,
        code: 'E_BOOST_ALREADY_ACTIVE',
      })
    }

    const startsAt = parseBoostDate(payload.startsAt)
    const endsAt = parseBoostDate(payload.endsAt)
    assertBoostDateWindow(startsAt, endsAt)

    vehicle.boostStatus = 'pending_review'
    vehicle.boostStartsAt = startsAt
    vehicle.boostEndsAt = endsAt
    vehicle.boostSubmittedAt = DateTime.now()
    vehicle.boostReviewedAt = null
    vehicle.boostReviewedByUserId = null
    vehicle.boostRejectionReason = null
    vehicle.boostEndNotifiedAt = null
    await vehicle.save()

    const agency = await Agency.find(vehicle.agencyId)
    const period =
      startsAt || endsAt
        ? ` (${startsAt?.toFormat('dd/MM') ?? 'dès validation'} → ${endsAt?.toFormat('dd/MM') ?? 'sans fin'})`
        : ''
    await this.#notifySuper({
      type: ADMIN_NOTIFICATION_TYPES.MARKETPLACE_BOOST_REQUEST,
      title: 'Boost à valider',
      body: `${agency?.name ?? 'Une agence'} demande un boost pour ${vehicle.label}${period}.`,
      href: '/super/boosts',
      meta: { vehicleId: vehicle.id, agencyId: vehicle.agencyId },
    })

    return response.ok({
      ...(await this.#withPhotos(vehicle, serialize)),
      message: 'Demande de boost envoyée. mobiprofil la validera avant mise en avant.',
    })
  }

  async cancelBoost({ params, response, serialize, agencyId }: HttpContext) {
    const vehicle = await this.#loadVehicle(params.id, agencyId!)

    if (!['pending_review', 'approved'].includes(vehicle.boostStatus)) {
      throw new Exception('Aucun boost à annuler sur ce véhicule.', {
        status: 422,
        code: 'E_BOOST_NOT_ACTIVE',
      })
    }

    const wasPending = vehicle.boostStatus === 'pending_review'
    resetVehicleBoost(vehicle)
    await vehicle.save()

    return response.ok({
      ...(await this.#withPhotos(vehicle, serialize)),
      message: wasPending ? 'Demande de boost annulée.' : 'Boost arrêté.',
    })
  }

  async destroy({ params, response, agencyId, auth, request }: HttpContext) {
    const vehicle = await this.#loadVehicle(params.id, agencyId!)
    const ownerId = vehicle.ownerId
    const label = vehicle.label
    const plate = vehicle.plate
    const vehicleId = vehicle.id
    const user = auth.use('api').getUserOrFail()

    await assertVehicleDeletable(vehicleId)

    const gate = await this.#validation.gate({
      agencyId: agencyId!,
      actor: user,
      actionCode: 'vehicles.delete',
      module: 'vehicles',
      entityType: 'vehicle',
      entityId: vehicleId,
      vehicleId,
      oldValues: { label, plate },
      newValues: null,
      payload: {},
      summary: `Suppression du véhicule ${label} (${plate})`,
      ip: request.ip(),
    })
    if (gate.outcome === 'pending') {
      return pendingValidationResponse(gate.request)
    }

    for (const photo of vehicle.photos) {
      await this.#photos.removeIfExists(photo.path)
    }

    await vehicle.delete()

    await this.#audit.log({
      actor: user,
      agencyId: agencyId!,
      action: 'vehicle.delete',
      module: 'vehicles',
      entityType: 'vehicle',
      entityId: vehicleId,
      vehicleId: null,
      oldValues: { label, plate },
      summary: `Suppression du véhicule ${label} (${plate})`,
      ip: request.ip(),
    })

    if (gate.mode === 'notify') {
      await this.#validation.notifyAfterProceed({
        agencyId: agencyId!,
        actor: user,
        actionCode: 'vehicles.delete',
        module: 'vehicles',
        summary: `Suppression du véhicule ${label} (${plate})`,
        entityType: 'vehicle',
        entityId: vehicleId,
        vehicleId,
      })
    }

    await safeNotify(ownerId, {
      type: OWNER_NOTIFICATION_TYPES.VEHICLE_REMOVED,
      title: 'Véhicule retiré de votre flotte',
      body: `${label} (${plate}) a été supprimé de la gestion mobiprofil.`,
      href: '/portal/vehicles',
      meta: { vehicleId },
    })

    return response.ok({ message: 'Véhicule supprimé.' })
  }
}
