import { sendBookingSummaryEmail } from '#services/booking_summary'
import { DateTime } from 'luxon'
import { Exception } from '@adonisjs/core/exceptions'
import logger from '@adonisjs/core/services/logger'
import mail from '@adonisjs/mail/services/main'
import env from '#start/env'
import Rental from '#models/rental'
import Vehicle from '#models/vehicle'
import Invoice from '#models/invoice'
import ClientAccount from '#models/client_account'
import Setting from '#models/setting'
import { depositFor, depositRule } from '#services/deposit_service'
import { formatDay, formatPeriod } from '#services/notification_text'
import {
  daysBetween,
  occupancyEndExclusive,
  rentalFinancials,
  resolveRentalStatus,
  todayISO,
} from '#services/finance_service'
import InvoicePaymentService from '#services/invoice_payment_service'
import OwnerNotificationService from '#services/owner_notification_service'
import { OWNER_NOTIFICATION_TYPES } from '#constants/owner_notification_types'
import MarketplaceBookingDecisionNotification from '#mails/marketplace_booking_decision_notification'

export type DepositStatus = 'pending' | 'received' | 'returned'

type DepositBasis = { vehicleId: number; startDate: string; endDate: string; dailyPrice: number }

export default class RentalService {
  #notifications() {
    return new OwnerNotificationService()
  }

  /** Caution calculée par la règle du véhicule / de l’agence pour ces dates et ce prix. */
  async #ruleDeposit(agencyId: number, basis: DepositBasis, vehicle?: Vehicle | null) {
    const v = vehicle ?? (await Vehicle.find(basis.vehicleId))
    const settings = await Setting.current(agencyId)
    const total = basis.dailyPrice * daysBetween(basis.startDate, basis.endDate)
    const amount = depositFor(depositRule(v, settings), total)
    return amount && amount > 0 ? amount : null
  }

  /**
   * Caution après modification : un montant saisi l’emporte ; sinon, tant que la
   * caution n’a pas été reçue et qu’elle suivait la règle, elle est recalculée.
   */
  async #depositAfterChange(
    rental: Rental,
    before: DepositBasis,
    after: DepositBasis,
    explicit: number | null | undefined,
    useRule = false
  ) {
    if (explicit !== undefined) return explicit && explicit > 0 ? Math.round(explicit) : null
    if (useRule) return this.#ruleDeposit(rental.agencyId, after)
    if (rental.depositStatus && rental.depositStatus !== 'pending') return rental.depositAmount
    const changed =
      before.vehicleId !== after.vehicleId ||
      before.startDate !== after.startDate ||
      before.endDate !== after.endDate ||
      before.dailyPrice !== after.dailyPrice
    if (!changed) return rental.depositAmount
    const previous = await this.#ruleDeposit(rental.agencyId, before)
    if ((rental.depositAmount ?? null) !== previous) return rental.depositAmount
    return this.#ruleDeposit(rental.agencyId, after)
  }

  /** Statut de caution cohérent avec le montant. */
  #applyDeposit(rental: Rental, amount: number | null) {
    rental.depositAmount = amount
    if (!amount) {
      rental.depositStatus = null
      rental.depositReceivedAt = null
      rental.depositReturnedAt = null
    } else if (!rental.depositStatus) {
      rental.depositStatus = 'pending'
    }
  }

  async setDepositStatus(rental: Rental, status: DepositStatus) {
    if (!rental.depositAmount) {
      throw new Exception('Aucune caution n’est prévue sur cette location.', {
        status: 422,
        code: 'E_NO_DEPOSIT',
      })
    }
    rental.depositStatus = status
    if (status === 'pending') {
      rental.depositReceivedAt = null
      rental.depositReturnedAt = null
    } else if (status === 'received') {
      rental.depositReceivedAt = rental.depositReceivedAt ?? DateTime.now()
      rental.depositReturnedAt = null
    } else {
      rental.depositReceivedAt = rental.depositReceivedAt ?? DateTime.now()
      rental.depositReturnedAt = DateTime.now()
    }
    await rental.save()
    return rental
  }

  async #notifyRental(
    vehicleId: number,
    type: (typeof OWNER_NOTIFICATION_TYPES)[keyof typeof OWNER_NOTIFICATION_TYPES],
    title: string,
    body: string,
    meta?: Record<string, unknown>
  ) {
    try {
      await this.#notifications().notifyVehicleOwner(vehicleId, {
        type,
        title,
        body,
        href: '/portal/rentals',
        meta,
      })
    } catch {
      // Ne pas faire échouer l’opération métier si la notif échoue
    }
  }

  #webClientBase() {
    return (
      env.get('WEB_CLIENT_URL') ||
      env.get('FRONTEND_URL') ||
      'http://localhost:3001'
    ).replace(/\/$/, '')
  }

  /**
   * Email client marketplace après validation / refus (best-effort).
   */
  async #notifyMarketplaceClientDecision(
    rental: Rental,
    decision: 'approved' | 'rejected',
    reason?: string | null
  ) {
    if (rental.source !== 'marketplace') return

    try {
      await rental.load('client')
      await rental.load('vehicle', (vq) => vq.preload('agency'))

      const account = rental.client
        ? await ClientAccount.query().where('clientId', rental.client.id).first()
        : null

      const email = account?.email || rental.client?.email || null
      if (!email) return

      await mail.send(
        new MarketplaceBookingDecisionNotification({
          email,
          fullName: account?.fullName || rental.client?.fullName || null,
          vehicleLabel: rental.vehicle?.label ?? `Véhicule #${rental.vehicleId}`,
          agencyName: rental.vehicle?.agency?.name ?? null,
          startDate: rental.startDate.toISODate()!,
          endDate: rental.endDate.toISODate()!,
          decision,
          reason,
          reservationsUrl: `${this.#webClientBase()}/reservations`,
        })
      )
    } catch (error) {
      logger.error(
        { err: error, rentalId: rental.id, decision },
        '[marketplace] Échec email décision réservation'
      )
    }
  }
  /**
   * Returns an overlapping non-cancelled rental for the same vehicle, if any.
   * Fin exclusive : le jour de retour est libre pour une nouvelle location.
   */
  async findConflict(
    vehicleId: number,
    startDate: string,
    endDate: string,
    excludeRentalId?: number
  ) {
    const requestOccEnd = occupancyEndExclusive(startDate, endDate)
    const query = Rental.query()
      .where('vehicleId', vehicleId)
      .whereNot('status', 'Annulée')
      .where('startDate', '<', requestOccEnd)
      .whereRaw(
        `(CASE WHEN end_date = start_date THEN end_date + INTERVAL '1 day' ELSE end_date END) > ?::date`,
        [startDate]
      )

    if (excludeRentalId) {
      query.whereNot('id', excludeRentalId)
    }

    return query.first()
  }

  /** Véhicules dont une location (hors annulée) chevauche la période demandée. */
  async conflictingVehicleIds(vehicleIds: number[], startDate: string, endDate: string) {
    const unique = [...new Set(vehicleIds.filter((id) => Number.isFinite(id)))]
    if (unique.length === 0) return new Set<number>()

    const requestOccEnd = occupancyEndExclusive(startDate, endDate)
    const rows = await Rental.query()
      .whereIn('vehicleId', unique)
      .whereNot('status', 'Annulée')
      .where('startDate', '<', requestOccEnd)
      .whereRaw(
        `(CASE WHEN end_date = start_date THEN end_date + INTERVAL '1 day' ELSE end_date END) > ?::date`,
        [startDate]
      )
      .select('vehicleId')

    return new Set(rows.map((row) => row.vehicleId))
  }

  async assertNoConflict(
    vehicleId: number,
    startDate: string,
    endDate: string,
    excludeRentalId?: number
  ) {
    if (endDate < startDate) {
      throw new Exception('La date de fin doit être postérieure ou égale à la date de début.', {
        status: 422,
        code: 'E_INVALID_DATES',
      })
    }

    const conflict = await this.findConflict(vehicleId, startDate, endDate, excludeRentalId)
    if (conflict) {
      throw new Exception(
        `Conflit : véhicule déjà réservé du ${conflict.startDate.toISODate()} au ${conflict.endDate.toISODate()}.`,
        { status: 422, code: 'E_RENTAL_CONFLICT' }
      )
    }
  }

  /**
   * Sync vehicle status from active rentals covering today.
   * - Entretien manuel préservé
   * - Blocage conformité (assurance/CT) → Hors service hors location active
   */
  async syncVehicleStatus(vehicleId: number) {
    const vehicle = await Vehicle.findOrFail(vehicleId)
    if (
      vehicle.status === 'Entretien' ||
      vehicle.status === 'Vendu' ||
      vehicle.status === 'À vendre'
    ) {
      return vehicle
    }

    const today = todayISO()
    const active = await Rental.query()
      .where('vehicleId', vehicleId)
      .where('status', 'En cours')
      .where('startDate', '<=', today)
      .whereRaw(
        `(CASE WHEN end_date = start_date THEN end_date + INTERVAL '1 day' ELSE end_date END) > ?::date`,
        [today]
      )
      .first()

    if (active) {
      vehicle.status = 'Loué'
    } else if (vehicle.complianceHold) {
      vehicle.status = 'Hors service'
    } else if (vehicle.status === 'Hors service') {
      // Hors service manuel (sans hold conformité) : conserver
      return vehicle
    } else {
      vehicle.status = 'Disponible'
    }

    await vehicle.save()
    return vehicle
  }

  /**
   * Create or update the client invoice for a rental (always at client/gross price).
   */
  async upsertInvoiceForRental(rental: Rental) {
    if (!rental.agencyId) {
      await rental.load('vehicle')
      if (!rental.agencyId && rental.vehicle?.agencyId) {
        rental.agencyId = rental.vehicle.agencyId
      }
    }
    if (!rental.agencyId) {
      throw new Exception('Agence manquante pour la facture de location.', {
        status: 422,
        code: 'E_RENTAL_AGENCY',
      })
    }

    const finance = await rentalFinancials(rental)
    await rental.load('vehicle')

    const discountNote =
      finance.discountTotal > 0
        ? ` Remise ${rental.discountKind === 'loyalty' ? 'fidélité' : 'parrainage'} : -${finance.discountTotal.toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ')} FCFA.`
        : ''
    const description = `Location ${rental.vehicle.label} — ${finance.days} jour(s).${discountNote}`
    let invoice = await Invoice.query().where('rentalId', rental.id).first()
    const paymentService = new InvoicePaymentService()

    if (rental.status === 'En attente') {
      return invoice
    }

    if (rental.status === 'Annulée') {
      if (invoice) {
        invoice.description = `${description} (location annulée)`
        await invoice.save()
        await paymentService.syncInvoice(invoice)
      }
      return invoice
    }

    if (invoice) {
      invoice.amountHt = finance.grossTotal
      invoice.description = description
      invoice.clientId = rental.clientId
      await invoice.save()
    } else {
      invoice = await Invoice.create({
        agencyId: rental.agencyId,
        clientId: rental.clientId,
        rentalId: rental.id,
        amountHt: finance.grossTotal,
        issuedOn: DateTime.fromISO(todayISO()),
        status: 'En attente',
        description,
      })
      if (rental.amountPaid > 0) {
        await paymentService.ensureInitialPayment(invoice, rental.amountPaid)
      }
    }

    await paymentService.syncInvoice(invoice)
    return invoice
  }

  async create(payload: {
    agencyId: number
    vehicleId: number
    clientId: number
    startDate: string
    endDate: string
    dailyPrice: number
    /** Part chauffeur incluse dans dailyPrice (réservation marketplace). */
    chauffeurDailyPrice?: number
    amountPaid?: number
    status: string
    notes?: string | null
    source?: string
    createdByUserId?: number | null
    /** Caution saisie par l’agence ; absente = calculée par la règle. */
    depositAmount?: number | null
    /** Livraison / récupération : frais fixes et lieux figés. */
    deliveryFee?: number
    pickupPlace?: string | null
    pickupDetails?: string | null
    returnPlace?: string | null
    returnDetails?: string | null
    pickupLat?: number | null
    pickupLng?: number | null
    returnLat?: number | null
    returnLng?: number | null
    /** Remise fidélité / parrainage (FCFA), prise sur la commission. */
    discountAmount?: number
    discountKind?: string | null
    discountPercent?: number | null
  }) {
    await this.assertNoConflict(payload.vehicleId, payload.startDate, payload.endDate)

    const status =
      payload.status === 'Annulée' || payload.status === 'En attente'
        ? payload.status
        : resolveRentalStatus(payload.startDate, payload.endDate)

    const vehicle = await Vehicle.findOrFail(payload.vehicleId)

    if (vehicle.status === 'Vendu') {
      throw new Exception('Ce véhicule est vendu et ne peut plus être loué.', {
        status: 422,
        code: 'E_VEHICLE_SOLD',
      })
    }
    if (vehicle.offerType === 'sale') {
      throw new Exception('Ce véhicule est proposé à la vente uniquement.', {
        status: 422,
        code: 'E_NOT_FOR_RENT',
      })
    }

    const depositAmount =
      payload.depositAmount !== undefined
        ? payload.depositAmount && payload.depositAmount > 0
          ? Math.round(payload.depositAmount)
          : null
        : await this.#ruleDeposit(
            payload.agencyId,
            {
              vehicleId: vehicle.id,
              startDate: payload.startDate,
              endDate: payload.endDate,
              dailyPrice: payload.dailyPrice,
            },
            vehicle
          )

    const rental = await Rental.create({
      agencyId: payload.agencyId,
      vehicleId: payload.vehicleId,
      clientId: payload.clientId,
      startDate: DateTime.fromISO(payload.startDate),
      endDate: DateTime.fromISO(payload.endDate),
      dailyPrice: payload.dailyPrice,
      commissionPerDay: Number(vehicle.commissionPerDay),
      chauffeurDailyPrice: payload.chauffeurDailyPrice ?? 0,
      amountPaid: payload.amountPaid ?? 0,
      status,
      notes: payload.notes ?? null,
      source: payload.source ?? 'agency',
      createdByUserId: payload.createdByUserId ?? null,
      updatedByUserId: payload.createdByUserId ?? null,
      depositAmount,
      depositStatus: depositAmount ? 'pending' : null,
      deliveryFee: Math.max(0, Math.round(payload.deliveryFee ?? 0)),
      pickupPlace: payload.pickupPlace?.trim() || null,
      pickupDetails: payload.pickupDetails?.trim() || null,
      returnPlace: payload.returnPlace?.trim() || null,
      returnDetails: payload.returnDetails?.trim() || null,
      pickupLat: payload.pickupLat ?? null,
      pickupLng: payload.pickupLng ?? null,
      returnLat: payload.returnLat ?? null,
      returnLng: payload.returnLng ?? null,
      discountAmount: Math.max(0, Math.round(payload.discountAmount ?? 0)),
      discountKind: payload.discountAmount ? (payload.discountKind ?? null) : null,
      discountPercent: payload.discountAmount ? (payload.discountPercent ?? null) : null,
    })

    await this.syncVehicleStatus(rental.vehicleId)
    await this.upsertInvoiceForRental(rental)

    await rental.load('vehicle')
    const label = rental.vehicle?.label ?? `Véhicule #${rental.vehicleId}`
    await this.#notifyRental(
      rental.vehicleId,
      OWNER_NOTIFICATION_TYPES.RENTAL_CREATED,
      'Nouvelle location',
      `Réservation de ${label} ${formatPeriod(payload.startDate, payload.endDate)}.`,
      { rentalId: rental.id }
    )

    return rental
  }

  async update(
    rental: Rental,
    payload: Partial<{
      vehicleId: number
      clientId: number
      startDate: string
      endDate: string
      dailyPrice: number
      amountPaid: number
      status: string
      notes: string | null
      cancelReason: string | null
      cancelledBy: string | null
      depositAmount: number | null
      depositAuto: boolean
      deliveryFee: number
      pickupPlace: string | null
      pickupDetails: string | null
      returnPlace: string | null
      returnDetails: string | null
    }>
  ) {
    const previousVehicleId = rental.vehicleId
    const previousStart = rental.startDate.toISODate()!
    const previousEnd = rental.endDate.toISODate()!
    const previousStatus = rental.status
    const vehicleId = payload.vehicleId ?? rental.vehicleId
    const startDate = payload.startDate ?? rental.startDate.toISODate()!
    const endDate = payload.endDate ?? rental.endDate.toISODate()!

    if (payload.status !== 'Annulée') {
      await this.assertNoConflict(vehicleId, startDate, endDate, rental.id)
    }

    const requested = payload.status ?? rental.status
    let status: string
    if (requested === 'Annulée') {
      status = 'Annulée'
    } else if (requested === 'En attente') {
      status = 'En attente'
    } else if (rental.status === 'En attente' && payload.status === undefined) {
      status = 'En attente'
    } else {
      status = resolveRentalStatus(startDate, endDate)
    }

    const depositAmount = await this.#depositAfterChange(
      rental,
      {
        vehicleId: previousVehicleId,
        startDate: previousStart,
        endDate: previousEnd,
        dailyPrice: rental.dailyPrice,
      },
      { vehicleId, startDate, endDate, dailyPrice: payload.dailyPrice ?? rental.dailyPrice },
      payload.depositAmount,
      payload.depositAuto === true
    )
    this.#applyDeposit(rental, depositAmount)

    rental.merge({
      vehicleId,
      clientId: payload.clientId ?? rental.clientId,
      startDate: DateTime.fromISO(startDate),
      endDate: DateTime.fromISO(endDate),
      dailyPrice: payload.dailyPrice ?? rental.dailyPrice,
      status,
      notes: payload.notes === undefined ? rental.notes : payload.notes,
      deliveryFee:
        payload.deliveryFee === undefined
          ? rental.deliveryFee
          : Math.max(0, Math.round(payload.deliveryFee)),
      pickupPlace:
        payload.pickupPlace === undefined
          ? rental.pickupPlace
          : payload.pickupPlace?.trim() || null,
      pickupDetails:
        payload.pickupDetails === undefined
          ? rental.pickupDetails
          : payload.pickupDetails?.trim() || null,
      returnPlace:
        payload.returnPlace === undefined
          ? rental.returnPlace
          : payload.returnPlace?.trim() || null,
      returnDetails:
        payload.returnDetails === undefined
          ? rental.returnDetails
          : payload.returnDetails?.trim() || null,
      cancelReason:
        status === 'Annulée' ? (payload.cancelReason ?? rental.cancelReason) : rental.cancelReason,
      cancelledAt: status === 'Annulée' ? (rental.cancelledAt ?? DateTime.now()) : null,
      cancelledBy:
        status === 'Annulée' ? (payload.cancelledBy ?? rental.cancelledBy ?? 'agency') : null,
    })
    await rental.save()

    await this.syncVehicleStatus(rental.vehicleId)
    if (previousVehicleId !== rental.vehicleId) {
      await this.syncVehicleStatus(previousVehicleId)
    }
    await this.upsertInvoiceForRental(rental)

    await rental.load('vehicle')
    const label = rental.vehicle?.label ?? `Véhicule #${rental.vehicleId}`
    const datesChanged = startDate !== previousStart || endDate !== previousEnd
    const vehicleChanged = previousVehicleId !== rental.vehicleId
    const cancelled = status === 'Annulée' && previousStatus !== 'Annulée'

    if (cancelled) {
      await this.#notifyRental(
        rental.vehicleId,
        OWNER_NOTIFICATION_TYPES.RENTAL_CANCELLED,
        'Location annulée',
        `La location de ${label} ${formatPeriod(previousStart, previousEnd)} a été annulée.`,
        { rentalId: rental.id }
      )
      if (vehicleChanged) {
        await this.#notifyRental(
          previousVehicleId,
          OWNER_NOTIFICATION_TYPES.RENTAL_CANCELLED,
          'Location annulée',
          `La location ${formatPeriod(previousStart, previousEnd)} sur votre véhicule a été annulée.`,
          { rentalId: rental.id }
        )
      }
    } else if (datesChanged || vehicleChanged) {
      await this.#notifyRental(
        rental.vehicleId,
        OWNER_NOTIFICATION_TYPES.RENTAL_UPDATED,
        'Location modifiée',
        vehicleChanged
          ? `Une location a été déplacée sur ${label}, ${formatPeriod(startDate, endDate)}.`
          : `Nouvelles dates pour ${label} : ${formatPeriod(startDate, endDate)}.`,
        { rentalId: rental.id }
      )
      if (vehicleChanged) {
        await this.#notifyRental(
          previousVehicleId,
          OWNER_NOTIFICATION_TYPES.RENTAL_UPDATED,
          'Location retirée',
          `La location ${formatPeriod(previousStart, previousEnd)} a été déplacée sur un autre véhicule de l’agence.`,
          { rentalId: rental.id }
        )
      }
    }

    return rental
  }

  async cancel(rental: Rental, options?: { reason?: string | null; cancelledBy?: string }) {
    const previousStart = rental.startDate.toISODate()!
    const previousEnd = rental.endDate.toISODate()!
    rental.status = 'Annulée'
    rental.cancelReason = options?.reason?.trim() || rental.cancelReason
    rental.cancelledAt = DateTime.now()
    rental.cancelledBy = options?.cancelledBy ?? 'agency'
    await rental.save()
    await this.syncVehicleStatus(rental.vehicleId)
    await this.upsertInvoiceForRental(rental)

    await rental.load('vehicle')
    const label = rental.vehicle?.label ?? `Véhicule #${rental.vehicleId}`
    await this.#notifyRental(
      rental.vehicleId,
      OWNER_NOTIFICATION_TYPES.RENTAL_CANCELLED,
      'Location annulée',
      `La location de ${label} ${formatPeriod(previousStart, previousEnd)} a été annulée.`,
      { rentalId: rental.id }
    )

    return rental
  }

  /**
   * Prolonge une location : nouvelle date de fin + historique traçable + sync facture.
   */
  async extend(
    rental: Rental,
    payload: {
      newEndDate: string
      dailyPrice?: number
      notes?: string | null
      createdByUserId?: number | null
    }
  ) {
    if (rental.status !== 'En cours') {
      throw new Exception('Seules les locations en cours peuvent être prolongées.', {
        status: 422,
        code: 'E_EXTENSION_STATUS',
      })
    }

    const startDate = rental.startDate.toISODate()!
    const previousEndDate = rental.endDate.toISODate()!
    const newEndDate = payload.newEndDate

    if (newEndDate <= previousEndDate) {
      throw new Exception('La nouvelle date de fin doit être postérieure à la fin actuelle.', {
        status: 422,
        code: 'E_EXTENSION_DATE',
      })
    }

    const oldDays = daysBetween(startDate, previousEndDate)
    const newDays = daysBetween(startDate, newEndDate)
    const addedDays = newDays - oldDays
    if (addedDays < 1) {
      throw new Exception('La prolongation doit ajouter au moins un jour.', {
        status: 422,
        code: 'E_EXTENSION_DAYS',
      })
    }

    await this.assertNoConflict(rental.vehicleId, startDate, newEndDate, rental.id)

    const dailyPrice = payload.dailyPrice ?? rental.dailyPrice
    const amountHt = dailyPrice * addedDays

    const RentalExtension = (await import('#models/rental_extension')).default
    const extension = await RentalExtension.create({
      rentalId: rental.id,
      previousEndDate: DateTime.fromISO(previousEndDate),
      newEndDate: DateTime.fromISO(newEndDate),
      addedDays,
      dailyPrice,
      amountHt,
      notes: payload.notes?.trim() || null,
      createdByUserId: payload.createdByUserId ?? null,
    })

    rental.endDate = DateTime.fromISO(newEndDate)
    rental.status = resolveRentalStatus(startDate, newEndDate)
    await rental.save()

    await this.syncVehicleStatus(rental.vehicleId)
    await this.upsertInvoiceForRental(rental)

    await rental.load('vehicle')
    const label = rental.vehicle?.label ?? `Véhicule #${rental.vehicleId}`
    await this.#notifyRental(
      rental.vehicleId,
      OWNER_NOTIFICATION_TYPES.RENTAL_EXTENDED,
      'Location prolongée',
      `${label} : fin reportée au ${formatDay(newEndDate)} (+${addedDays} jour${addedDays > 1 ? 's' : ''}).`,
      { rentalId: rental.id, extensionId: extension.id, addedDays }
    )

    return { rental, extension }
  }

  /**
   * Confirme une demande marketplace (En attente → statut calendaire).
   */
  async approveMarketplaceRequest(rental: Rental) {
    if (rental.status !== 'En attente') {
      throw new Exception('Seules les demandes en attente peuvent être validées.', {
        status: 422,
        code: 'E_APPROVE_STATUS',
      })
    }

    const startDate = rental.startDate.toISODate()!
    const endDate = rental.endDate.toISODate()!
    await this.assertNoConflict(rental.vehicleId, startDate, endDate, rental.id)

    const status = resolveRentalStatus(startDate, endDate)
    rental.status = status
    await rental.save()

    // Rattacher le client web au portefeuille agence si besoin
    await rental.load('client')
    if (rental.client && !rental.client.agencyId) {
      rental.client.agencyId = rental.agencyId
      await rental.client.save()
    }

    await this.syncVehicleStatus(rental.vehicleId)
    await this.upsertInvoiceForRental(rental)

    await rental.load('vehicle')
    const label = rental.vehicle?.label ?? `Véhicule #${rental.vehicleId}`
    await this.#notifyRental(
      rental.vehicleId,
      OWNER_NOTIFICATION_TYPES.RENTAL_CREATED,
      'Réservation confirmée',
      `Réservation de ${label} confirmée ${formatPeriod(startDate, endDate)}.`,
      { rentalId: rental.id, source: rental.source }
    )

    // Récapitulatif complet (horaires, lieux, total) avec les boutons WhatsApp.
    await sendBookingSummaryEmail(rental, 'confirmed')

    return rental
  }

  /**
   * Refuse une demande marketplace (En attente → Annulée).
   */
  async rejectMarketplaceRequest(rental: Rental, reason?: string | null) {
    if (rental.status !== 'En attente') {
      throw new Exception('Seules les demandes en attente peuvent être refusées.', {
        status: 422,
        code: 'E_REJECT_STATUS',
      })
    }

    const cancelled = await this.cancel(rental, {
      reason: reason?.trim() || 'Demande refusée par l’agence',
      cancelledBy: 'agency',
    })

    await this.#notifyMarketplaceClientDecision(
      cancelled,
      'rejected',
      reason?.trim() || 'Demande refusée par l’agence'
    )

    return cancelled
  }

  /**
   * Recalcule les statuts des locations actives selon les dates du jour.
   */
  async syncStatusesFromDates(today: string = todayISO()) {
    const rentals = await Rental.query().whereNotIn('status', ['Annulée', 'En attente'])
    let updated = 0

    for (const rental of rentals) {
      const startDate = rental.startDate.toISODate()!
      const endDate = rental.endDate.toISODate()!
      const nextStatus = resolveRentalStatus(startDate, endDate, today)
      if (rental.status === nextStatus) continue

      rental.status = nextStatus
      await rental.save()
      await this.syncVehicleStatus(rental.vehicleId)
      await this.upsertInvoiceForRental(rental)
      updated++
    }

    return updated
  }
}

export { daysBetween }
