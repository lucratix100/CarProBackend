import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import { Exception } from '@adonisjs/core/exceptions'
import { RATE_RULES, rateLimiter } from '#services/rate_limiter'

type ThrottleOptions = {
  rule: keyof typeof RATE_RULES
  /** ip : par adresse ; user : par compte connecté (sinon par adresse) */
  by?: 'ip' | 'user'
}

/**
 * Refuse avec 429 au-delà du nombre de tentatives autorisé.
 */
export default class ThrottleMiddleware {
  async handle(ctx: HttpContext, next: NextFn, options: ThrottleOptions) {
    const userId = options.by === 'user' ? ctx.auth.use('api').user?.id : undefined
    const who = userId ? `u:${userId}` : `ip:${ctx.request.ip()}`
    const result = rateLimiter.hit(`${options.rule}:${who}`, RATE_RULES[options.rule])

    if (!result.allowed) {
      ctx.response.header('Retry-After', String(result.retryAfterSeconds))
      throw new Exception(tooManyMessage(result.retryAfterSeconds), {
        status: 429,
        code: 'E_TOO_MANY_REQUESTS',
      })
    }
    return next()
  }
}

export function tooManyMessage(retryAfterSeconds: number) {
  const minutes = Math.ceil(retryAfterSeconds / 60)
  return `Trop de tentatives. Réessayez dans ${minutes} minute${minutes > 1 ? 's' : ''}.`
}
