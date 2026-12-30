import { BaseMail } from '@adonisjs/mail'

type RentalInspectionMailInput = {
  email: string
  fullName: string | null
  companyName: string
  kind: 'departure' | 'return'
  rentalId: number
  vehicleLabel: string
  filename: string
  pdf: Buffer
  /** Contrat signé électroniquement avec l’état des lieux de départ. */
  contract?: { filename: string; pdf: Buffer } | null
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

/** État des lieux signé, envoyé au client en PDF après le départ et après le retour. */
export default class RentalInspectionNotification extends BaseMail {
  subject: string

  constructor(private payload: RentalInspectionMailInput) {
    super()
    this.subject =
      payload.kind === 'departure'
        ? `État des lieux de départ — ${payload.vehicleLabel}`
        : `État des lieux de retour — ${payload.vehicleLabel}`
  }

  #intro() {
    return this.payload.kind === 'departure'
      ? `Voici l’état des lieux fait à la remise du véhicule <strong>${escapeHtml(this.payload.vehicleLabel)}</strong> (location n°${this.payload.rentalId}). Gardez-le : il sera comparé au retour.`
      : `Voici l’état des lieux fait au retour du véhicule <strong>${escapeHtml(this.payload.vehicleLabel)}</strong> (location n°${this.payload.rentalId}), comparé à celui du départ.`
  }

  prepare() {
    const name = this.payload.fullName || 'Bonjour'
    this.message
      .to(this.payload.email)
      .html(
        `<!DOCTYPE html>
<html lang="fr">
<body style="font-family: system-ui, -apple-system, Segoe UI, sans-serif; line-height: 1.5; color: #0f172a; background: #f8fafc; padding: 24px;">
  <div style="max-width: 560px; margin: 0 auto; background: #fff; border-radius: 16px; padding: 28px; border: 1px solid #e2e8f0;">
    <p style="margin: 0 0 8px; font-size: 13px; letter-spacing: 0.08em; text-transform: uppercase; color: #64748b;">${escapeHtml(this.payload.companyName)}</p>
    <h1 style="margin: 0 0 16px; font-size: 22px;">${this.payload.kind === 'departure' ? 'État des lieux de départ' : 'État des lieux de retour'}</h1>
    <p>${this.payload.fullName ? `Bonjour ${escapeHtml(name)},` : 'Bonjour,'}</p>
    <p>${this.#intro()}</p>
    <p>Le document signé est en pièce jointe : kilométrage, carburant, photos et dégâts relevés.</p>
    ${this.payload.contract ? '<p>Vous avez aussi signé électroniquement le <strong>contrat de location</strong> : il est joint à cet e-mail.</p>' : ''}
    <p style="font-size: 13px; color: #64748b;">Une question sur ce document ? Contactez directement ${escapeHtml(this.payload.companyName)}.</p>
  </div>
</body>
</html>`
      )
      .text(
        [
          this.payload.fullName ? `Bonjour ${this.payload.fullName},` : 'Bonjour,',
          '',
          this.#intro().replace(/<[^>]+>/g, ''),
          'Le document signé est en pièce jointe.',
          ...(this.payload.contract
            ? ['Le contrat de location, signé électroniquement, est aussi joint.']
            : []),
          '',
          this.payload.companyName,
        ].join('\n')
      )
      .attachData(this.payload.pdf, {
        filename: this.payload.filename,
        contentType: 'application/pdf',
      })
    if (this.payload.contract) {
      this.message.attachData(this.payload.contract.pdf, {
        filename: this.payload.contract.filename,
        contentType: 'application/pdf',
      })
    }
  }
}
