import type { HttpContext } from '@adonisjs/core/http'
import { Exception } from '@adonisjs/core/exceptions'
import Agency from '#models/agency'
import Setting from '#models/setting'
import SettingTransformer from '#transformers/setting_transformer'
import AgencyLogoUploadService from '#services/agency_logo_upload_service'
import AgencySignatureUploadService from '#services/agency_signature_upload_service'
import { updateSettingsValidator } from '#validators/setting'
import { toWhatsappDigits } from '#services/agency_whatsapp_service'
import AuditService from '#services/audit_service'
import OwnerMonthlyStatementService from '#services/owner_monthly_statement_service'
import { hasPricingRules, normalizePricingRules } from '#services/pricing_service'
import { hasDeliveryOptions, normalizeDeliveryOptions } from '#services/delivery_service'
import { hasLoyaltyOptions, normalizeLoyaltyOptions } from '#services/loyalty_service'

export default class SettingsController {
  #logos = new AgencyLogoUploadService()
  #signatures = new AgencySignatureUploadService()

  async #loadSettings(agencyId: number) {
    const settings = await Setting.current(agencyId)
    await settings.load('agency')
    return settings
  }

  async show({ serialize, agencyId }: HttpContext) {
    const settings = await this.#loadSettings(agencyId!)
    return serialize(SettingTransformer.transform(settings))
  }

  async update({ auth, request, serialize, agencyId }: HttpContext) {
    const settings = await this.#loadSettings(agencyId!)
    const payload = await request.validateUsing(updateSettingsValidator)

    // Champ vidé → null ; sinon le numéro doit pouvoir donner un lien wa.me valide.
    const whatsappPhone =
      payload.whatsappPhone === undefined ? undefined : payload.whatsappPhone?.trim() || null
    if (whatsappPhone && !toWhatsappDigits(whatsappPhone)) {
      throw new Exception(
        'Numéro WhatsApp invalide. Exemple : 77 123 45 67 ou +221 77 123 45 67.',
        { status: 422, code: 'E_INVALID_WHATSAPP_PHONE' }
      )
    }

    // Règles de prix : relues et nettoyées ; une règle vide revient au prix fixe.
    const previousRules = normalizePricingRules(settings.pricingRules)
    let nextRules = previousRules
    if (payload.pricingRules !== undefined) {
      nextRules = normalizePricingRules(payload.pricingRules)
      const invalid = (payload.pricingRules?.seasons ?? []).find(
        (season) => season.endDate < season.startDate
      )
      if (invalid) {
        throw new Exception(`Saison « ${invalid.name} » : la fin est avant le début.`, {
          status: 422,
          code: 'E_PRICING_SEASON_DATES',
        })
      }
      settings.pricingRules = hasPricingRules(nextRules) ? nextRules : null
    }
    const pricingChanged = JSON.stringify(previousRules) !== JSON.stringify(nextRules)

    // Livraison : lieux (aéroport, hôtel, zone) et adresse libre, avec un prix par trajet.
    const previousDelivery = normalizeDeliveryOptions(settings.deliveryOptions)
    let nextDelivery = previousDelivery
    if (payload.deliveryOptions !== undefined) {
      nextDelivery = normalizeDeliveryOptions(payload.deliveryOptions)
      settings.deliveryOptions = hasDeliveryOptions(nextDelivery) ? nextDelivery : null
    }
    const deliveryChanged = JSON.stringify(previousDelivery) !== JSON.stringify(nextDelivery)

    // Fidélité et parrainage : remises prises sur la commission de l’agence.
    const previousLoyalty = normalizeLoyaltyOptions(settings.loyaltyOptions)
    let nextLoyalty = previousLoyalty
    if (payload.loyaltyOptions !== undefined) {
      nextLoyalty = normalizeLoyaltyOptions(payload.loyaltyOptions)
      settings.loyaltyOptions = hasLoyaltyOptions(nextLoyalty) ? nextLoyalty : null
    }
    const loyaltyChanged = JSON.stringify(previousLoyalty) !== JSON.stringify(nextLoyalty)

    const previousMonthly = settings.monthlyOwnerStatements
    const monthlyChanged =
      payload.monthlyOwnerStatements !== undefined &&
      payload.monthlyOwnerStatements !== previousMonthly

    settings.merge({
      monthlyOwnerStatements: payload.monthlyOwnerStatements ?? settings.monthlyOwnerStatements,
      companyName: payload.companyName ?? settings.companyName,
      commissionPerDay: payload.commissionPerDay ?? settings.commissionPerDay,
      tvaRate: payload.tvaRate === undefined ? settings.tvaRate : String(payload.tvaRate),
      rentalConditions:
        payload.rentalConditions === undefined
          ? settings.rentalConditions
          : payload.rentalConditions,
      depositAmount:
        payload.depositAmount === undefined
          ? settings.depositAmount
          : payload.depositAmount === null
            ? null
            : String(payload.depositAmount),
      depositMode: payload.depositMode ?? settings.depositMode,
      depositPercent:
        payload.depositPercent === undefined
          ? settings.depositPercent
          : payload.depositPercent === null
            ? null
            : String(payload.depositPercent),
      depositMinimum:
        payload.depositMinimum === undefined
          ? settings.depositMinimum
          : payload.depositMinimum === null
            ? null
            : String(payload.depositMinimum),
      whatsappPhone: whatsappPhone === undefined ? settings.whatsappPhone : whatsappPhone,
      documentHeaderColor: payload.documentHeaderColor
        ? payload.documentHeaderColor.toLowerCase()
        : settings.documentHeaderColor,
    })
    await settings.save()
    if (pricingChanged) {
      await new AuditService().log({
        actor: auth.use('api').getUserOrFail(),
        agencyId: agencyId!,
        action: 'settings.pricing_rules.update',
        module: 'settings',
        entityType: 'setting',
        entityId: settings.id,
        oldValues: { pricingRules: previousRules },
        newValues: { pricingRules: nextRules },
        summary: 'Règles de prix modifiées (week-end, saisons, longue durée)',
        ip: request.ip(),
      })
    }
    if (deliveryChanged) {
      await new AuditService().log({
        actor: auth.use('api').getUserOrFail(),
        agencyId: agencyId!,
        action: 'settings.delivery.update',
        module: 'settings',
        entityType: 'setting',
        entityId: settings.id,
        oldValues: { deliveryOptions: previousDelivery },
        newValues: { deliveryOptions: nextDelivery },
        summary: 'Lieux et tarifs de livraison modifiés',
        ip: request.ip(),
      })
    }
    if (loyaltyChanged) {
      await new AuditService().log({
        actor: auth.use('api').getUserOrFail(),
        agencyId: agencyId!,
        action: 'settings.loyalty.update',
        module: 'settings',
        entityType: 'setting',
        entityId: settings.id,
        oldValues: { loyaltyOptions: previousLoyalty },
        newValues: { loyaltyOptions: nextLoyalty },
        summary: 'Remises fidélité et parrainage modifiées',
        ip: request.ip(),
      })
    }
    if (monthlyChanged) {
      await new AuditService().log({
        actor: auth.use('api').getUserOrFail(),
        agencyId: agencyId!,
        action: 'settings.monthly_statements.update',
        module: 'settings',
        entityType: 'setting',
        entityId: settings.id,
        oldValues: { monthlyOwnerStatements: previousMonthly },
        newValues: { monthlyOwnerStatements: settings.monthlyOwnerStatements },
        summary: settings.monthlyOwnerStatements
          ? 'Relevé mensuel automatique aux propriétaires activé'
          : 'Relevé mensuel automatique aux propriétaires désactivé',
        ip: request.ip(),
      })
    }
    await settings.load('agency')
    return serialize(SettingTransformer.transform(settings))
  }

  /** Dernier relevé mensuel envoyé automatiquement par l’agence. */
  async monthlyStatements({ agencyId }: HttpContext) {
    return { lastSend: await new OwnerMonthlyStatementService().lastSend(agencyId!) }
  }

  async uploadLogo({ request, response, serialize, agencyId }: HttpContext) {
    const agency = await Agency.findOrFail(agencyId!)
    if (!agency.canUseCustomLogo) {
      throw new Exception(
        'Le logo personnalisé n’est pas activé pour cette agence. Contactez mobiprofil.',
        { status: 403, code: 'E_AGENCY_LOGO_DISABLED' }
      )
    }

    const file = this.#logos.validateFile(request.file('logo'))
    if (!file) {
      throw new Exception('Ajoutez un logo (JPG, PNG ou WEBP, max 500 Ko).', {
        status: 422,
        code: 'E_AGENCY_LOGO_REQUIRED',
      })
    }

    const settings = await this.#loadSettings(agencyId!)
    const previousPending = settings.logoPendingPath
    const path = await this.#logos.store(file, agencyId!)

    settings.logoPendingPath = path
    settings.logoRejectionReason = null
    await settings.save()

    if (previousPending && previousPending !== path) {
      await this.#logos.removeIfExists(previousPending)
    }

    await settings.load('agency')
    return response.ok(await serialize(SettingTransformer.transform(settings)))
  }

  async destroyLogo({ response, serialize, agencyId }: HttpContext) {
    const agency = await Agency.findOrFail(agencyId!)
    if (!agency.canUseCustomLogo) {
      throw new Exception('Le logo personnalisé n’est pas activé pour cette agence.', {
        status: 403,
        code: 'E_AGENCY_LOGO_DISABLED',
      })
    }

    const settings = await this.#loadSettings(agencyId!)

    if (settings.logoPendingPath) {
      await this.#logos.removeIfExists(settings.logoPendingPath)
      settings.logoPendingPath = null
    } else if (settings.logoPath) {
      await this.#logos.removeIfExists(settings.logoPath)
      settings.logoPath = null
      settings.logoRejectionReason = null
    }

    await settings.save()
    await settings.load('agency')
    return response.ok(await serialize(SettingTransformer.transform(settings)))
  }

  async logoFile({ response, agencyId }: HttpContext) {
    const settings = await Setting.current(agencyId!)
    if (!settings.logoPath) {
      throw new Exception('Aucun logo approuvé.', { status: 404, code: 'E_AGENCY_LOGO' })
    }
    return this.#logos.streamFile(response, settings.logoPath)
  }

  async pendingLogoFile({ response, agencyId }: HttpContext) {
    const settings = await Setting.current(agencyId!)
    if (!settings.logoPendingPath) {
      throw new Exception('Aucun logo en attente.', { status: 404, code: 'E_AGENCY_LOGO_PENDING' })
    }
    return this.#logos.streamFile(response, settings.logoPendingPath)
  }

  async uploadSignature({ request, response, serialize, agencyId }: HttpContext) {
    const agency = await Agency.findOrFail(agencyId!)
    if (!agency.canUseCustomSignature) {
      throw new Exception(
        'La signature personnalisée n’est pas activée pour cette agence. Contactez mobiprofil.',
        { status: 403, code: 'E_AGENCY_SIGNATURE_DISABLED' }
      )
    }

    const file = this.#signatures.validateFile(request.file('signature'))
    if (!file) {
      throw new Exception('Ajoutez une signature (PNG transparent recommandé, max 400 Ko).', {
        status: 422,
        code: 'E_AGENCY_SIGNATURE_REQUIRED',
      })
    }

    const settings = await this.#loadSettings(agencyId!)
    const previousPending = settings.signaturePendingPath
    const path = await this.#signatures.store(file, agencyId!)

    settings.signaturePendingPath = path
    settings.signatureRejectionReason = null
    await settings.save()

    if (previousPending && previousPending !== path) {
      await this.#signatures.removeIfExists(previousPending)
    }

    await settings.load('agency')
    return response.ok(await serialize(SettingTransformer.transform(settings)))
  }

  async destroySignature({ response, serialize, agencyId }: HttpContext) {
    const agency = await Agency.findOrFail(agencyId!)
    if (!agency.canUseCustomSignature) {
      throw new Exception('La signature personnalisée n’est pas activée pour cette agence.', {
        status: 403,
        code: 'E_AGENCY_SIGNATURE_DISABLED',
      })
    }

    const settings = await this.#loadSettings(agencyId!)

    if (settings.signaturePendingPath) {
      await this.#signatures.removeIfExists(settings.signaturePendingPath)
      settings.signaturePendingPath = null
    } else if (settings.signaturePath) {
      await this.#signatures.removeIfExists(settings.signaturePath)
      settings.signaturePath = null
      settings.signatureRejectionReason = null
    }

    await settings.save()
    await settings.load('agency')
    return response.ok(await serialize(SettingTransformer.transform(settings)))
  }

  async signatureFile({ response, agencyId }: HttpContext) {
    const settings = await Setting.current(agencyId!)
    if (!settings.signaturePath) {
      throw new Exception('Aucune signature approuvée.', {
        status: 404,
        code: 'E_AGENCY_SIGNATURE',
      })
    }
    return this.#signatures.streamFile(response, settings.signaturePath)
  }

  async pendingSignatureFile({ response, agencyId }: HttpContext) {
    const settings = await Setting.current(agencyId!)
    if (!settings.signaturePendingPath) {
      throw new Exception('Aucune signature en attente.', {
        status: 404,
        code: 'E_AGENCY_SIGNATURE_PENDING',
      })
    }
    return this.#signatures.streamFile(response, settings.signaturePendingPath)
  }
}
