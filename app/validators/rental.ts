import vine from '@vinejs/vine'

const isoDate = () => vine.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const rentalStatuses = ['En attente', 'Réservée', 'En cours', 'Terminée', 'Annulée'] as const

export const createRentalValidator = vine.create({
  vehicleId: vine.number().positive(),
  clientId: vine.number().positive(),
  startDate: isoDate(),
  endDate: isoDate(),
  dailyPrice: vine.number().min(0),
  amountPaid: vine.number().min(0).optional(),
  depositAmount: vine.number().withoutDecimals().min(0).nullable().optional(),
  status: vine.enum(rentalStatuses),
  notes: vine.string().trim().maxLength(2000).optional(),
  deliveryFee: vine.number().withoutDecimals().min(0).max(1000000).optional(),
  pickupPlace: vine.string().trim().maxLength(160).nullable().optional(),
  pickupDetails: vine.string().trim().maxLength(200).nullable().optional(),
  returnPlace: vine.string().trim().maxLength(160).nullable().optional(),
  returnDetails: vine.string().trim().maxLength(200).nullable().optional(),
})

export const updateRentalValidator = vine.create({
  vehicleId: vine.number().positive().optional(),
  clientId: vine.number().positive().optional(),
  startDate: isoDate().optional(),
  endDate: isoDate().optional(),
  dailyPrice: vine.number().min(0).optional(),
  amountPaid: vine.number().min(0).optional(),
  depositAmount: vine.number().withoutDecimals().min(0).nullable().optional(),
  /** Revenir à la règle de caution de l’agence / du véhicule. */
  depositAuto: vine.boolean().optional(),
  status: vine.enum(rentalStatuses).optional(),
  notes: vine.string().trim().maxLength(2000).nullable().optional(),
  cancelReason: vine.string().trim().minLength(2).maxLength(2000).optional(),
  deliveryFee: vine.number().withoutDecimals().min(0).max(1000000).optional(),
  pickupPlace: vine.string().trim().maxLength(160).nullable().optional(),
  pickupDetails: vine.string().trim().maxLength(200).nullable().optional(),
  returnPlace: vine.string().trim().maxLength(160).nullable().optional(),
  returnDetails: vine.string().trim().maxLength(200).nullable().optional(),
})

export const extendRentalValidator = vine.create({
  newEndDate: isoDate(),
  dailyPrice: vine.number().min(0).optional(),
  notes: vine.string().trim().maxLength(2000).optional(),
})

export const marketplaceBookingValidator = vine.create({
  vehicleId: vine.number().positive(),
  startDate: isoDate(),
  endDate: isoDate(),
  pickupTime: vine
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional(),
  returnTime: vine
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .optional(),
  notes: vine.string().trim().maxLength(2000).optional(),
  /** Chauffeur en option, facturé en supplément par jour. */
  withChauffeur: vine.boolean().optional(),
  /** Remise / retour : 'agency', 'custom' ou l’id d’un lieu de l’agence. */
  pickupPlace: vine.string().trim().maxLength(48).optional(),
  pickupDetails: vine.string().trim().maxLength(200).optional(),
  returnPlace: vine.string().trim().maxLength(48).optional(),
  returnDetails: vine.string().trim().maxLength(200).optional(),
  /** Point GPS de remise / retour (adresse choisie ou position du client). */
  pickupLat: vine.number().min(-90).max(90).optional(),
  pickupLng: vine.number().min(-180).max(180).optional(),
  returnLat: vine.number().min(-90).max(90).optional(),
  returnLng: vine.number().min(-180).max(180).optional(),
  /** Nom saisi à la réservation (comptes créés par code e-mail, sans nom). */
  fullName: vine.string().trim().minLength(2).maxLength(160).optional(),
  phone: vine.string().trim().minLength(5).maxLength(40).optional(),
  licenseNumber: vine.string().trim().minLength(2).maxLength(80).optional(),
  licenseExpiresAt: isoDate().optional(),
  idCardNumber: vine.string().trim().minLength(2).maxLength(80).optional(),
})

export const cancelMarketplaceBookingValidator = vine.create({
  reason: vine.string().trim().maxLength(2000).optional(),
})

export const rejectRentalValidator = vine.create({
  reason: vine.string().trim().minLength(2).maxLength(2000).optional(),
})

export const cancelRentalValidator = vine.create({
  reason: vine.string().trim().minLength(2).maxLength(2000).optional(),
})

export const rentalDepositStatusValidator = vine.create({
  status: vine.enum(['pending', 'received', 'returned'] as const),
})

export const INSPECTION_PHOTO_SLOTS = [
  'front',
  'back',
  'left',
  'right',
  'interior',
  'dashboard',
  'damage',
  'other',
] as const

/** État des lieux : la partie « data » (JSON) de l’envoi multipart. */
export const rentalInspectionValidator = vine.create({
  kind: vine.enum(['departure', 'return'] as const),
  mileage: vine.number().withoutDecimals().min(0).max(3_000_000),
  fuelLevel: vine.number().withoutDecimals().min(0).max(4),
  equipment: vine.object({
    spareWheel: vine.boolean(),
    jack: vine.boolean(),
    papers: vine.boolean(),
    keys: vine.number().withoutDecimals().min(0).max(10),
  }),
  notes: vine.string().trim().maxLength(2000).optional(),
  signerName: vine.string().trim().minLength(2).maxLength(150),
  depositRetained: vine.number().withoutDecimals().min(0).optional(),
  retentionReason: vine.string().trim().maxLength(1000).optional(),
  /** Départ : le client a lu et accepte le contrat, sa signature vaut pour les deux. */
  contractAccepted: vine.boolean().optional(),
  photos: vine
    .array(
      vine.object({
        slot: vine.enum(INSPECTION_PHOTO_SLOTS),
        note: vine.string().trim().maxLength(500).optional(),
      })
    )
    .maxLength(30),
})
