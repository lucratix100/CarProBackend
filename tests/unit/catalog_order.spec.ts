import { test } from '@japa/runner'
import { catalogOrderClauses } from '#constants/marketplace_boost'

const base = { day: '2026-12-23', priceColumn: 'daily_price' as const, direction: 'asc' as const }

test.group('ordre du catalogue', () => {
  test('tri par défaut : boostés, agences alternées, prix, tirage du jour, id', ({ assert }) => {
    const clauses = catalogOrderClauses({ ...base, interleaveBoosts: true })
    assert.lengthOf(clauses, 6)
    assert.include(clauses[1].sql, 'ROW_NUMBER() OVER')
    assert.include(clauses[1].sql, 'PARTITION BY')
    assert.include(clauses[2].sql, 'md5(vehicles.agency_id::text')
    assert.equal(clauses[3].sql, 'vehicles.daily_price asc nulls last')
    assert.equal(clauses[5].sql, 'vehicles.id asc')
  })

  test('chaque « ? » a sa valeur, et c’est la date du jour', ({ assert }) => {
    for (const interleaveBoosts of [true, false]) {
      for (const clause of catalogOrderClauses({ ...base, interleaveBoosts })) {
        assert.equal(clause.sql.split('?').length - 1, clause.bindings.length)
        for (const value of clause.bindings) assert.equal(value, base.day)
      }
    }
  })

  test('tri choisi par le client : pas d’alternance, le prix décide', ({ assert }) => {
    const clauses = catalogOrderClauses({ ...base, direction: 'desc', interleaveBoosts: false })
    assert.lengthOf(clauses, 4)
    assert.equal(clauses[1].sql, 'vehicles.daily_price desc nulls last')
    assert.notInclude(clauses.map((c) => c.sql).join(' '), 'ROW_NUMBER')
  })

  test('catalogue « Tous » : les locations avant les ventes, après les boostés', ({ assert }) => {
    const clauses = catalogOrderClauses({ ...base, interleaveBoosts: true, rentFirst: true })
    assert.include(clauses[3].sql, "offer_type = 'sale'")
    assert.equal(clauses[4].sql, 'vehicles.daily_price asc nulls last')
  })
})
