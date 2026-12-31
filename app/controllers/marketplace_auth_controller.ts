import type { HttpContext } from '@adonisjs/core/http'
import { Exception } from '@adonisjs/core/exceptions'
import env from '#start/env'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import MarketplaceClientService from '#services/marketplace_client_service'
import { anonymizedAccountValues, detachedClientValues } from '#services/marketplace_account_deletion'
import Client from '#models/client'
import ClientAccount from '#models/client_account'
import { marketplaceProfileValidator, marketplaceSmsCodeValidator, marketplaceSyncValidator } from '#validators/marketplace'
import { loginCodeMessage, orangeSms } from '#services/orange_sms'
import { normalizeSenegalPhone } from '#services/phone_identity'

export default class MarketplaceAuthController {
  #clients = new MarketplaceClientService()

  #assertInternalKey(request: HttpContext['request']) {
    const expected = env.get('MARKETPLACE_SYNC_SECRET', '')
    const provided = request.header('x-marketplace-secret') || ''
    if (!expected || provided !== expected) {
      throw new Exception('Clé marketplace invalide.', {
        status: 401,
        code: 'E_MARKETPLACE_SECRET',
      })
    }
  }

  #sessionPayload(account: ClientAccount, client: Client | null, token?: string) {
    return {
      ...(token ? { token } : {}),
      account: {
        id: account.id,
        email: account.email,
        fullName: account.fullName,
        phone: account.phone,
      },
      client: client
        ? {
            id: client.id,
            fullName: client.fullName,
            phone: client.phone,
            email: client.email,
            licenseNumber: client.licenseNumber,
            idCardNumber: client.idCardNumber,
            licenseExpiresAt: client.licenseExpiresAt?.toISODate?.() ?? null,
          }
        : null,
    }
  }

  /**
   * Sync Better Auth session → ClientAccount + token API.
   * Appelé uniquement depuis le BFF Next.js (secret partagé).
   */
  /**
   * Envoie par SMS le code de connexion créé par le site (Better Auth).
   * Appel interne seulement : le texte est fixé ici, l'API ne relaie pas de message libre.
   */
  async smsCode({ request, response }: HttpContext) {
    this.#assertInternalKey(request)
    const { phone, code } = await request.validateUsing(marketplaceSmsCodeValidator)
    const to = normalizeSenegalPhone(phone)
    if (!to) {
      throw new Exception('Numéro sénégalais invalide.', { status: 422, code: 'E_INVALID_PHONE' })
    }
    try {
      const { sent } = await orangeSms().send(to, loginCodeMessage(code))
      return response.ok({ sent })
    } catch (error) {
      console.error('[sms] échec de l’envoi du code', error)
      throw new Exception("L'envoi du SMS a échoué.", { status: 502, code: 'E_SMS_FAILED' })
    }
  }

  async sync({ request, response }: HttpContext) {
    this.#assertInternalKey(request)
    const payload = await request.validateUsing(marketplaceSyncValidator)
    const { account, client } = await this.#clients.upsertFromAuth(payload)

    if (!account.canLogin) {
      throw new Exception('Compte client désactivé.', {
        status: 403,
        code: 'E_ACCOUNT_INACTIVE',
      })
    }

    const token = await ClientAccount.accessTokens.create(account)
    await this.#purgeStaleTokens(account.id)

    return response.ok(this.#sessionPayload(account, client, token.value!.release()))
  }

  /**
   * Un jeton est créé à chaque visite du site : on retire ceux de ce compte
   * qui ont expiré, et les anciens jetons sans date d’expiration de plus de 30 jours.
   */
  async #purgeStaleTokens(accountId: number) {
    const now = DateTime.now()
    await db
      .from('client_auth_access_tokens')
      .where('tokenable_id', accountId)
      .where((query) => {
        query
          .where('expires_at', '<', now.toSQL()!)
          .orWhere((legacy) =>
            legacy.whereNull('expires_at').where('created_at', '<', now.minus({ days: 30 }).toSQL()!)
          )
      })
      .delete()
  }

  async me({ auth, response }: HttpContext) {
    const account = auth.use('marketplace').getUserOrFail() as ClientAccount
    await account.load('client')
    return response.ok(this.#sessionPayload(account, account.client))
  }

  async updateProfile({ auth, request, response }: HttpContext) {
    const account = auth.use('marketplace').getUserOrFail() as ClientAccount
    const payload = await request.validateUsing(marketplaceProfileValidator)
    const { account: updatedAccount, client } = await this.#clients.updateProfile(account, payload)
    return response.ok(this.#sessionPayload(updatedAccount, client))
  }

  async logout({ auth }: HttpContext) {
    const account = auth.use('marketplace').getUserOrFail() as ClientAccount
    if (account.currentAccessToken) {
      await ClientAccount.accessTokens.delete(account, account.currentAccessToken.identifier)
    }
    return { message: 'Déconnecté' }
  }

  /**
   * Suppression du compte par le client lui-même (exigée par Apple).
   * Le compte est désactivé et anonymisé ; ses jetons sont supprimés.
   */
  async destroy({ auth, response }: HttpContext) {
    const account = auth.use('marketplace').getUserOrFail() as ClientAccount
    await db.transaction(async (trx) => {
      account.useTransaction(trx)
      account.merge(anonymizedAccountValues(account.id))
      await account.save()
      await trx.from('clients').where('id', account.clientId).update(detachedClientValues())
      await trx.from('marketplace_favorites').where('client_account_id', account.id).delete()
      await trx.from('client_auth_access_tokens').where('tokenable_id', account.id).delete()
    })
    return response.ok({ message: 'Compte supprimé' })
  }
}
