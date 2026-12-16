import env from '#start/env'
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
    `• Prix : ${fcfa(input.dailyPrice)}/jour`,
    `• Total estimé : ${fcfa(input.dailyPrice * input.days)}`,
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
