import { BaseMail } from '@adonisjs/mail'
import { bookingSummaryRows, frLongDate, type BookingSummary } from '#services/booking_summary'

export type BookingSummaryKind = 'received' | 'confirmed'

type BookingSummaryMailInput = {
  kind: BookingSummaryKind
  email: string
  fullName: string | null
  summary: BookingSummary
  reservationsUrl: string
  /** Écrire à l’agence sur WhatsApp, message pré-rempli ; null si l’agence n’a pas de numéro. */
  agencyWhatsappUrl: string | null
  /** Garder la confirmation dans WhatsApp (wa.me sans numéro) ; confirmée uniquement. */
  shareWhatsappUrl: string | null
}

const COPY = {
  received: {
    subject: (s: BookingSummary) => `Demande reçue : ${s.vehicleLabel}, ${frLongDate(s.startDate)}`,
    title: 'Demande de location reçue',
    intro: (agency: string) =>
      `Votre demande a bien été transmise à ${agency}. Voici son récapitulatif.`,
    next: 'L’agence vous répond rapidement : vous recevrez un e-mail dès qu’elle aura confirmé. Aucun paiement n’est demandé pour l’instant.',
  },
  confirmed: {
    subject: (s: BookingSummary) =>
      `Location confirmée : ${s.vehicleLabel}, ${frLongDate(s.startDate)}`,
    title: 'Votre location est confirmée',
    intro: (agency: string) => `Bonne nouvelle : ${agency} a confirmé votre location.`,
    next: 'Le jour du départ, présentez votre permis de conduire et votre pièce d’identité.',
  },
} as const

/** Récapitulatif de location envoyé au client marketplace (demande reçue, puis confirmée). */
export default class MarketplaceBookingSummaryNotification extends BaseMail {
  constructor(private payload: BookingSummaryMailInput) {
    super()
    this.subject = COPY[payload.kind].subject(payload.summary)
  }

  prepare() {
    const name = this.payload.fullName?.trim() || this.payload.email
    this.message.to(this.payload.email).html(this.html(name)).text(this.text(name))
  }

  #agency() {
    return this.payload.summary.agencyName || 'l’agence'
  }

  html(name: string) {
    const copy = COPY[this.payload.kind]
    const rows = bookingSummaryRows(this.payload.summary)
    const last = rows.length - 1
    const table = rows
      .map((row, i) => {
        const total = i === last
        const value = row.href
          ? `${escapeHtml(row.value)}<br><a href="${escapeHtml(row.href)}" style="color: #3f3f6d; font-size: 13px;">Voir sur la carte</a>`
          : escapeHtml(row.value)
        const border = total ? 'border-top: 2px solid #0f172a;' : 'border-top: 1px solid #e2e8f0;'
        const weight = total ? 'font-weight: 700; font-size: 16px;' : ''
        return `<tr>
        <td style="padding: 10px 12px 10px 0; color: #64748b; vertical-align: top; white-space: nowrap; ${border} ${weight}">${escapeHtml(row.label)}</td>
        <td style="padding: 10px 0; text-align: right; vertical-align: top; ${border} ${weight}">${value}</td>
      </tr>`
      })
      .join('\n')

    const buttons = [
      this.payload.shareWhatsappUrl
        ? button(this.payload.shareWhatsappUrl, 'Garder la confirmation dans WhatsApp', '#128c4a')
        : null,
      this.payload.agencyWhatsappUrl
        ? button(this.payload.agencyWhatsappUrl, 'Écrire à l’agence sur WhatsApp', '#128c4a', true)
        : null,
      button(this.payload.reservationsUrl, 'Voir mes réservations', '#3f3f6d'),
    ]
      .filter(Boolean)
      .join('\n')

    return `<!DOCTYPE html>
<html lang="fr">
<body style="margin: 0; font-family: system-ui, -apple-system, Segoe UI, sans-serif; line-height: 1.5; color: #0f172a; background: #f8fafc; padding: 24px;">
  <div style="max-width: 560px; margin: 0 auto; background: #fff; border-radius: 16px; padding: 28px; border: 1px solid #e2e8f0;">
    <p style="margin: 0 0 8px; font-size: 13px; letter-spacing: 0.08em; text-transform: uppercase; color: #64748b;">mobiprofil</p>
    <h1 style="margin: 0 0 16px; font-size: 22px;">${copy.title}</h1>
    <p style="margin: 0 0 12px;">Bonjour ${escapeHtml(name)},</p>
    <p style="margin: 0 0 20px;">${escapeHtml(copy.intro(this.#agency()))}</p>
    <table role="presentation" style="width: 100%; border-collapse: collapse; font-size: 14px;">
      ${table}
    </table>
    <p style="margin: 20px 0 0; padding: 12px 14px; background: #f1f5f9; border-radius: 10px; font-size: 14px;">${escapeHtml(copy.next)}</p>
    <div style="margin: 24px 0 0;">
      ${buttons}
    </div>
  </div>
</body>
</html>`
  }

  text(name: string) {
    const copy = COPY[this.payload.kind]
    return [
      `Bonjour ${name},`,
      '',
      copy.intro(this.#agency()),
      '',
      ...bookingSummaryRows(this.payload.summary).map(
        (row) => `${row.label} : ${row.value}${row.href ? ` (${row.href})` : ''}`
      ),
      '',
      copy.next,
      '',
      this.payload.shareWhatsappUrl
        ? `Garder la confirmation dans WhatsApp : ${this.payload.shareWhatsappUrl}`
        : null,
      this.payload.agencyWhatsappUrl
        ? `Écrire à l’agence sur WhatsApp : ${this.payload.agencyWhatsappUrl}`
        : null,
      `Mes réservations : ${this.payload.reservationsUrl}`,
      '',
      '— mobiprofil',
    ]
      .filter((line) => line !== null)
      .join('\n')
  }
}

function button(href: string, label: string, color: string, outline = false) {
  const style = outline
    ? `background: #fff; color: #128c4a; border: 2px solid ${color};`
    : `background: ${color}; color: #fff; border: 2px solid ${color};`
  return `<a href="${escapeHtml(href)}" style="display: block; text-align: center; ${style} text-decoration: none; padding: 12px 20px; border-radius: 10px; font-weight: 600; margin: 0 0 10px;">${escapeHtml(label)}</a>`
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}
