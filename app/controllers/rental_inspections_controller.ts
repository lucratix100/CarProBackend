import type { HttpContext } from '@adonisjs/core/http'
import { Exception } from '@adonisjs/core/exceptions'
import app from '@adonisjs/core/services/app'
import { access } from 'node:fs/promises'
import Rental from '#models/rental'
import RentalInspection from '#models/rental_inspection'
import RentalInspectionPhoto from '#models/rental_inspection_photo'
import AuditService from '#services/audit_service'
import RentalInspectionService from '#services/rental_inspection_service'
import {
  INSPECTION_KIND_LABELS,
  INSPECTION_PHOTO_EXTENSIONS,
  contractSignatureState,
  inspectionComparison,
  inspectionFilename,
  type InspectionKind,
} from '#services/rental_inspection_rules'
import { rentalInspectionValidator } from '#validators/rental'
import { rentalFinancials } from '#services/finance_service'

export default class RentalInspectionsController {
  #service = new RentalInspectionService()
  #audit = new AuditService()

  async #rental(id: number | string, agencyId: number) {
    return Rental.query()
      .where('id', id)
      .where('agencyId', agencyId)
      .preload('vehicle')
      .preload('client')
      .firstOrFail()
  }

  #photoBase(rentalId: number) {
    return `/rentals/${rentalId}/inspections`
  }

  async #state(rental: Rental) {
    const inspections = await this.#service.forRental(rental.id)
    const departure = inspections.find((row) => row.kind === 'departure') ?? null
    const ret = inspections.find((row) => row.kind === 'return') ?? null
    const base = this.#photoBase(rental.id)
    const finance = await rentalFinancials(rental)
    return {
      rental: {
        id: rental.id,
        status: rental.status,
        startDate: rental.startDate.toISODate(),
        endDate: rental.endDate.toISODate(),
        clientName: rental.client?.fullName ?? null,
        vehicleLabel: rental.vehicle?.label ?? null,
        vehiclePlate: rental.vehicle?.plate ?? null,
        vehicleMileage: rental.vehicle?.mileage ?? null,
        depositAmount: rental.depositAmount,
        depositStatus: rental.depositStatus,
        days: finance.days,
        totalTtc: finance.ttc,
        dailyPrice: rental.dailyPrice,
      },
      contract: contractSignatureState(rental),
      departure: departure ? this.#service.serialize(departure, base) : null,
      return: ret ? this.#service.serialize(ret, base) : null,
      comparison: inspectionComparison(
        departure,
        ret,
        ret ? ret.photos.filter((photo) => photo.slot === 'damage').length : 0
      ),
    }
  }

  async show({ params, agencyId }: HttpContext) {
    return this.#state(await this.#rental(params.id, agencyId!))
  }

  /**
   * Envoi multipart : « data » (JSON), « signature » (PNG), « photo_0 », « photo_1 »…
   * dans l’ordre de data.photos.
   */
  async store({ params, request, response, agencyId, auth }: HttpContext) {
    const rental = await this.#rental(params.id, agencyId!)
    let raw: unknown
    try {
      raw = JSON.parse(String(request.input('data') ?? ''))
    } catch {
      throw new Exception('Données de l’état des lieux illisibles.', {
        status: 422,
        code: 'E_INSPECTION_INVALID',
      })
    }
    const payload = await rentalInspectionValidator.validate(raw)

    const files: Record<string, ReturnType<typeof request.file>> = {}
    payload.photos.forEach((_, index) => {
      files[`photo_${index}`] = request.file(`photo_${index}`, {
        size: '4mb',
        extnames: INSPECTION_PHOTO_EXTENSIONS,
      })
    })
    const signature = request.file('signature', { size: '2mb', extnames: ['png', 'jpg', 'jpeg'] })
    const user = auth.use('api').getUserOrFail()

    const inspection = await this.#service.create({
      rental,
      payload,
      files: Object.fromEntries(
        Object.entries(files).map(([key, file]) => [key, file ?? undefined])
      ),
      signature,
      user,
    })

    const damages = inspection.photos.filter((photo) => photo.slot === 'damage').length
    await this.#audit.log({
      actor: user,
      agencyId: agencyId!,
      action: `rental.inspection.${payload.kind}`,
      module: 'rentals',
      entityType: 'rental',
      entityId: rental.id,
      rentalId: rental.id,
      clientId: rental.clientId,
      vehicleId: rental.vehicleId,
      newValues: {
        mileage: inspection.mileage,
        fuelLevel: inspection.fuelLevel,
        photos: inspection.photos.length,
        damages,
        depositRetained: inspection.depositRetained,
        contractSigned: rental.contractInspectionId === inspection.id,
      },
      summary:
        rental.contractInspectionId === inspection.id
          ? `État des lieux de départ et signature du contrat de la location #${rental.id}`
          : `État des lieux de ${INSPECTION_KIND_LABELS[payload.kind]} de la location #${rental.id}`,
      ip: request.ip(),
    })

    void this.#service.afterCreate(rental, inspection)
    return response.created(await this.#state(rental))
  }

  async destroy({ params, request, agencyId, auth }: HttpContext) {
    const rental = await this.#rental(params.id, agencyId!)
    const kind = params.kind as InspectionKind
    if (kind !== 'departure' && kind !== 'return') {
      throw new Exception('État des lieux introuvable.', { status: 404, code: 'E_NOT_FOUND' })
    }
    const inspection = await RentalInspection.query()
      .where('rentalId', rental.id)
      .where('kind', kind)
      .firstOrFail()
    const user = auth.use('api').getUserOrFail()
    const snapshot = {
      mileage: inspection.mileage,
      fuelLevel: inspection.fuelLevel,
      signerName: inspection.signerName,
      depositRetained: inspection.depositRetained,
      createdAt: inspection.createdAt?.toISO() ?? null,
    }
    await this.#service.remove(inspection)
    // La signature du contrat a pu être retirée sur une autre instance.
    await rental.refresh()
    await this.#audit.log({
      actor: user,
      agencyId: agencyId!,
      action: 'rental.inspection.delete',
      module: 'rentals',
      entityType: 'rental',
      entityId: rental.id,
      rentalId: rental.id,
      clientId: rental.clientId,
      vehicleId: rental.vehicleId,
      oldValues: snapshot,
      summary: `Suppression de l’état des lieux de ${INSPECTION_KIND_LABELS[kind]} de la location #${rental.id}`,
      ip: request.ip(),
    })
    return this.#state(rental)
  }

  async pdf({ params, response, agencyId }: HttpContext) {
    const rental = await this.#rental(params.id, agencyId!)
    return sendInspectionPdf(rental, response, this.#service)
  }

  async photo({ params, response, agencyId }: HttpContext) {
    const rental = await this.#rental(params.id, agencyId!)
    const photo = await RentalInspectionPhoto.query()
      .where('id', params.photoId)
      .whereIn('inspectionId', RentalInspection.query().where('rentalId', rental.id).select('id'))
      .first()
    if (!photo) {
      throw new Exception('Photo introuvable.', { status: 404, code: 'E_NOT_FOUND' })
    }
    return streamImage(response, photo.path, 'image/jpeg')
  }

  async signature({ params, response, agencyId }: HttpContext) {
    const rental = await this.#rental(params.id, agencyId!)
    const inspection = await RentalInspection.query()
      .where('id', params.inspectionId)
      .where('rentalId', rental.id)
      .firstOrFail()
    return streamImage(response, inspection.signaturePath, 'image/png')
  }
}

export async function streamImage(
  response: HttpContext['response'],
  relativePath: string,
  contentType: string
) {
  const absolute = app.makePath(relativePath)
  try {
    await access(absolute)
  } catch {
    throw new Exception('Fichier introuvable.', { status: 404, code: 'E_NOT_FOUND' })
  }
  response.header('Content-Type', contentType)
  response.header('Cache-Control', 'private, max-age=3600')
  return response.download(absolute)
}

/** PDF de l’état des lieux ; 404 tant qu’aucun n’est fait. */
export async function sendInspectionPdf(
  rental: Rental,
  response: HttpContext['response'],
  service = new RentalInspectionService()
) {
  const count = await RentalInspection.query().where('rentalId', rental.id).count('* as total')
  if (Number(count[0]?.$extras.total ?? 0) === 0) {
    throw new Exception('Aucun état des lieux pour cette location.', {
      status: 404,
      code: 'E_NO_INSPECTION',
    })
  }
  const pdf = await service.pdf(rental)
  response.header('Content-Type', 'application/pdf')
  response.header('Content-Disposition', `inline; filename="${inspectionFilename(rental.id)}"`)
  return response.send(pdf)
}
