import env from '#start/env'
import logger from '@adonisjs/core/services/logger'

const ORANGE = 'https://api.orange.com'
/** Expéditeur imposé par l'API SMS Senegal d'Orange. */
const SENDER = 'tel:+2210000'

export function loginCodeMessage(code: string) {
  return `mobiprofil : votre code de connexion est ${code}. Il expire dans 5 minutes.`
}

type Options = {
  clientId: string
  clientSecret: string
  fetch?: typeof fetch
  log?: (message: string) => void
}

/**
 * Envoi de SMS par l'API SMS Senegal d'Orange (jeton OAuth client_credentials, gardé jusqu'à son expiration).
 * Sans clés (développement), le message est écrit dans les logs au lieu d'être envoyé.
 */
export class OrangeSms {
  #token: { value: string; expiresAt: number } | null = null
  #fetch: typeof fetch
  #log: (message: string) => void

  constructor(private options: Options) {
    this.#fetch = options.fetch ?? fetch
    this.#log = options.log ?? ((m) => logger.info(m))
  }

  get configured() {
    return Boolean(this.options.clientId && this.options.clientSecret)
  }

  async send(to: string, message: string): Promise<{ sent: boolean }> {
    if (!this.configured) {
      this.#log(`[sms] Orange non configuré, message non envoyé à ${to} : ${message}`)
      return { sent: false }
    }
    const token = await this.#accessToken()
    const sender = encodeURIComponent(SENDER)
    const res = await this.#fetch(`${ORANGE}/smsmessaging/v1/outbound/${sender}/requests`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        outboundSMSMessageRequest: {
          address: `tel:${to}`,
          senderAddress: SENDER,
          outboundSMSTextMessage: { message },
        },
      }),
    })
    if (!res.ok) {
      if (res.status === 401) this.#token = null
      throw new Error(`Orange SMS ${res.status} : ${(await res.text()).slice(0, 300)}`)
    }
    return { sent: true }
  }

  async #accessToken() {
    if (this.#token && this.#token.expiresAt > Date.now()) return this.#token.value
    const basic = Buffer.from(`${this.options.clientId}:${this.options.clientSecret}`).toString('base64')
    const res = await this.#fetch(`${ORANGE}/oauth/v3/token`, {
      method: 'POST',
      headers: { 'Authorization': `Basic ${basic}`, 'Content-Type': 'application/x-www-form-urlencoded', 'Accept': 'application/json' },
      body: 'grant_type=client_credentials',
    })
    if (!res.ok) throw new Error(`Orange OAuth ${res.status} : ${(await res.text()).slice(0, 300)}`)
    const json = (await res.json()) as { access_token: string; expires_in?: number }
    // Marge d'une minute avant l'expiration annoncée.
    this.#token = { value: json.access_token, expiresAt: Date.now() + ((json.expires_in ?? 3600) - 60) * 1000 }
    return this.#token.value
  }
}

let shared: OrangeSms | null = null
export function orangeSms() {
  shared ??= new OrangeSms({
    clientId: env.get('ORANGE_SMS_CLIENT_ID', '') ?? '',
    clientSecret: env.get('ORANGE_SMS_CLIENT_SECRET', '') ?? '',
  })
  return shared
}
