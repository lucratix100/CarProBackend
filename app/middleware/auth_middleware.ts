import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import type { Authenticators } from '@adonisjs/auth/types'
import { Exception } from '@adonisjs/core/exceptions'
import Agency from '#models/agency'
import { agencyAccessDenial } from '#services/agency_context'

/**
 * Auth middleware is used authenticate HTTP requests and deny
 * access to unauthenticated users.
 *
 * Revérifie à chaque requête que le compte est actif et que son agence
 * n’a pas été désactivée : une session ouverte avant le blocage ne sert plus.
 */
export default class AuthMiddleware {
  async handle(
    ctx: HttpContext,
    next: NextFn,
    options: {
      guards?: (keyof Authenticators)[]
    } = {}
  ) {
    await ctx.auth.authenticateUsing(options.guards ?? ['api'])
    const user = ctx.auth.use('api').user
    if (user) {
      const agency =
        user.role !== 'super_admin' && user.agencyId ? await Agency.find(user.agencyId) : null
      const denial = agencyAccessDenial(user, agency)
      if (denial) {
        throw new Exception(denial.message, { status: 403, code: denial.code })
      }
    }
    return next()
  }
}
