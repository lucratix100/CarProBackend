import { test } from '@japa/runner'
import {
  isPeriod,
  isSendWindow,
  periodLabel,
  periodRange,
  portalPeriods,
  previousPeriod,
  statementFilename,
  statementHasActivity,
} from '#services/owner_monthly_statement_service'
import OwnerStatementNotification from '#mails/owner_statement_notification'

test.group('Relevé mensuel propriétaire', () => {
  test('le 1er janvier, on envoie décembre de l’année précédente', ({ assert }) => {
    assert.equal(previousPeriod('2027-01-01'), '2026-12')
    assert.equal(previousPeriod('2026-03-31'), '2026-02')
  })

  test('bornes et libellé du mois, février bissextile compris', ({ assert }) => {
    assert.deepEqual(periodRange('2026-12'), { from: '2026-12-01', to: '2026-12-31' })
    assert.deepEqual(periodRange('2028-02'), { from: '2028-02-01', to: '2028-02-29' })
    assert.equal(periodLabel('2026-12'), 'décembre 2026')
    assert.equal(periodLabel('2027-08'), 'août 2027')
  })

  test('envoi seulement du 1er au 7 du mois (rattrape une tâche manquée)', ({ assert }) => {
    assert.isTrue(isSendWindow('2027-01-01'))
    assert.isTrue(isSendWindow('2027-01-07'))
    assert.isFalse(isSendWindow('2027-01-08'))
    assert.isFalse(isSendWindow('2026-12-29'))
  })

  test('espace propriétaire : mois en cours puis 12 mois complets', ({ assert }) => {
    const periods = portalPeriods('2027-01-15')
    assert.lengthOf(periods, 13)
    assert.equal(periods[0], '2027-01')
    assert.equal(periods[1], '2026-12')
    assert.equal(periods[12], '2026-01')
  })

  test('format de mois accepté', ({ assert }) => {
    assert.isTrue(isPeriod('2026-12'))
    assert.isFalse(isPeriod('2026-13'))
    assert.isFalse(isPeriod('2026-1'))
    assert.isFalse(isPeriod('../etc'))
  })

  test('pas de relevé sans location ni dépense', ({ assert }) => {
    assert.isFalse(statementHasActivity({ lines: [], expenses: [] }))
    assert.isTrue(statementHasActivity({ lines: [{} as never], expenses: [] }))
    assert.isTrue(statementHasActivity({ lines: [], expenses: [{} as never] }))
    assert.equal(statementFilename(7, '2026-12'), 'releve-2026-12-proprietaire-7.pdf')
  })

  test('objet de l’e-mail personnalisé pour le relevé mensuel', ({ assert }) => {
    const base = {
      email: 'proprio@example.com',
      fullName: 'Moussa Ndiaye',
      companyName: 'Dakar Auto',
      from: '2026-12-01',
      to: '2026-12-31',
      totalNet: 100000,
      totalExpenses: 20000,
      balance: 80000,
      filename: 'releve.pdf',
      pdf: Buffer.from('%PDF'),
    }
    assert.equal(
      new OwnerStatementNotification({ ...base, subject: 'Votre relevé de décembre 2026' }).subject,
      'Votre relevé de décembre 2026'
    )
    assert.equal(
      new OwnerStatementNotification(base).subject,
      'Votre relevé de compte — mobiprofil'
    )
  })
})

test.group('Relevé mensuel : rattachement des locations', () => {
  test('une location à cheval sur deux mois compte dans le mois où elle commence', async ({
    assert,
  }) => {
    const { rentalInStatement } = await import('#services/owner_statement_service')
    // 18 sept → 5 oct : septembre oui, octobre non.
    assert.isTrue(rentalInStatement('2026-09-18', '2026-10-05', '2026-09-01', '2026-09-30', true))
    assert.isFalse(rentalInStatement('2026-09-18', '2026-10-05', '2026-10-01', '2026-10-31', true))
    // 31 août → 5 sept : août seulement.
    assert.isFalse(rentalInStatement('2026-08-31', '2026-09-05', '2026-09-01', '2026-09-30', true))
    // Relevé manuel sur une période libre : comportement inchangé (chevauchement).
    assert.isTrue(rentalInStatement('2026-09-18', '2026-10-05', '2026-10-01', '2026-10-31'))
  })
})
