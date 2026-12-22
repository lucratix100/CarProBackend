import { test } from '@japa/runner'

const activeAgency = { isActive: true, staffModuleEnabled: true, staffPaused: false }

test.group('accès au back-office', () => {
  test('un gérant d’une agence active passe', async ({ assert }) => {
    const { agencyAccessDenial } = await import('#services/agency_context')
    assert.isNull(agencyAccessDenial({ role: 'admin', canLogin: true }, activeAgency))
  })

  test('une agence désactivée bloque gérant, collaborateur et propriétaire', async ({ assert }) => {
    const { agencyAccessDenial } = await import('#services/agency_context')
    const inactive = { ...activeAgency, isActive: false }
    for (const role of ['admin', 'staff', 'owner']) {
      assert.equal(
        agencyAccessDenial({ role, canLogin: true }, inactive)?.code,
        'E_AGENCY_INACTIVE'
      )
    }
  })

  test('un compte bloqué ne peut plus rien faire, même avec une session ouverte', async ({
    assert,
  }) => {
    const { agencyAccessDenial } = await import('#services/agency_context')
    assert.equal(
      agencyAccessDenial({ role: 'admin', canLogin: false }, activeAgency)?.code,
      'E_ACCOUNT_INACTIVE'
    )
    assert.equal(
      agencyAccessDenial({ role: 'super_admin', canLogin: false }, null)?.code,
      'E_ACCOUNT_INACTIVE'
    )
  })

  test('le super admin n’a pas besoin d’agence', async ({ assert }) => {
    const { agencyAccessDenial } = await import('#services/agency_context')
    assert.isNull(agencyAccessDenial({ role: 'super_admin', canLogin: true }, null))
  })

  test('collaborateurs : module coupé ou en pause', async ({ assert }) => {
    const { agencyAccessDenial } = await import('#services/agency_context')
    assert.equal(
      agencyAccessDenial({ role: 'staff', canLogin: true }, { ...activeAgency, staffPaused: true })
        ?.code,
      'E_STAFF_PAUSED'
    )
    assert.equal(
      agencyAccessDenial(
        { role: 'staff', canLogin: true },
        { ...activeAgency, staffModuleEnabled: false }
      )?.code,
      'E_STAFF_MODULE_DISABLED'
    )
    // Le gérant n’est pas concerné par la pause des collaborateurs
    assert.isNull(
      agencyAccessDenial({ role: 'admin', canLogin: true }, { ...activeAgency, staffPaused: true })
    )
  })
})

test.group('candidatures propriétaires', () => {
  test('un gérant ne traite que les candidatures adressées à son agence', async ({ assert }) => {
    const { canReviewOwnerApplication } = await import('#services/partner_application_service')
    const application = { type: 'owner', requestedAgencyId: 2 }
    assert.isFalse(canReviewOwnerApplication({ role: 'admin', agencyId: 1 }, application))
    assert.isTrue(canReviewOwnerApplication({ role: 'admin', agencyId: 2 }, application))
    assert.isTrue(canReviewOwnerApplication({ role: 'super_admin', agencyId: null }, application))
  })
})

test.group('sessions back-office', () => {
  test('les jetons expirent après 30 jours', async ({ assert }) => {
    const { BACK_OFFICE_TOKEN_TTL } = await import('#models/user')
    assert.equal(BACK_OFFICE_TOKEN_TTL, '30 days')
  })
})

test.group('limite de tentatives', () => {
  test('bloque au-delà du maximum puis libère après la fenêtre', async ({ assert }) => {
    const { RateLimiter } = await import('#services/rate_limiter')
    let now = 0
    const limiter = new RateLimiter(() => now)
    const rule = { max: 3, windowMs: 1000 }

    assert.isTrue(limiter.hit('k', rule).allowed)
    assert.isTrue(limiter.hit('k', rule).allowed)
    assert.isTrue(limiter.hit('k', rule).allowed)
    const blocked = limiter.hit('k', rule)
    assert.isFalse(blocked.allowed)
    assert.equal(blocked.retryAfterSeconds, 1)

    // Une autre clé n’est pas touchée
    assert.isTrue(limiter.hit('autre', rule).allowed)

    now = 1001
    assert.isTrue(limiter.hit('k', rule).allowed)
  })

  test('reset efface le compteur (connexion réussie)', async ({ assert }) => {
    const { RateLimiter } = await import('#services/rate_limiter')
    const limiter = new RateLimiter(() => 0)
    const rule = { max: 1, windowMs: 1000 }
    limiter.hit('k', rule)
    assert.isFalse(limiter.hit('k', rule).allowed)
    limiter.reset('k')
    assert.isTrue(limiter.hit('k', rule).allowed)
  })

  test('peek ne compte pas d’essai et bloque une fois le maximum d’échecs atteint', async ({
    assert,
  }) => {
    const { RateLimiter } = await import('#services/rate_limiter')
    const limiter = new RateLimiter(() => 0)
    const rule = { max: 2, windowMs: 1000 }
    assert.isTrue(limiter.peek('k', rule).allowed)
    limiter.hit('k', rule)
    assert.isTrue(limiter.peek('k', rule).allowed)
    limiter.hit('k', rule)
    assert.isFalse(limiter.peek('k', rule).allowed)
  })
})

test.group('adresse IP réelle derrière le proxy', () => {
  test('seuls les proxys du réseau interne sont crus', async ({ assert }) => {
    const { isTrustedProxy } = await import('#services/rate_limiter')
    for (const ip of [
      '127.0.0.1',
      '::1',
      '10.0.1.5',
      '172.18.0.3',
      '192.168.1.10',
      '::ffff:172.20.0.2',
    ]) {
      assert.isTrue(isTrustedProxy(ip), ip)
    }
    for (const ip of ['41.82.10.4', '172.32.0.1', '8.8.8.8', '::ffff:41.82.10.4']) {
      assert.isFalse(isTrustedProxy(ip), ip)
    }
  })
})
