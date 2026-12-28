import vine from '@vinejs/vine'
import { VEHICLE_TYPES } from '#constants/vehicle_types'
import { OFFER_TYPES, VEHICLE_STATUSES } from '#constants/offer_types'
import { TRANSMISSIONS } from '#services/vehicle_features_service'

const isoDate = () => vine.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const fuels = ['Essence', 'Diesel', 'Hybride', 'Électrique'] as const

export const createVehicleValidator = vine.create({
  /** null / absent = véhicule appartenant à l’agence */
  ownerId: vine.number().positive().nullable().optional(),
  marqueId: vine.number().positive(),
  modeleId: vine.number().positive(),
  brand: vine.string().trim().minLength(1).maxLength(80).optional(),
  model: vine.string().trim().minLength(1).maxLength(80).optional(),
  /** Facultative pour un véhicule uniquement à vendre. */
  plate: vine.string().trim().minLength(2).maxLength(40).nullable().optional(),
  year: vine.number().min(1980).max(2100).optional(),
  color: vine.string().trim().maxLength(40).optional(),
  fuel: vine.enum(fuels),
  vehicleType: vine.enum(VEHICLE_TYPES),
  status: vine.enum(VEHICLE_STATUSES),
  offerType: vine.enum(OFFER_TYPES).optional(),
  mileage: vine.number().min(0).optional(),
  transmission: vine.enum(TRANSMISSIONS).nullable().optional(),
  seats: vine.number().withoutDecimals().min(2).max(9).nullable().optional(),
  /** Supplément chauffeur par jour ; null = pas de chauffeur proposé. */
  chauffeurDailyPrice: vine.number().withoutDecimals().min(0).nullable().optional(),
  dailyPrice: vine.number().min(0),
  salePrice: vine.number().min(0).nullable().optional(),
  /** Caution propre au véhicule (FCFA) ; null = règle de l’agence. */
  depositAmount: vine.number().withoutDecimals().min(0).nullable().optional(),
  /** Identifiant du traceur GPS dans Traccar (uniqueId / IMEI). */
  gpsDeviceId: vine.string().trim().maxLength(64).nullable().optional(),
  saleNegotiable: vine.boolean().optional(),
  /** Absent : reprend la commission par défaut de l’agence. */
  commissionPerDay: vine.number().min(0).optional(),
  /** Prix d’achat : crée automatiquement une dépense « Achat » (voitures agence uniquement). */
  purchasePrice: vine.number().min(0).optional(),
  purchaseDate: isoDate().optional(),
  insuranceCompany: vine.string().trim().maxLength(120).optional(),
  insuranceExpiresAt: isoDate().optional(),
  technicalVisitAt: isoDate().optional(),
  photoUrl: vine.string().trim().maxLength(500).optional(),
  notes: vine.string().trim().maxLength(2000).optional(),
})

export const updateVehicleValidator = vine.create({
  ownerId: vine.number().positive().nullable().optional(),
  marqueId: vine.number().positive().optional(),
  modeleId: vine.number().positive().optional(),
  brand: vine.string().trim().minLength(1).maxLength(80).optional(),
  model: vine.string().trim().minLength(1).maxLength(80).optional(),
  plate: vine.string().trim().minLength(2).maxLength(40).nullable().optional(),
  year: vine.number().min(1980).max(2100).nullable().optional(),
  color: vine.string().trim().maxLength(40).nullable().optional(),
  fuel: vine.enum(fuels).optional(),
  vehicleType: vine.enum(VEHICLE_TYPES).optional(),
  status: vine.enum(VEHICLE_STATUSES).optional(),
  offerType: vine.enum(OFFER_TYPES).optional(),
  mileage: vine.number().min(0).optional(),
  transmission: vine.enum(TRANSMISSIONS).nullable().optional(),
  seats: vine.number().withoutDecimals().min(2).max(9).nullable().optional(),
  /** Supplément chauffeur par jour ; null = pas de chauffeur proposé. */
  chauffeurDailyPrice: vine.number().withoutDecimals().min(0).nullable().optional(),
  dailyPrice: vine.number().min(0).optional(),
  salePrice: vine.number().min(0).nullable().optional(),
  /** Caution propre au véhicule (FCFA) ; null = règle de l’agence. */
  depositAmount: vine.number().withoutDecimals().min(0).nullable().optional(),
  /** Identifiant du traceur GPS dans Traccar (uniqueId / IMEI). */
  gpsDeviceId: vine.string().trim().maxLength(64).nullable().optional(),
  saleNegotiable: vine.boolean().optional(),
  commissionPerDay: vine.number().min(0).optional(),
  insuranceCompany: vine.string().trim().maxLength(120).nullable().optional(),
  insuranceExpiresAt: isoDate().nullable().optional(),
  technicalVisitAt: isoDate().nullable().optional(),
  photoUrl: vine.string().trim().maxLength(500).nullable().optional(),
  notes: vine.string().trim().maxLength(2000).nullable().optional(),
})
