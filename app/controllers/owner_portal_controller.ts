import { createReadStream } from 'node:fs'
import { access } from 'node:fs/promises'
import type { HttpContext } from '@adonisjs/core/http'
import { Exception } from '@adonisjs/core/exceptions'
import Vehicle from '#models/vehicle'
import VehiclePhoto from '#models/vehicle_photo'
import VehiclePhotoUploadService from '#services/vehicle_photo_upload_service'
import Rental from '#models/rental'
import Maintenance from '#models/maintenance'
import Agency from '#models/agency'
import Setting from '#models/setting'
import { occupancyEndExclusive, rentalFinancials, todayISO } from '#services/finance_service'
import {
  appliedOwnerComplianceCosts,
  complianceKindLabel,
  complianceSpentIso,
} from '#services/compliance_document_service'
import { scopeAppliedOwnerExpenses } from '#services/maintenance_expense_service'
import VehicleSummaryService from '#services/vehicle_summary_service'
import OwnerNotificationService from '#services/owner_notification_service'
import AgencyLogoUploadService, {
  resolvePublicLogoPath,
} from '#services/agency_logo_upload_service'
import VehicleTransformer from '#transformers/vehicle_transformer'
import RentalTransformer from '#transformers/rental_transformer'
import { gpsAccessFor } from '#services/gps_access'
import { gpsPositionFor, GPS_CLOSED } from '#services/gps_position'
import OwnerNotificationTransformer from '#transformers/owner_notification_transformer'
import OwnerStatementSend from '#models/owner_statement_send'
import RentalInspection from '#models/rental_inspection'
import { sendInspectionPdf } from '#controllers/rental_inspections_controller'
import OwnerStatementService from '#services/owner_statement_service'
import {
  isPeriod,
  periodLabel,
  periodRange,
  portalPeriods,
  statementFilename,
} from '#services/owner_monthly_statement_service'

type VehicleMoneyRow = {
  vehicleId: number
  label: string
  plate: string | null
  netTotal: number
  expenses: number
  balance: number
  days: number
  rentalCount: number
  maintenanceCount: number
}

export default class OwnerPortalController {
  #logos = new AgencyLogoUploadService()

  #ownerId(auth: HttpContext['auth']) {
    const user = auth.use('api').getUserOrFail()
    if (!user.owner) {
      throw new Exception('Profil propriétaire introuvable.', { status: 403, code: 'E_OWNER_MISSING' })
    }
    return user.owner.id
  }

  #agencyId(auth: HttpContext['auth']) {
    const user = auth.use('api').getUserOrFail()
    const agencyId = user.agencyId ?? user.owner?.agencyId
    if (!agencyId) {
      throw new Exception('Aucune agence associée à ce compte.', {
        status: 403,
        code: 'E_NO_AGENCY',
      })
    }
    return agencyId
  }

  #notifications() {
    return new OwnerNotificationService()
  }

  async dashboard({ auth, serialize }: HttpContext) {
    const ownerId = this.#ownerId(auth)
    const settingsAgencyId = this.#agencyId(auth)
    const [settings, agency] = await Promise.all([
      Setting.current(settingsAgencyId),
      Agency.find(settingsAgencyId),
    ])
    const vehicles = await Vehicle.query().where('ownerId', ownerId)
    const vehicleIds = vehicles.map((v) => v.id)

    const rentals =
      vehicleIds.length === 0
        ? []
        : await Rental.query()
            .whereIn('vehicleId', vehicleIds)
            .whereNot('status', 'Annulée')
            .preload('vehicle')

    const maintenances: Maintenance[] =
      vehicleIds.length === 0
        ? []
        : ((await scopeAppliedOwnerExpenses(
            Maintenance.query().whereIn('vehicleId', vehicleIds)
          )) as Maintenance[])

    let netRevenue = 0
    let daysRented = 0
    const today = todayISO()
    let activeRentals = 0

    for (const rental of rentals) {
      const finance = await rentalFinancials(rental)
      netRevenue += finance.netTotal
      daysRented += finance.days
      if (
        rental.status === 'En cours' &&
        rental.startDate.toISODate()! <= today &&
        occupancyEndExclusive(rental.startDate.toISODate()!, rental.endDate.toISODate()!) > today
      ) {
        activeRentals += 1
      }
    }

    const totalExpenses =
      maintenances.reduce((sum, row) => sum + Number(row.cost || 0), 0) +
      (await appliedOwnerComplianceCosts(vehicleIds)).reduce(
        (sum, row) => sum + Number(row.cost || 0),
        0
      )
    const publicLogo =
      agency && settings ? resolvePublicLogoPath(agency, settings) : null

    return serialize({
      kpis: {
        vehicleCount: vehicles.length,
        availableCount: vehicles.filter((v) => v.status === 'Disponible').length,
        activeRentals,
        daysRented,
        netRevenue,
        totalExpenses,
        balance: netRevenue - totalExpenses,
      },
      companyName: settings.companyName,
      logoUrl: publicLogo ? '/owner/logo' : null,
    })
  }

  async logoFile({ auth, response }: HttpContext) {
    const agencyId = this.#agencyId(auth)
    const [agency, settings] = await Promise.all([
      Agency.findOrFail(agencyId),
      Setting.current(agencyId),
    ])
    const path = resolvePublicLogoPath(agency, settings)
    if (!path) {
      throw new Exception('Logo introuvable.', { status: 404, code: 'E_AGENCY_LOGO' })
    }
    return this.#logos.streamFile(response, path)
  }

  async vehicles({ auth, serialize }: HttpContext) {
    const ownerId = this.#ownerId(auth)
    const vehicles = await Vehicle.query().where('ownerId', ownerId).orderBy('id', 'desc')
    return serialize(VehicleTransformer.transform(vehicles).useVariant('ownerView'))
  }

  /**
   * Photo principale d’un véhicule du propriétaire (lecture seule).
   */
  async vehiclePhoto({ auth, params, response }: HttpContext) {
    const ownerId = this.#ownerId(auth)
    const vehicle = await Vehicle.query()
      .where('id', params.id)
      .where('ownerId', ownerId)
      .firstOrFail()
    // La couverture choisie par l’agence (photoUrl), sinon la première photo.
    const coverId = Number(vehicle.photoUrl?.match(/\/photos\/(\d+)$/)?.[1] ?? 0)
    const photo =
      (coverId
        ? await VehiclePhoto.query().where('vehicleId', vehicle.id).where('id', coverId).first()
        : null) ??
      (await VehiclePhoto.query()
        .where('vehicleId', vehicle.id)
        .orderBy('position', 'asc')
        .orderBy('id', 'asc')
        .firstOrFail())

    const absolutePath = new VehiclePhotoUploadService().absolutePath(photo.path)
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
    response.header('Cache-Control', 'private, max-age=300')
    return response.stream(createReadStream(absolutePath))
  }

  async vehicle({ auth, params, serialize }: HttpContext) {
    const ownerId = this.#ownerId(auth)
    const vehicle = await Vehicle.query()
      .where('id', params.id)
      .where('ownerId', ownerId)
      .firstOrFail()
    return serialize(VehicleTransformer.transform(vehicle).useVariant('ownerView'))
  }

  /**
   * Dernière position GPS d’un véhicule du propriétaire. Fermé tant que l’agence n’est pas
   * autorisée par le super admin ou que l’agence n’a pas ouvert l’accès à ce propriétaire.
   */
  async vehiclePosition({ auth, params }: HttpContext) {
    const ownerId = this.#ownerId(auth)
    const vehicle = await Vehicle.query()
      .where('id', params.id)
      .where('ownerId', ownerId)
      .firstOrFail()
    if (!(await gpsAccessFor(auth.use('api').getUserOrFail()))) return GPS_CLOSED
    return gpsPositionFor(vehicle)
  }

  /**
   * Synthèse complète d’un véhicule du propriétaire.
   */
  async vehicleSummary({ auth, params, serialize }: HttpContext) {
    const ownerId = this.#ownerId(auth)
    const vehicle = await Vehicle.query()
      .where('id', params.id)
      .where('ownerId', ownerId)
      .preload('owner', (q) => q.preload('user'))
      .firstOrFail()

    const summary = await new VehicleSummaryService().build(vehicle, { ownerView: true })
    return serialize(summary)
  }

  /**
   * Toutes les dépenses d’entretien d’un véhicule du propriétaire.
   */
  async vehicleExpenses({ auth, params, serialize }: HttpContext) {
    const ownerId = this.#ownerId(auth)
    const vehicle = await Vehicle.query()
      .where('id', params.id)
      .where('ownerId', ownerId)
      .firstOrFail()

    const rows = (await scopeAppliedOwnerExpenses(
      Maintenance.query().where('vehicleId', vehicle.id)
    )
      .orderBy('performedOn', 'desc')
      .orderBy('id', 'desc')) as Maintenance[]

    const documents = await appliedOwnerComplianceCosts([vehicle.id])

    let totalExpenses = 0
    const expenses = [
      ...rows.map((row) => {
        const cost = Number(row.cost || 0)
        totalExpenses += cost
        return {
          maintenanceId: row.id,
          vehicleId: row.vehicleId,
          type: row.type,
          performedOn: row.performedOn,
          cost,
          mileage: row.mileage,
          provider: row.provider,
          nextDueOn: row.nextDueOn,
          description: row.description,
        }
      }),
      ...documents.map((row) => {
        const cost = Number(row.cost || 0)
        totalExpenses += cost
        return {
          maintenanceId: row.id,
          documentId: row.id,
          vehicleId: row.vehicleId,
          type: complianceKindLabel(row.kind),
          performedOn: complianceSpentIso(row),
          cost,
          mileage: null,
          provider: row.provider,
          nextDueOn: row.expiresOn,
          description: row.notes,
        }
      }),
    ]

    return serialize({
      vehicle: {
        id: vehicle.id,
        label: vehicle.label,
        plate: vehicle.plate,
        brand: vehicle.brand,
        model: vehicle.model,
      },
      totalExpenses,
      count: expenses.length,
      expenses,
    })
  }

  async rentals({ auth, request, serialize }: HttpContext) {
    const ownerId = this.#ownerId(auth)
    const user = auth.use('api').getUserOrFail()
    const settingsAgencyId = user.agencyId ?? user.owner?.agencyId
    if (!settingsAgencyId) {
      throw new Exception('Aucune agence associée à ce compte.', {
        status: 403,
        code: 'E_NO_AGENCY',
      })
    }
    const vehicleId = request.input('vehicleId')

    const vehicles = await Vehicle.query().where('ownerId', ownerId)
    const vehicleIds = vehicles.map((v) => v.id)
    if (vehicleIds.length === 0) return []

    const query = Rental.query()
      .whereIn('vehicleId', vehicleIds)
      .whereNot('status', 'Annulée')
      .preload('vehicle')
      .orderBy('startDate', 'desc')

    if (vehicleId) {
      if (!vehicleIds.includes(Number(vehicleId))) {
        throw new Exception('Véhicule non trouvé.', { status: 404, code: 'E_NOT_FOUND' })
      }
      query.where('vehicleId', vehicleId)
    }

    const rentals = await query
    const inspections = rentals.length
      ? await RentalInspection.query()
          .whereIn(
            'rentalId',
            rentals.map((rental) => rental.id)
          )
          .select('rentalId', 'kind')
      : []
    const result = []
    for (const rental of rentals) {
      const finance = await rentalFinancials(rental)
      const serialized = await serialize(RentalTransformer.transform(rental).useVariant('ownerView'))
      const base = (serialized as { data?: Record<string, unknown> }).data ?? serialized
      const kinds = inspections.filter((row) => row.rentalId === rental.id).map((row) => row.kind)
      result.push({
        ...base,
        dailyPrice: finance.netDailyPrice,
        finance: {
          days: finance.days,
          netTotal: finance.netTotal,
          netDailyPrice: finance.netDailyPrice,
        },
        inspections: { departure: kinds.includes('departure'), return: kinds.includes('return') },
      })
    }
    return result
  }

  /** PDF de l’état des lieux d’une location sur un véhicule du propriétaire. */
  async rentalInspectionPdf({ auth, params, response }: HttpContext) {
    const ownerId = this.#ownerId(auth)
    const rental = await Rental.query()
      .where('id', params.id)
      .whereIn('vehicleId', Vehicle.query().where('ownerId', ownerId).select('id'))
      .first()
    if (!rental) throw new Exception('Location introuvable.', { status: 404, code: 'E_NOT_FOUND' })
    return sendInspectionPdf(rental, response)
  }

  async revenues({ auth, request, serialize }: HttpContext) {
    const ownerId = this.#ownerId(auth)
    const user = auth.use('api').getUserOrFail()
    const settingsAgencyId = user.agencyId ?? user.owner?.agencyId
    if (!settingsAgencyId) {
      throw new Exception('Aucune agence associée à ce compte.', {
        status: 403,
        code: 'E_NO_AGENCY',
      })
    }
    const filterVehicleId = request.input('vehicleId')
      ? Number(request.input('vehicleId'))
      : null

    let vehicles = await Vehicle.query().where('ownerId', ownerId)
    if (filterVehicleId) {
      vehicles = vehicles.filter((v) => v.id === filterVehicleId)
      if (vehicles.length === 0) {
        throw new Exception('Véhicule non trouvé.', { status: 404, code: 'E_NOT_FOUND' })
      }
    }
    const vehicleIds = vehicles.map((v) => v.id)

    const byVehicle = new Map<number, VehicleMoneyRow>()
    for (const vehicle of vehicles) {
      byVehicle.set(vehicle.id, {
        vehicleId: vehicle.id,
        label: vehicle.label,
        plate: vehicle.plate,
        netTotal: 0,
        expenses: 0,
        balance: 0,
        days: 0,
        rentalCount: 0,
        maintenanceCount: 0,
      })
    }

    const rentals =
      vehicleIds.length === 0
        ? []
        : await Rental.query()
            .whereIn('vehicleId', vehicleIds)
            .whereNot('status', 'Annulée')
            .preload('vehicle')
            .orderBy('startDate', 'desc')

    const maintenances: Maintenance[] =
      vehicleIds.length === 0
        ? []
        : ((await scopeAppliedOwnerExpenses(
            Maintenance.query().whereIn('vehicleId', vehicleIds).preload('vehicle')
          ).orderBy('performedOn', 'desc')) as Maintenance[])

    let totalNet = 0
    const lines = []

    for (const rental of rentals) {
      const finance = await rentalFinancials(rental)
      totalNet += finance.netTotal
      lines.push({
        rentalId: rental.id,
        vehicleId: rental.vehicleId,
        label: rental.vehicle?.label ?? null,
        plate: rental.vehicle?.plate ?? null,
        startDate: rental.startDate,
        endDate: rental.endDate,
        status: rental.status,
        days: finance.days,
        netTotal: finance.netTotal,
        netDailyPrice: finance.netDailyPrice,
      })

      const current = byVehicle.get(rental.vehicleId)
      if (current) {
        current.netTotal += finance.netTotal
        current.days += finance.days
        current.rentalCount += 1
      }
    }

    let totalExpenses = 0
    const expenses = []

    for (const row of maintenances) {
      const cost = Number(row.cost || 0)
      totalExpenses += cost
      expenses.push({
        maintenanceId: row.id,
        vehicleId: row.vehicleId,
        label: row.vehicle?.label ?? null,
        plate: row.vehicle?.plate ?? null,
        type: row.type,
        performedOn: row.performedOn,
        cost,
        description: row.description,
      })

      const current = byVehicle.get(row.vehicleId)
      if (current) {
        current.expenses += cost
        current.maintenanceCount += 1
      }
    }

    for (const row of await appliedOwnerComplianceCosts(vehicleIds)) {
      const cost = Number(row.cost || 0)
      totalExpenses += cost
      expenses.push({
        maintenanceId: row.id,
        documentId: row.id,
        vehicleId: row.vehicleId,
        label: row.vehicle?.label ?? null,
        plate: row.vehicle?.plate ?? null,
        type: complianceKindLabel(row.kind),
        performedOn: complianceSpentIso(row),
        cost,
        description: row.notes,
      })
      const current = byVehicle.get(row.vehicleId)
      if (current) {
        current.expenses += cost
        current.maintenanceCount += 1
      }
    }

    for (const row of byVehicle.values()) {
      row.balance = row.netTotal - row.expenses
    }

    return serialize({
      totalNet,
      totalExpenses,
      balance: totalNet - totalExpenses,
      byVehicle: [...byVehicle.values()],
      lines,
      expenses,
    })
  }

  async notifications({ auth, request, serialize }: HttpContext) {
    const ownerId = this.#ownerId(auth)
    const unreadOnly = request.input('unreadOnly') === 'true' || request.input('unreadOnly') === true
    const limit = Math.min(Number(request.input('limit')) || 50, 100)
    const rows = await this.#notifications().listForOwner(ownerId, { unreadOnly, limit })
    return serialize(OwnerNotificationTransformer.transform(rows))
  }

  async notificationsUnreadCount({ auth, serialize }: HttpContext) {
    const ownerId = this.#ownerId(auth)
    const unreadCount = await this.#notifications().unreadCount(ownerId)
    return serialize({ unreadCount })
  }

  async markNotificationRead({ auth, params, serialize }: HttpContext) {
    const ownerId = this.#ownerId(auth)
    const row = await this.#notifications().markRead(ownerId, Number(params.id))
    return serialize(OwnerNotificationTransformer.transform(row))
  }

  async markAllNotificationsRead({ auth, response }: HttpContext) {
    const ownerId = this.#ownerId(auth)
    await this.#notifications().markAllRead(ownerId)
    return response.ok({ message: 'Toutes les notifications ont été marquées comme lues.' })
  }

  #ownerAgencyId(auth: HttpContext['auth']) {
    const agencyId = auth.use('api').getUserOrFail().owner?.agencyId
    if (!agencyId) {
      throw new Exception('Aucune agence associée à ce compte.', {
        status: 403,
        code: 'E_NO_AGENCY',
      })
    }
    return agencyId
  }

  /** Mois en cours et 12 derniers mois, avec la date d’envoi automatique quand il y en a eu un. */
  async statements({ auth }: HttpContext) {
    const ownerId = this.#ownerId(auth)
    const periods = portalPeriods(todayISO())
    const sends = await OwnerStatementSend.query()
      .where('ownerId', ownerId)
      .whereIn('period', periods)
    const sentAt = new Map(sends.map((s) => [s.period, s.sentAt.toISO()]))
    const current = periods[0]

    return {
      data: periods.map((period) => ({
        period,
        label: periodLabel(period),
        ...periodRange(period),
        inProgress: period === current,
        sentAt: sentAt.get(period) ?? null,
      })),
    }
  }

  /** PDF du relevé d’un mois (« 2026-12 »), limité aux mois proposés dans la liste. */
  async statementPdf({ auth, params, response }: HttpContext) {
    const ownerId = this.#ownerId(auth)
    const period = String(params.period)
    if (!isPeriod(period) || !portalPeriods(todayISO()).includes(period)) {
      throw new Exception('Relevé introuvable.', { status: 404, code: 'E_NOT_FOUND' })
    }
    const statements = new OwnerStatementService()
    const range = periodRange(period)
    const to = range.to > todayISO() ? todayISO() : range.to
    const data = await statements.build(ownerId, this.#ownerAgencyId(auth), {
      from: range.from,
      to,
      byStartDate: true,
    })
    const pdf = await statements.generatePdf(data)
    response.header('Content-Type', 'application/pdf')
    response.header(
      'Content-Disposition',
      `inline; filename="${statementFilename(ownerId, period)}"`
    )
    return response.send(pdf)
  }
}
