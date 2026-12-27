import { test } from '@japa/runner'
import { depositFor, depositRule } from '#services/deposit_service'

const agency = (over: Record<string, unknown> = {}) =>
  ({
    depositMode: 'fixed',
    depositAmount: null,
    depositPercent: null,
    depositMinimum: null,
    ...over,
  }) as never

test.group('Caution', () => {
  test('montant fixe de l’agence', ({ assert }) => {
    const rule = depositRule({}, agency({ depositAmount: '100000.00' }))
    assert.deepEqual(rule, { mode: 'fixed', amount: 100000, source: 'agency' })
    assert.equal(depositFor(rule, 66000), 100000)
  })

  test('la caution du véhicule remplace celle de l’agence', ({ assert }) => {
    const rule = depositRule(
      { depositAmount: 250000 },
      agency({ depositMode: 'percent', depositPercent: '30' })
    )
    assert.deepEqual(rule, { mode: 'fixed', amount: 250000, source: 'vehicle' })
  })

  test('pourcentage du total avec minimum', ({ assert }) => {
    const rule = depositRule(
      { depositAmount: null },
      agency({ depositMode: 'percent', depositPercent: '30', depositMinimum: '50000' })
    )
    assert.equal(depositFor(rule, 66000), 50000) // 30 % = 19 800 < minimum
    assert.equal(depositFor(rule, 660000), 198000)
  })

  test('aucune caution renseignée', ({ assert }) => {
    assert.isNull(depositRule({}, agency()))
    assert.isNull(depositRule({}, agency({ depositMode: 'percent' })))
    assert.isNull(depositFor(null, 50000))
  })
})
