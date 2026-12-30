import { test } from '@japa/runner'
import { authIdentity, isPhoneAlias, normalizeSenegalPhone, PHONE_ALIAS_DOMAIN } from '#services/phone_identity'
import { loginCodeMessage, OrangeSms } from '#services/orange_sms'

test.group('numéro sénégalais', () => {
  test('accepte les écritures courantes et renvoie +2217XXXXXXXX', ({ assert }) => {
    for (const input of ['77 123 45 67', '771234567', '+221 77 123 45 67', '00221771234567', '221-77-123-45-67']) {
      assert.equal(normalizeSenegalPhone(input), '+221771234567', input)
    }
  })

  test('refuse les fixes, les numéros trop courts et les autres pays', ({ assert }) => {
    for (const input of ['33 823 45 67', '7712345', '+33612345678', '', 'abc']) {
      assert.isNull(normalizeSenegalPhone(input), input)
    }
  })
})

test.group('adresse technique des comptes téléphone', () => {
  test("se reconnaît, quelle que soit la casse", ({ assert }) => {
    assert.isTrue(isPhoneAlias(`221771234567@${PHONE_ALIAS_DOMAIN}`))
    assert.isTrue(isPhoneAlias(`221771234567@${PHONE_ALIAS_DOMAIN.toUpperCase()}`))
    assert.isFalse(isPhoneAlias('awa@gmail.com'))
  })

  test("n'est jamais recopiée dans la fiche client, et le numéro sert au rattachement", ({ assert }) => {
    assert.deepEqual(authIdentity({ email: `221771234567@${PHONE_ALIAS_DOMAIN}`, phone: '+221771234567' }), {
      accountEmail: `221771234567@${PHONE_ALIAS_DOMAIN}`,
      clientEmail: null,
      matchEmail: null,
      phone: '+221771234567',
      defaultName: '+221771234567',
    })
  })

  test('compte e-mail : rien ne change', ({ assert }) => {
    assert.deepEqual(authIdentity({ email: 'Awa@Gmail.com', phone: null }), {
      accountEmail: 'awa@gmail.com',
      clientEmail: 'awa@gmail.com',
      matchEmail: 'awa@gmail.com',
      phone: null,
      defaultName: 'awa',
    })
  })
})

function fakeFetch(responses: Array<{ status: number; body: unknown }>) {
  const calls: Array<{ url: string; init: RequestInit }> = []
  const fn = (async (url: string, init: RequestInit) => {
    calls.push({ url, init })
    const r = responses.shift()!
    return new Response(JSON.stringify(r.body), { status: r.status })
  }) as unknown as typeof fetch
  return { fn, calls }
}

test.group('envoi par Orange', () => {
  test('message du code de connexion', ({ assert }) => {
    assert.equal(loginCodeMessage('246810'), 'mobiprofil : votre code de connexion est 246810. Il expire dans 5 minutes.')
  })

  test('sans clés : le code est écrit dans les logs, aucun appel', async ({ assert }) => {
    const logged: string[] = []
    const { fn, calls } = fakeFetch([])
    const sms = new OrangeSms({ clientId: '', clientSecret: '', fetch: fn, log: (m) => logged.push(m) })
    assert.deepEqual(await sms.send('+221771234567', 'bonjour'), { sent: false })
    assert.lengthOf(calls, 0)
    assert.match(logged[0], /\+221771234567.*bonjour/)
  })

  test('demande un jeton, puis envoie ; le jeton est réutilisé', async ({ assert }) => {
    const { fn, calls } = fakeFetch([
      { status: 200, body: { access_token: 'tok', expires_in: 3600 } },
      { status: 201, body: {} },
      { status: 201, body: {} },
    ])
    const sms = new OrangeSms({ clientId: 'id', clientSecret: 'secret', fetch: fn, log: () => {} })
    assert.deepEqual(await sms.send('+221771234567', 'code 1'), { sent: true })
    assert.deepEqual(await sms.send('+221771234567', 'code 2'), { sent: true })

    assert.lengthOf(calls, 3)
    assert.equal(calls[0].url, 'https://api.orange.com/oauth/v3/token')
    assert.equal(new Headers(calls[0].init.headers).get('Authorization'), `Basic ${Buffer.from('id:secret').toString('base64')}`)
    assert.equal(calls[1].url, 'https://api.orange.com/smsmessaging/v1/outbound/tel%3A%2B2210000/requests')
    assert.equal(new Headers(calls[1].init.headers).get('Authorization'), 'Bearer tok')
    assert.deepEqual(JSON.parse(String(calls[1].init.body)), {
      outboundSMSMessageRequest: {
        address: 'tel:+221771234567',
        senderAddress: 'tel:+2210000',
        outboundSMSTextMessage: { message: 'code 1' },
      },
    })
  })

  test("refus d'Orange : erreur explicite", async ({ assert }) => {
    const { fn } = fakeFetch([
      { status: 200, body: { access_token: 'tok', expires_in: 3600 } },
      { status: 403, body: { requestError: { policyException: { text: 'No bundle' } } } },
    ])
    const sms = new OrangeSms({ clientId: 'id', clientSecret: 'secret', fetch: fn, log: () => {} })
    await assert.rejects(() => sms.send('+221771234567', 'x'), /Orange SMS 403/)
  })
})
