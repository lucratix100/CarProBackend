import { test } from '@japa/runner'
import { anonymizedAccountValues, detachedClientValues } from '#services/marketplace_account_deletion'

test.group('suppression du compte marketplace', () => {
  test('efface les données personnelles du compte', ({ assert }) => {
    assert.deepEqual(anonymizedAccountValues(42), {
      email: 'supprime-42@deleted.invalid',
      phone: null,
      fullName: null,
      betterAuthUserId: null,
      googleId: null,
      password: null,
      status: 'deleted',
    })
  })

  test('deux comptes supprimés ont des e-mails différents', ({ assert }) => {
    assert.notEqual(anonymizedAccountValues(1).email, anonymizedAccountValues(2).email)
  })

  test("retire l'e-mail de la fiche client pour qu'une reconnexion crée une fiche neuve", ({ assert }) => {
    assert.deepEqual(detachedClientValues(), { email: null })
  })
})
