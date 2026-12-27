import { test } from '@japa/runner'
import { formatDay, formatPeriod } from '#services/notification_text'

test.group('Textes des notifications', () => {
  test('une date ISO devient lisible', ({ assert }) => {
    assert.equal(formatDay('2026-09-09'), '9 sept. 2026')
  })

  test('période dans le même mois', ({ assert }) => {
    assert.equal(formatPeriod('2026-09-09', '2026-09-12'), 'du 9 au 12 sept. 2026')
  })

  test('période sur deux mois de la même année', ({ assert }) => {
    assert.equal(formatPeriod('2026-09-28', '2026-10-03'), 'du 28 sept. au 3 oct. 2026')
  })

  test('période sur deux années', ({ assert }) => {
    assert.equal(formatPeriod('2026-12-30', '2027-01-02'), 'du 30 déc. 2026 au 2 janv. 2027')
  })
})
