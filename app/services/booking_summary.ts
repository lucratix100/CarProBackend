import logger from '@adonisjs/core/services/logger'
import mail from '@adonisjs/mail/services/main'
import type Rental from '#models/rental'
import ClientAccount from '#models/client_account'
import { mapsLink } from '#services/address_search_service'
import { rentalFinancials } from '#services/finance_service'
import { discountLabel, type DiscountKind } from '#services/loyalty_service'
import {
  agencyContactPhone,
  bookingFollowUpWhatsappText,
  buildWhatsappUrl,
  scheduleFromNotes,
  webClientBase,
} from '#services/agency_whatsapp_service'
import MarketplaceBookingSummaryNotification, {
  type BookingSummaryKind,
} from '#mails/marketplace_booking_summary_notification'

/** Tout ce que le client doit retrouver dans son récapitulatif de location. */
export type BookingSummary = {
  rentalId: number
  vehicleLabel: string
  agencyName: string | null
  agencyCity: string | null
  startDate: string
  endDate: string
  pickupTime: string | null
  returnTime: string | null
  days: number
  /** Prix/jour facturé, supplément chauffeur compris. */
  dailyPrice: number
  chauffeurDailyPrice: number | null
  pickupPlace: string | null
  pickupDetails: string | null
  pickupMapUrl: string | null
  returnPlace: string | null
  returnDetails: string | null
  returnMapUrl: string | null
  deliveryFee: number
  discountLabel: string | null
  discountAmount: number
  tva: number
  total: number
}

export type SummaryRow = { label: string; value: string; href?: string | null }

export const fcfa = (amount: number) =>
  `${String(Math.round(amount)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f')} FCFA`

const MONTHS = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
]

/** 2026-12-20 → « 20 décembre 2026 », sans dépendre de la langue du serveur. */
export function frLongDate(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  if (!y || !m || !d) return iso
  return `${d === 1 ? '1er' : d} ${MONTHS[m - 1]} ${y}`
}

const at = (date: string, time: string | null) =>
  time ? `${frLongDate(date)} à ${time}` : frLongDate(date)

const place = (name: string, details: string | null) => (details ? `${name} — ${details}` : name)

/** Lignes du récapitulatif, communes à l’e-mail et au message WhatsApp. */
export function bookingSummaryRows(s: BookingSummary): SummaryRow[] {
  const rows: SummaryRow[] = [
    { label: 'Réservation', value: `n° ${s.rentalId}` },
    { label: 'Véhicule', value: s.vehicleLabel },
  ]
  if (s.agencyName) {
    rows.push({
      label: 'Agence',
      value: s.agencyCity ? `${s.agencyName} (${s.agencyCity})` : s.agencyName,
    })
  }
  rows.push(
    { label: 'Départ', value: at(s.startDate, s.pickupTime) },
    { label: 'Retour', value: at(s.endDate, s.returnTime) },
    { label: 'Durée', value: `${s.days} jour${s.days > 1 ? 's' : ''}` },
    {
      label: 'Chauffeur',
      value: s.chauffeurDailyPrice ? `Oui (+${fcfa(s.chauffeurDailyPrice)}/jour)` : 'Non',
    },
    {
      label: 'Prise en main',
      value: s.pickupPlace ? place(s.pickupPlace, s.pickupDetails) : 'À l’agence',
      href: s.pickupMapUrl,
    },
    {
      label: 'Restitution',
      value: s.returnPlace ? place(s.returnPlace, s.returnDetails) : 'À l’agence',
      href: s.returnMapUrl,
    },
    { label: 'Prix', value: `${fcfa(s.dailyPrice)}/jour` }
  )
  if (s.deliveryFee > 0) rows.push({ label: 'Livraison', value: `+${fcfa(s.deliveryFee)}` })
  if (s.discountAmount > 0 && s.discountLabel) {
    rows.push({ label: s.discountLabel, value: `−${fcfa(s.discountAmount)}` })
  }
  if (s.tva > 0) rows.push({ label: 'TVA', value: fcfa(s.tva) })
  rows.push({ label: 'Total', value: fcfa(s.total) })
  return rows
}

/**
 * Confirmation que le client garde dans son WhatsApp (lien wa.me sans numéro :
 * il choisit « Moi » ou un proche dans la liste).
 */
export function bookingConfirmationShareText(s: BookingSummary, reservationsUrl: string) {
  const lines = [
    `✅ *Location confirmée — mobiprofil*`,
    '',
    ...bookingSummaryRows(s).map((row) => `• ${row.label} : ${row.value}`),
    '',
    'À prévoir le jour du départ : permis de conduire et pièce d’identité.',
    reservationsUrl,
  ]
  return lines.join('\n')
}

/** Charge la location et calcule son récapitulatif (montants identiques à « Mes réservations »). */
export async function loadBookingSummary(rental: Rental): Promise<BookingSummary> {
  await rental.load('vehicle', (vq) => vq.preload('agency', (aq) => aq.preload('city')))
  const finance = await rentalFinancials(rental)
  const schedule = scheduleFromNotes(rental.notes)
  const chauffeur = Number(rental.chauffeurDailyPrice ?? 0)
  const kind = (finance.discountTotal > 0 ? rental.discountKind : null) as DiscountKind | null
  const percent = rental.discountPercent ?? null

  return {
    rentalId: rental.id,
    vehicleLabel: rental.vehicle?.label ?? `Véhicule #${rental.vehicleId}`,
    agencyName: rental.vehicle?.agency?.name ?? null,
    agencyCity: rental.vehicle?.agency?.city?.name ?? null,
    startDate: rental.startDate.toISODate()!,
    endDate: rental.endDate.toISODate()!,
    pickupTime: schedule.pickupTime,
    returnTime: schedule.returnTime,
    days: finance.days,
    dailyPrice: Number(rental.dailyPrice),
    chauffeurDailyPrice: chauffeur > 0 ? chauffeur : null,
    pickupPlace: rental.pickupPlace,
    pickupDetails: rental.pickupDetails,
    pickupMapUrl:
      rental.pickupLat !== null && rental.pickupLng !== null
        ? mapsLink(rental.pickupLat, rental.pickupLng)
        : null,
    returnPlace: rental.returnPlace,
    returnDetails: rental.returnDetails,
    returnMapUrl:
      rental.returnLat !== null && rental.returnLng !== null
        ? mapsLink(rental.returnLat, rental.returnLng)
        : null,
    deliveryFee: finance.deliveryTotal,
    discountLabel: kind
      ? discountLabel(
          { kind, percent: percent ?? 0 },
          { dailyPrice: Number(rental.dailyPrice), days: finance.days },
          finance.discountTotal
        )
      : null,
    discountAmount: finance.discountTotal,
    tva: finance.tva,
    total: finance.ttc,
  }
}

/**
 * E-mail récapitulatif au client marketplace : « demande reçue » juste après la réservation,
 * « confirmée » quand l’agence valide. Best-effort : un échec d’envoi ne bloque jamais la location.
 */
export async function sendBookingSummaryEmail(
  rental: Rental,
  kind: BookingSummaryKind,
  /** Compte qui vient de réserver ; sinon le premier compte rattaché au client. */
  bookedBy?: ClientAccount | null
) {
  if (rental.source !== 'marketplace') return
  try {
    await rental.load('client')
    const account =
      bookedBy ??
      (rental.client
        ? await ClientAccount.query()
            .where('clientId', rental.client.id)
            .orderBy('id', 'asc')
            .first()
        : null)
    const email = account?.email || rental.client?.email || null
    if (!email) return

    const summary = await loadBookingSummary(rental)
    const reservationsUrl = `${webClientBase()}/reservations`
    const agencyPhone = await agencyContactPhone(rental.agencyId)
    const agencyWhatsappUrl = buildWhatsappUrl(
      agencyPhone,
      bookingFollowUpWhatsappText({
        agencyName: summary.agencyName,
        rentalId: summary.rentalId,
        vehicleLabel: summary.vehicleLabel,
        startDate: summary.startDate,
        endDate: summary.endDate,
        pickupTime: summary.pickupTime,
        returnTime: summary.returnTime,
      })
    )

    await mail.send(
      new MarketplaceBookingSummaryNotification({
        kind,
        email,
        fullName: account?.fullName || rental.client?.fullName || null,
        summary,
        reservationsUrl,
        agencyWhatsappUrl,
        shareWhatsappUrl:
          kind === 'confirmed'
            ? `https://wa.me/?text=${encodeURIComponent(bookingConfirmationShareText(summary, reservationsUrl))}`
            : null,
      })
    )
  } catch (error) {
    logger.error(
      { err: error, rentalId: rental.id, kind },
      '[marketplace] Échec e-mail récapitulatif'
    )
  }
}
