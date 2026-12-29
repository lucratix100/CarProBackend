/**
 * Limite de tentatives en mémoire (une seule instance de l’API).
 * Fenêtre fixe : `max` essais par `windowMs`, par clé (IP, IP + email…).
 */
export type RateRule = { max: number; windowMs: number }

type Bucket = { count: number; resetAt: number }

export class RateLimiter {
  #buckets = new Map<string, Bucket>()
  #now: () => number

  constructor(now: () => number = Date.now) {
    this.#now = now
  }

  hit(key: string, rule: RateRule): { allowed: boolean; retryAfterSeconds: number } {
    const now = this.#now()
    let bucket = this.#buckets.get(key)
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + rule.windowMs }
      this.#buckets.set(key, bucket)
    }
    bucket.count += 1
    this.#sweep(now)

    const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))
    return { allowed: bucket.count <= rule.max, retryAfterSeconds }
  }

  /** État de la clé sans compter de nouvel essai. */
  peek(key: string, rule: RateRule): { allowed: boolean; retryAfterSeconds: number } {
    const now = this.#now()
    const bucket = this.#buckets.get(key)
    if (!bucket || bucket.resetAt <= now) return { allowed: true, retryAfterSeconds: 0 }
    const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))
    return { allowed: bucket.count < rule.max, retryAfterSeconds }
  }

  reset(key: string) {
    this.#buckets.delete(key)
  }

  /** Évite que la mémoire grossisse : on purge les fenêtres expirées de temps en temps. */
  #sweep(now: number) {
    if (this.#buckets.size < 5000) return
    for (const [key, bucket] of this.#buckets) {
      if (bucket.resetAt <= now) this.#buckets.delete(key)
    }
  }
}

/** Instance partagée par toute l’application. */
export const rateLimiter = new RateLimiter()

export const RATE_RULES = {
  /** Mauvais mots de passe pour un même email depuis une même IP */
  login: { max: 10, windowMs: 15 * 60 * 1000 },
  /** Toutes tentatives de connexion confondues depuis une IP */
  loginIp: { max: 50, windowMs: 15 * 60 * 1000 },
  /** Demandes « mot de passe oublié » et liens de réinitialisation */
  passwordReset: { max: 10, windowMs: 60 * 60 * 1000 },
  /** Scans de pièce d’identité (service payant) par compte */
  identityScan: { max: 60, windowMs: 60 * 60 * 1000 },
  /** Recherche d’adresses (service OpenStreetMap public) par adresse IP */
  addressSearch: { max: 60, windowMs: 60 * 1000 },
  /** Saisie d’un code de parrainage : évite de deviner les codes */
  referralClaim: { max: 10, windowMs: 60 * 60 * 1000 },
} satisfies Record<string, RateRule>

/**
 * Adresses du proxy auquel on fait confiance pour X-Forwarded-For :
 * boucle locale et réseaux privés (Docker / Traefik de Dokploy).
 */
export function isTrustedProxy(address: string): boolean {
  const ip = address.startsWith('::ffff:') ? address.slice(7) : address
  if (ip === '::1' || ip.startsWith('127.')) return true
  if (ip.startsWith('10.') || ip.startsWith('192.168.')) return true
  const match = /^172\.(\d+)\./.exec(ip)
  if (match) {
    const second = Number(match[1])
    return second >= 16 && second <= 31
  }
  // IPv6 privées (fc00::/7)
  return /^f[cd][0-9a-f]{2}:/i.test(ip)
}
