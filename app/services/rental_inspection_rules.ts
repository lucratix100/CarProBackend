import { createHash } from 'node:crypto'
import type RentalInspection from '#models/rental_inspection'
import type { InspectionEquipment } from '#models/rental_inspection'

export type InspectionKind = 'departure' | 'return'
export type InspectionSlot =
  'front' | 'back' | 'left' | 'right' | 'interior' | 'dashboard' | 'damage' | 'other'

export const INSPECTION_KIND_LABELS: Record<InspectionKind, string> = {
  departure: 'départ',
  return: 'retour',
}

/** Carburant en quarts de réservoir. */
export const FUEL_LABELS = ['Vide', '1/4', '1/2', '3/4', 'Plein'] as const

export const SLOT_LABELS: Record<InspectionSlot, string> = {
  front: 'Avant',
  back: 'Arrière',
  left: 'Côté gauche',
  right: 'Côté droit',
  interior: 'Intérieur',
  dashboard: 'Tableau de bord',
  damage: 'Dégât',
  other: 'Autre',
}

export const INSPECTION_PHOTO_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif']
/** Statuts où une voiture peut être remise ou rendue. */
export const INSPECTABLE_STATUSES = ['Réservée', 'En cours', 'Terminée']

export type InspectionPayload = {
  kind: InspectionKind
  mileage: number
  fuelLevel: number
  equipment: InspectionEquipment
  notes?: string
  signerName: string
  depositRetained?: number
  retentionReason?: string
  contractAccepted?: boolean
  photos: Array<{ slot: InspectionSlot; note?: string }>
}

/**
 * Règles métier d’un état des lieux, sans base de données.
 * Renvoie le message à afficher, ou null si tout est bon.
 */
export function inspectionRuleError(input: {
  payload: InspectionPayload
  rentalStatus: string
  departureMileage: number | null
  depositAmount: number | null
}): string | null {
  const { payload } = input
  if (!INSPECTABLE_STATUSES.includes(input.rentalStatus)) {
    return 'L’état des lieux se fait sur une location réservée, en cours ou terminée.'
  }
  if (
    payload.kind === 'return' &&
    input.departureMileage !== null &&
    payload.mileage < input.departureMileage
  ) {
    return `Le kilométrage du retour (${payload.mileage}) est inférieur à celui du départ (${input.departureMileage}).`
  }
  if (payload.contractAccepted && payload.kind !== 'departure') {
    return 'Le contrat se signe avec l’état des lieux de départ.'
  }
  const retained = payload.depositRetained ?? 0
  if (retained > 0) {
    if (payload.kind !== 'return') return 'La retenue sur caution se fait au retour.'
    const deposit = input.depositAmount ?? 0
    if (retained > deposit) {
      return deposit > 0
        ? `La retenue dépasse la caution (${deposit} F).`
        : 'Aucune caution n’est prévue sur cette location.'
    }
    if (!payload.retentionReason?.trim()) return 'Indiquez le motif de la retenue.'
  }
  if (payload.photos.some((photo) => photo.slot === 'damage' && !photo.note?.trim())) {
    return 'Décrivez chaque dégât photographié.'
  }
  return null
}

/** Comparaison départ / retour pour l’écran et le PDF. */
export function inspectionComparison(
  departure: Pick<RentalInspection, 'mileage' | 'fuelLevel'> | null,
  ret: Pick<RentalInspection, 'mileage' | 'fuelLevel'> | null,
  newDamages = 0
) {
  return {
    distance: departure && ret ? Math.max(0, ret.mileage - departure.mileage) : null,
    /** En quarts : négatif = la voiture revient avec moins de carburant. */
    fuelDelta: departure && ret ? ret.fuelLevel - departure.fuelLevel : null,
    newDamages: ret ? newDamages : 0,
  }
}

export function fuelDeltaLabel(delta: number | null) {
  if (delta === null) return '—'
  if (delta === 0) return 'Même niveau'
  const quarters = Math.abs(delta)
  const amount = quarters === 4 ? 'un plein' : `${quarters}/4 de réservoir`
  return delta < 0 ? `${amount} en moins` : `${amount} en plus`
}

export function inspectionFilename(rentalId: number) {
  return `etat-des-lieux-location-${rentalId}.pdf`
}

type ContractTermsSource = {
  id: number
  vehicleId: number
  clientId: number
  startDate: { toISODate(): string | null }
  endDate: { toISODate(): string | null }
  dailyPrice: number
  chauffeurDailyPrice: number | null
  deliveryFee: number | null
  discountAmount: number | null
  discountPercent: number | null
  depositAmount: number | null
}

/**
 * Conditions du contrat couvertes par la signature : véhicule, client,
 * dates, prix, remise et caution. Le montant réglé n’en fait pas partie
 * (un paiement ne modifie pas le contrat).
 */
export function contractTerms(rental: ContractTermsSource) {
  return {
    rentalId: rental.id,
    vehicleId: rental.vehicleId,
    clientId: rental.clientId,
    startDate: rental.startDate.toISODate(),
    endDate: rental.endDate.toISODate(),
    dailyPrice: Number(rental.dailyPrice ?? 0),
    chauffeurDailyPrice: Number(rental.chauffeurDailyPrice ?? 0),
    deliveryFee: Number(rental.deliveryFee ?? 0),
    discountAmount: Number(rental.discountAmount ?? 0),
    discountPercent: rental.discountPercent === null ? null : Number(rental.discountPercent),
    depositAmount: rental.depositAmount === null ? null : Number(rental.depositAmount),
  }
}

/** Empreinte SHA-256 des conditions du contrat. */
export function contractFingerprint(rental: ContractTermsSource) {
  return createHash('sha256')
    .update(JSON.stringify(contractTerms(rental)))
    .digest('hex')
}

/** État de la signature électronique du contrat, pour l’écran et le PDF. */
export function contractSignatureState(
  rental: ContractTermsSource & {
    contractSignedAt: { toISO(): string | null } | null
    contractFingerprint: string | null
  }
) {
  if (!rental.contractSignedAt || !rental.contractFingerprint) {
    return { signed: false as const, signedAt: null, modifiedSinceSignature: false }
  }
  return {
    signed: true as const,
    signedAt: rental.contractSignedAt.toISO(),
    modifiedSinceSignature: contractFingerprint(rental) !== rental.contractFingerprint,
  }
}
