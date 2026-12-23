import { BaseMail } from '@adonisjs/mail'

type ReviewInvitationMailInput = {
  email: string
  fullName: string | null
  vehicleLabel: string
  agencyName: string | null
  startDate: string
  endDate: string
  reviewUrl: string
  /** Deuxième et dernier envoi, quelques jours après le premier. */
  reminder: boolean
}

function formatDateFr(iso: string) {
  const date = new Date(`${iso.slice(0, 10)}T12:00:00`)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
}

/**
 * Après une location marketplace terminée : invite le client à noter l’agence.
 */
export default class MarketplaceReviewInvitationNotification extends BaseMail {
  constructor(private payload: ReviewInvitationMailInput) {
    super()
    this.subject = payload.reminder
      ? `Rappel : votre avis sur ${payload.agencyName ?? 'votre location'}`
      : 'Comment s’est passée votre location ?'
  }

  prepare() {
    const name = this.payload.fullName || this.payload.email
    this.message.to(this.payload.email).html(this.#html(name)).text(this.#text(name))
  }

  #period() {
    return `${formatDateFr(this.payload.startDate)} → ${formatDateFr(this.payload.endDate)}`
  }

  #html(name: string) {
    const agency = this.payload.agencyName
      ? ` chez <strong>${escapeHtml(this.payload.agencyName)}</strong>`
      : ''
    return `
<!DOCTYPE html>
<html lang="fr">
<body style="font-family: system-ui, -apple-system, Segoe UI, sans-serif; line-height: 1.5; color: #0f172a; background: #f8fafc; padding: 24px;">
  <div style="max-width: 560px; margin: 0 auto; background: #fff; border-radius: 16px; padding: 28px; border: 1px solid #e2e8f0;">
    <p style="margin: 0 0 8px; font-size: 13px; letter-spacing: 0.08em; text-transform: uppercase; color: #64748b;">mobiprofil</p>
    <h1 style="margin: 0 0 16px; font-size: 22px;">Comment s’est passée votre location ?</h1>
    <p>Bonjour ${escapeHtml(name)},</p>
    <p>
      Vous avez loué <strong>${escapeHtml(this.payload.vehicleLabel)}</strong>${agency}
      (${escapeHtml(this.#period())}).
    </p>
    <p>
      Donnez une note en moins d’une minute : propreté, ponctualité, état du véhicule et
      communication. Votre avis aide les autres clients à choisir leur agence.
    </p>
    <p style="margin: 28px 0;">
      <a href="${this.payload.reviewUrl}" style="display: inline-block; background: #3f3f6d; color: #fff; text-decoration: none; padding: 12px 20px; border-radius: 10px; font-weight: 600;">
        Donner mon avis
      </a>
    </p>
    <p style="font-size: 13px; color: #64748b;">
      ${
        this.payload.reminder
          ? 'C’est notre dernier message à ce sujet.'
          : 'Si vous ne répondez pas, nous vous enverrons un seul rappel.'
      }
    </p>
  </div>
</body>
</html>`
  }

  #text(name: string) {
    return [
      `Bonjour ${name},`,
      '',
      `Vous avez loué ${this.payload.vehicleLabel}${
        this.payload.agencyName ? ` chez ${this.payload.agencyName}` : ''
      } (${this.#period()}).`,
      'Donnez une note en moins d’une minute : propreté, ponctualité, état du véhicule et communication.',
      '',
      `Donner mon avis : ${this.payload.reviewUrl}`,
      '',
      this.payload.reminder
        ? 'C’est notre dernier message à ce sujet.'
        : 'Si vous ne répondez pas, nous vous enverrons un seul rappel.',
      '',
      '— mobiprofil',
    ].join('\n')
  }
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}
