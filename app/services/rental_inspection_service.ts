import { mkdir, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import app from '@adonisjs/core/services/app'
import logger from '@adonisjs/core/services/logger'
import mail from '@adonisjs/mail/services/main'
import { Exception } from '@adonisjs/core/exceptions'
import type { MultipartFile } from '@adonisjs/bodyparser/types'
import type Rental from '#models/rental'
import type User from '#models/user'
import RentalInspection from '#models/rental_inspection'
import RentalInspectionPhoto from '#models/rental_inspection_photo'
import Vehicle from '#models/vehicle'
import RentalModel from '#models/rental'
import ClientAccount from '#models/client_account'
import Setting from '#models/setting'
import { compressReviewPhoto } from '#services/review_photo_service'
import { INCOMING_IMAGE_BYTES, INCOMING_IMAGE_LABEL } from '#services/image_compress_service'
import { writeTransparentSignaturePng } from '#services/image_compress_service'
import OwnerNotificationService from '#services/owner_notification_service'
import { OWNER_NOTIFICATION_TYPES } from '#constants/owner_notification_types'
import RentalInspectionNotification from '#mails/rental_inspection_notification'
import RentalInspectionPdfService from '#services/rental_inspection_pdf_service'
import RentalContractService from '#services/rental_contract_service'
import {
  INSPECTION_KIND_LABELS,
  inspectionFilename,
  contractFingerprint,
  inspectionRuleError,
  type InspectionKind,
  type InspectionPayload,
} from '#services/rental_inspection_rules'

const STORAGE = 'storage/uploads/inspections'

function invalidFileMessage(file: MultipartFile, what: string) {
  const tooBig = (file.size ?? 0) > INCOMING_IMAGE_BYTES
  return tooBig
    ? `${what} dépasse ${INCOMING_IMAGE_LABEL}. Choisissez une image plus légère.`
    : `${what} refusée : formats acceptés JPG, PNG, WEBP ou HEIC.`
}

export default class RentalInspectionService {
  #notifications = new OwnerNotificationService()
  #pdf = new RentalInspectionPdfService()
  #contracts = new RentalContractService()

  async forRental(rentalId: number) {
    return RentalInspection.query()
      .where('rentalId', rentalId)
      .preload('photos', (q) => q.orderBy('position', 'asc').orderBy('id', 'asc'))
      .preload('createdBy')
      .orderBy('id', 'asc')
  }

  async create(input: {
    rental: Rental
    payload: InspectionPayload
    files: Record<string, MultipartFile | undefined>
    signature: MultipartFile | null
    user: User
  }) {
    const { rental, payload } = input
    const existing = await RentalInspection.query()
      .where('rentalId', rental.id)
      .select('id', 'kind', 'mileage')
    if (existing.some((row) => row.kind === payload.kind)) {
      throw new Exception(
        `L’état des lieux de ${INSPECTION_KIND_LABELS[payload.kind]} est déjà fait pour cette location.`,
        { status: 409, code: 'E_INSPECTION_EXISTS' }
      )
    }
    const departure = existing.find((row) => row.kind === 'departure') ?? null
    const ruleError = inspectionRuleError({
      payload,
      rentalStatus: rental.status,
      departureMileage: departure?.mileage ?? null,
      depositAmount: rental.depositAmount,
    })
    if (ruleError) throw new Exception(ruleError, { status: 422, code: 'E_INSPECTION_INVALID' })

    const signature = input.signature
    if (!signature) {
      throw new Exception('La signature du client est obligatoire.', {
        status: 422,
        code: 'E_INSPECTION_SIGNATURE',
      })
    }
    if (!signature.isValid || !signature.tmpPath) {
      throw new Exception(invalidFileMessage(signature, 'La signature'), {
        status: 422,
        code: 'E_INSPECTION_SIGNATURE',
      })
    }
    const photoFiles = payload.photos.map((_, index) => input.files[`photo_${index}`])
    photoFiles.forEach((file, index) => {
      if (!file) {
        throw new Exception(`La photo n°${index + 1} est manquante.`, {
          status: 422,
          code: 'E_INSPECTION_PHOTO',
        })
      }
      if (!file.isValid || !file.tmpPath) {
        throw new Exception(invalidFileMessage(file, `La photo n°${index + 1}`), {
          status: 422,
          code: 'E_INSPECTION_PHOTO',
        })
      }
    })

    const dir = join(STORAGE, `rental-${rental.id}`)
    await mkdir(app.makePath(dir), { recursive: true })
    const written: string[] = []
    const stamp = Date.now()
    let inspection: RentalInspection | null = null

    try {
      const signaturePath = `${dir}/${payload.kind}-signature-${stamp}.png`
      await writeTransparentSignaturePng(signature.tmpPath, app.makePath(signaturePath), {
        maxWidth: 600,
        maxBytes: 250 * 1024,
      })
      written.push(signaturePath)

      inspection = await RentalInspection.create({
        agencyId: rental.agencyId,
        rentalId: rental.id,
        kind: payload.kind,
        mileage: payload.mileage,
        fuelLevel: payload.fuelLevel,
        equipment: payload.equipment,
        notes: payload.notes?.trim() || null,
        signerName: payload.signerName.trim(),
        signaturePath,
        depositRetained: payload.kind === 'return' ? (payload.depositRetained ?? 0) : 0,
        retentionReason:
          payload.kind === 'return' && (payload.depositRetained ?? 0) > 0
            ? payload.retentionReason!.trim()
            : null,
        createdByUserId: input.user.id,
      })

      for (const [index, meta] of payload.photos.entries()) {
        const relative = `${dir}/${payload.kind}-${index}-${stamp}.jpg`
        await writeFile(
          app.makePath(relative),
          await compressReviewPhoto(photoFiles[index]!.tmpPath!)
        )
        written.push(relative)
        await RentalInspectionPhoto.create({
          inspectionId: inspection.id,
          slot: meta.slot,
          note: meta.note?.trim() || null,
          path: relative,
          position: index,
        })
      }
    } catch (error) {
      if (inspection) await inspection.delete().catch(() => undefined)
      await Promise.all(written.map((path) => unlink(app.makePath(path)).catch(() => undefined)))
      if (error instanceof Exception) throw error
      // Deux envois en même temps : la contrainte d’unicité a gardé le premier.
      if ((error as { code?: string })?.code === '23505') {
        throw new Exception(
          `L’état des lieux de ${INSPECTION_KIND_LABELS[payload.kind]} est déjà fait pour cette location.`,
          { status: 409, code: 'E_INSPECTION_EXISTS' }
        )
      }
      logger.error({ err: error, rentalId: rental.id }, '[inspections] Échec enregistrement')
      throw new Exception('Impossible d’enregistrer l’état des lieux. Réessayez.', {
        status: 422,
        code: 'E_INSPECTION_FAILED',
      })
    }

    // La signature de l’état des lieux de départ vaut aussi pour le contrat.
    if (payload.kind === 'departure' && payload.contractAccepted) {
      rental.contractSignedAt = inspection.createdAt
      rental.contractInspectionId = inspection.id
      rental.contractFingerprint = contractFingerprint(rental)
      await rental.save()
    }

    // Le compteur du véhicule ne recule jamais.
    const vehicle = await Vehicle.find(rental.vehicleId)
    if (vehicle && payload.mileage > (vehicle.mileage ?? 0)) {
      vehicle.mileage = payload.mileage
      await vehicle.save()
    }

    await inspection.load('photos', (q) => q.orderBy('position', 'asc'))
    return inspection
  }

  /** Supprime un état des lieux (saisie à refaire) et ses fichiers. */
  async remove(inspection: RentalInspection) {
    await inspection.load('photos')
    // Sans l’état des lieux de départ, le contrat n’est plus signé.
    const rental = await RentalModel.query()
      .where('id', inspection.rentalId)
      .where('contractInspectionId', inspection.id)
      .first()
    if (rental) {
      rental.contractSignedAt = null
      rental.contractInspectionId = null
      rental.contractFingerprint = null
      await rental.save()
    }
    const paths = [inspection.signaturePath, ...inspection.photos.map((photo) => photo.path)]
    await inspection.delete()
    await Promise.all(paths.map((path) => unlink(app.makePath(path)).catch(() => undefined)))
  }

  async pdf(rental: Rental) {
    return this.#pdf.generate(rental, await this.forRental(rental.id))
  }

  /**
   * Après l’enregistrement : PDF au client par e-mail, et alerte au propriétaire
   * quand la voiture revient avec de nouveaux dégâts. N’échoue jamais.
   */
  async afterCreate(rental: Rental, inspection: RentalInspection) {
    try {
      await rental.load('client')
      await rental.load('vehicle')
      const damages = inspection.photos.filter((photo) => photo.slot === 'damage')
      if (inspection.kind === 'return' && damages.length > 0) {
        await this.#notifications.notifyVehicleOwner(rental.vehicleId, {
          type: OWNER_NOTIFICATION_TYPES.INSPECTION_DAMAGE,
          title: `Nouveaux dégâts : ${rental.vehicle.label}`,
          body:
            damages.length === 1
              ? `1 dégât relevé au retour de la location #${rental.id} : ${damages[0].note}.`
              : `${damages.length} dégâts relevés au retour de la location #${rental.id}.`,
          href: '/portal/rentals',
          meta: { rentalId: rental.id, damages: damages.length },
        })
      }

      const account = rental.client
        ? await ClientAccount.query()
            .where('clientId', rental.client.id)
            .orderBy('id', 'asc')
            .first()
        : null
      const email = account?.email || rental.client?.email || null
      if (!email) return
      const settings = await Setting.current(rental.agencyId)
      const pdf = await this.pdf(rental)
      const withContract =
        inspection.kind === 'departure' && rental.contractInspectionId === inspection.id
      const contract = withContract
        ? {
            filename: `contrat-location-${rental.id}.pdf`,
            pdf: await this.#contracts.generate(rental),
          }
        : null
      await mail.send(
        new RentalInspectionNotification({
          email,
          fullName: rental.client?.fullName || account?.fullName || null,
          companyName: settings.companyName,
          kind: inspection.kind as InspectionKind,
          rentalId: rental.id,
          vehicleLabel: rental.vehicle.label,
          filename: inspectionFilename(rental.id),
          pdf,
          contract,
        })
      )
    } catch (error) {
      logger.error(
        { err: error, rentalId: rental.id, inspectionId: inspection.id },
        '[inspections] Échec envoi après état des lieux'
      )
    }
  }

  serialize(inspection: RentalInspection, photoBase: string) {
    return {
      id: inspection.id,
      kind: inspection.kind,
      mileage: inspection.mileage,
      fuelLevel: inspection.fuelLevel,
      equipment: inspection.equipment,
      notes: inspection.notes,
      signerName: inspection.signerName,
      signatureUrl: `${photoBase}/${inspection.id}/signature`,
      depositRetained: inspection.depositRetained,
      retentionReason: inspection.retentionReason,
      createdAt: inspection.createdAt?.toISO() ?? null,
      createdBy: inspection.createdBy
        ? { id: inspection.createdBy.id, fullName: inspection.createdBy.fullName }
        : null,
      photos: (inspection.photos ?? []).map((photo) => ({
        id: photo.id,
        slot: photo.slot,
        note: photo.note,
        url: `${photoBase}/photos/${photo.id}`,
      })),
    }
  }
}
