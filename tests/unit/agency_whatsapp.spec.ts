import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import Agency from '#models/agency'
import Setting from '#models/setting'
import {
  agencyContactPhone,
  buildWhatsappUrl,
  toWhatsappDigits,
} from '#services/agency_whatsapp_service'

test.group('agency whatsapp', () => {
  test('normalise les numéros sénégalais en 221XXXXXXXXX', ({ assert }) => {
    assert.equal(toWhatsappDigits('77 123 45 67'), '221771234567')
    assert.equal(toWhatsappDigits('+221 77 123 45 67'), '221771234567')
    assert.equal(toWhatsappDigits('00221771234567'), '221771234567')
    assert.equal(toWhatsappDigits('0771234567'), '221771234567')
  })

  test('garde les numéros internationaux et rejette les numéros trop courts', ({ assert }) => {
    assert.equal(toWhatsappDigits('0033612345678'), '33612345678')
    assert.isNull(toWhatsappDigits('1234'))
    assert.isNull(toWhatsappDigits('À COMPLÉTER'))
  })

  test('construit un lien wa.me avec le message encodé', ({ assert }) => {
    const url = buildWhatsappUrl('77 123 45 67', 'Bonjour,\nréservation n° 12')
    assert.equal(
      url,
      'https://wa.me/221771234567?text=Bonjour%2C%0Ar%C3%A9servation%20n%C2%B0%2012'
    )
    assert.isNull(buildWhatsappUrl(null, 'x'))
  })
})

test.group('agency whatsapp · numéro de contact', (group) => {
  // Tout est annulé après chaque test : la base n'est pas modifiée.
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('utilise en priorité le numéro WhatsApp des paramètres', async ({ assert }) => {
    const agency = await Agency.query().orderBy('id', 'asc').firstOrFail()
    const settings = await Setting.current(agency.id)

    settings.whatsappPhone = '+221 70 000 00 01'
    await settings.save()
    assert.equal(await agencyContactPhone(agency.id), '+221 70 000 00 01')

    settings.whatsappPhone = null
    await settings.save()
    assert.notEqual(await agencyContactPhone(agency.id), '+221 70 000 00 01')
  })
})
