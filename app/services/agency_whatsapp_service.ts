import env from '#start/env'
import { mapsLink } from '#services/address_search_service'
import User from '#models/user'
import Setting from '#models/setting'

export function isPhoneComplete(phone?: string | null) {
  if (!phone) return false
  const n = phone.trim().toLowerCase()
  return n.length >= 5 && n !== 'à compléter' && n !== 'a completer'
}

/** Digits only E.164-ish for wa.me (Senegal-friendly). */
export function toWhatsappDigits(phone: string): string | null {
  const digits = phone.replace(/\D/g, '')
  if (!digits) return null

  let local = digits
  if (local.startsWith('00221')) local = local.slice(5)
  else if (local.startsWith('221') && local.length > 9) local = local.slice(3)
  if (local.startsWith('0') && local.length > 8) local = local.slice(1)

  if (local.length === 9) return `221${local}`
  if (digits.startsWith('00') && digits.length >= 11) return digits.slice(2)
  if (digits.length >= 10) return digits
  return null
}

export function buildWhatsappUrl(phone: string | null | undefined, text: string) {
  if (!phone) return null
  const digits = toWhatsappDigits(phone)
  if (!digits) return null
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}

export function webClientBase() {
  return (env.get('WEB_CLIENT_URL') || env.get('FRONTEND_URL') || 'http://localhost:3001').replace(
    /\/$/,
    ''
  )
}

/**
 * Numéro WhatsApp de l'agence : celui saisi dans ses paramètres en priorité,
 * sinon le téléphone du premier admin actif.
 */
export async function agencyContactPhone(agencyId: number) {
  const settings = await Setting.query().where('agencyId', agencyId).select('whatsappPhone').first()
  if (settings?.whatsappPhone && toWhatsappDigits(settings.whatsappPhone)) {
    return settings.whatsappPhone.trim()
  }

  const admin = await User.query()
    .where('agencyId', agencyId)
    .where('role', 'admin')
    .where('status', 'active')
    .whereNotNull('phone')
    .orderBy('id', 'asc')
    .first()
  return isPhoneComplete(admin?.phone) ? admin!.phone!.trim() : null
}

const fcfa = (amount: number) =>
  `${String(Math.round(amount)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} FCFA`

/** 2026-12-20 → 20/12/2026 */
const frDate = (iso: string) => iso.slice(0, 10).split('-').reverse().join('/')

const at = (date: string, time?: string | null) =>
  time ? `${frDate(date)} à ${time}` : frDate(date)

/** Message pré-rempli envoyé par le client à l’agence après sa demande de location. */
export function bookingWhatsappText(input: {
  agencyName: string | null
  rentalId: number
  vehicleLabel: string
  plate: string | null
  startDate: string
  endDate: string
  pickupTime?: string | null
  returnTime?: string | null
  days: number
  /** Prix/jour facturé, supplément chauffeur compris. */
  dailyPrice: number
  /** Supplément chauffeur/jour, null si sans chauffeur. */
  chauffeurDailyPrice: number | null
  /** Livraison / récupération, si le client en a demandé. */
  delivery?: {
    deliveryFee: number
    pickupFee: number
    returnFee: number
    pickupPlace: string | null
    pickupDetails: string | null
    returnPlace: string | null
    returnDetails: string | null
    pickupLat?: number | null
    pickupLng?: number | null
    returnLat?: number | null
    returnLng?: number | null
  } | null
  /** Remise fidélité / parrainage appliquée, prise sur la commission de l’agence. */
  discount?: { label: string; amount: number } | null
  clientName: string
  phone: string
  email?: string | null
  licenseNumber?: string | null
  licenseExpiresAt?: string | null
  idCardNumber?: string | null
  notes?: string | null
  link: string
}) {
  const lines: (string | null)[] = [
    `Bonjour ${input.agencyName || 'l’agence'},`,
    `je viens d’envoyer une demande de location sur mobiprofil (n° ${input.rentalId}).`,
    '',
    '*Location*',
    `• Véhicule : ${input.vehicleLabel}${input.plate ? ` (${input.plate})` : ''}`,
    `• Du ${at(input.startDate, input.pickupTime)} au ${at(input.endDate, input.returnTime)} (${input.days} jour${input.days > 1 ? 's' : ''})`,
    input.chauffeurDailyPrice
      ? `• Chauffeur : oui (+${fcfa(input.chauffeurDailyPrice)}/jour)`
      : '• Chauffeur : non',
    input.delivery?.pickupPlace
      ? `• Livraison : ${input.delivery.pickupPlace}${input.delivery.pickupDetails ? ` — ${input.delivery.pickupDetails}` : ''} (+${fcfa(input.delivery.pickupFee)})`
      : '• Retrait : à l’agence',
    input.delivery?.pickupPlace &&
    input.delivery.pickupLat != null &&
    input.delivery.pickupLng != null
      ? `  📍 ${mapsLink(input.delivery.pickupLat, input.delivery.pickupLng)}`
      : null,
    input.delivery?.returnPlace
      ? `• Récupération : ${input.delivery.returnPlace}${input.delivery.returnDetails ? ` — ${input.delivery.returnDetails}` : ''} (+${fcfa(input.delivery.returnFee)})`
      : '• Retour : à l’agence',
    input.delivery?.returnPlace &&
    input.delivery.returnLat != null &&
    input.delivery.returnLng != null
      ? `  📍 ${mapsLink(input.delivery.returnLat, input.delivery.returnLng)}`
      : null,
    `• Prix : ${fcfa(input.dailyPrice)}/jour`,
    input.discount && input.discount.amount > 0
      ? `• ${input.discount.label} : −${fcfa(input.discount.amount)}`
      : null,
    `• Total estimé : ${fcfa(input.dailyPrice * input.days + (input.delivery?.deliveryFee ?? 0) - (input.discount?.amount ?? 0))}`,
    '',
    '*Client*',
    `• Nom : ${input.clientName}`,
    `• Téléphone : ${input.phone}`,
    input.email ? `• E-mail : ${input.email}` : null,
    input.licenseNumber
      ? `• Permis : ${input.licenseNumber}${input.licenseExpiresAt ? ` (valable jusqu’au ${frDate(input.licenseExpiresAt)})` : ''}`
      : null,
    input.idCardNumber ? `• Pièce d’identité : ${input.idCardNumber}` : null,
    input.notes?.trim() ? `• Message : ${input.notes.trim()}` : null,
    '',
    input.link,
  ]
  return lines.filter((line) => line !== null).join('\n')
}

/**
 * Message de suivi envoyé par le client à l’agence depuis « Mes réservations » :
 * court, il rappelle juste de quelle réservation il s’agit.
 */
export function bookingFollowUpWhatsappText(input: {
  agencyName: string | null
  rentalId: number
  vehicleLabel: string
  startDate: string
  endDate: string
  pickupTime?: string | null
  returnTime?: string | null
}) {
  return [
    `Bonjour ${input.agencyName || 'l’agence'},`,
    `je vous contacte au sujet de ma réservation mobiprofil n° ${input.rentalId} :`,
    `${input.vehicleLabel}, du ${at(input.startDate, input.pickupTime)} au ${at(input.endDate, input.returnTime)}.`,
  ].join('\n')
}

/** Relit « Horaires : départ 08:00 · retour 18:00 » écrit dans les notes à la réservation. */
export function scheduleFromNotes(notes: string | null | undefined) {
  const line = notes?.split('\n').find((l) => l.startsWith('Horaires :')) ?? ''
  const pickup = line.match(/départ (\d{1,2}:\d{2})/)
  const ret = line.match(/retour (\d{1,2}:\d{2})/)
  return { pickupTime: pickup?.[1] ?? null, returnTime: ret?.[1] ?? null }
}

export type ClientWhatsappKind = 'confirmed' | 'cancelled' | 'review'

/**
 * Message pré-rempli de l’agence vers le client d’une demande marketplace, selon où en est la
 * location : confirmation, annulation par l’agence, ou demande d’avis une fois terminée.
 * null quand il n’y a rien à dire ou pas de numéro utilisable.
 */
export function clientWhatsappMessage(input: {
  source: string
  status: string
  cancelledBy?: string | null
  cancelReason?: string | null
  reviewed: boolean
  clientName: string | null
  clientPhone: string | null
  agencyName: string | null
  vehicleLabel: string
  startDate: string
  endDate: string
  reviewUrl: string
  catalogUrl: string
}): { kind: ClientWhatsappKind; text: string; url: string } | null {
  if (input.source !== 'marketplace' || !isPhoneComplete(input.clientPhone)) return null

  const firstName = input.clientName?.trim().split(/\s+/)[0]
  const hello = `Bonjour${firstName ? ` ${firstName}` : ''},`
  const from = input.agencyName
    ? `c’est ${input.agencyName}, via mobiprofil.`
    : 'c’est votre agence, via mobiprofil.'
  const period = `du ${frDate(input.startDate)} au ${frDate(input.endDate)}`

  let kind: ClientWhatsappKind
  let lines: string[]
  if (input.status === 'Réservée' || input.status === 'En cours') {
    kind = 'confirmed'
    lines = [
      `${hello} ${from}`,
      `Votre réservation de ${input.vehicleLabel} ${period} est confirmée.`,
      'Le jour du départ, venez avec votre permis de conduire et votre pièce d’identité.',
      'Une question ? Répondez simplement à ce message.',
    ]
  } else if (input.status === 'Annulée' && input.cancelledBy === 'agency') {
    kind = 'cancelled'
    lines = [
      `${hello} ${from}`,
      `Nous ne pouvons pas assurer votre location de ${input.vehicleLabel} ${period}.`,
      input.cancelReason?.trim() ? `Motif : ${input.cancelReason.trim()}` : '',
      `D’autres voitures sont disponibles sur mobiprofil : ${input.catalogUrl}`,
    ]
  } else if (input.status === 'Terminée' && !input.reviewed) {
    kind = 'review'
    lines = [
      `${hello} ${from}`,
      `Merci d’avoir loué ${input.vehicleLabel} chez nous.`,
      `Votre avis compte beaucoup pour nous, il ne prend qu’une minute : ${input.reviewUrl}`,
    ]
  } else {
    return null
  }

  const text = lines.filter(Boolean).join('\n')
  const url = buildWhatsappUrl(input.clientPhone, text)
  return url ? { kind, text, url } : null
}
