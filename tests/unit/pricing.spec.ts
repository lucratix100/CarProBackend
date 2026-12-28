import { test } from '@japa/runner'
import { normalizePricingRules, quoteRental } from '#services/pricing_service'

const rules = normalizePricingRules({
  weekendPercent: 20,
  seasons: [
    { name: 'Fêtes', startDate: '2027-12-20', endDate: '2028-01-03', percent: 30 },
    { name: 'Noël', startDate: '2027-12-24', endDate: '2027-12-25', percent: 50 },
  ],
  longStay: [
    { minDays: 30, percent: 20 },
    { minDays: 7, percent: 10 },
  ],
})

test.group('Règles de prix', () => {
  test('sans règle, le prix reste fixe', ({ assert }) => {
    const q = quoteRental({ baseDailyPrice: 25000, startDate: '2027-01-11', endDate: '2027-01-14' })
    assert.equal(q.days, 3)
    assert.equal(q.dailyPrice, 25000)
    assert.equal(q.total, 75000)
    assert.isFalse(q.hasRules)
  })

  test('majore le samedi et le dimanche, pas le jour de retour', ({ assert }) => {
    // Vendredi 8 → mardi 12 janvier 2027 : ven, sam, dim, lun facturés.
    const q = quoteRental({
      baseDailyPrice: 25000,
      startDate: '2027-01-08',
      endDate: '2027-01-12',
      rules,
    })
    assert.equal(q.days, 4)
    assert.equal(q.weekendExtra, 10000)
    assert.equal(q.seasonExtra, 0)
    assert.equal(q.total, 110000)
    assert.equal(q.dailyPrice, 27500)
  })

  test('une location le même jour compte un jour', ({ assert }) => {
    const q = quoteRental({
      baseDailyPrice: 25000,
      startDate: '2027-01-09',
      endDate: '2027-01-09',
      rules,
    })
    assert.equal(q.days, 1)
    assert.equal(q.total, 30000)
  })

  test('saison et week-end s’additionnent ; la saison la plus forte gagne', ({ assert }) => {
    // Vendredi 24 → dimanche 26 décembre 2027 : ven 24 (Noël 50 %), sam 25 (Noël 50 % + WE 20 %).
    const q = quoteRental({
      baseDailyPrice: 20000,
      startDate: '2027-12-24',
      endDate: '2027-12-26',
      rules,
    })
    assert.equal(q.days, 2)
    assert.equal(q.seasonExtra, 20000)
    assert.equal(q.weekendExtra, 4000)
    assert.deepEqual(q.seasons, ['Noël'])
    assert.equal(q.total, 64000)
  })

  test('réduction longue durée du plus haut palier atteint, sur le total', ({ assert }) => {
    // Lundi 11 → lundi 18 janvier 2027 : 7 jours dont 1 week-end.
    const week = quoteRental({
      baseDailyPrice: 20000,
      startDate: '2027-01-11',
      endDate: '2027-01-18',
      rules,
    })
    assert.equal(week.days, 7)
    assert.equal(week.weekendExtra, 8000)
    assert.equal(week.longStayPercent, 10)
    // 133 200 exact, arrondi au franc par jour : 19 029 × 7 ; l’écart passe sur la réduction.
    assert.equal(week.longStayDiscount, 14797)
    assert.equal(week.dailyPrice, 19029)
    assert.equal(week.total, 133203)
    const month = quoteRental({
      baseDailyPrice: 20000,
      startDate: '2027-02-01',
      endDate: '2027-03-03',
      rules,
    })
    assert.equal(month.days, 30)
    assert.equal(month.longStayPercent, 20)
  })

  test('le chauffeur s’ajoute sans majoration ni réduction', ({ assert }) => {
    const q = quoteRental({
      baseDailyPrice: 25000,
      chauffeurDailyPrice: 15000,
      startDate: '2027-01-08',
      endDate: '2027-01-12',
      rules,
    })
    assert.equal(q.total, 110000 + 60000)
    assert.equal(q.dailyPrice, 42500)
  })

  test('le total vaut toujours prix par jour × jours (arrondi au franc)', ({ assert }) => {
    const q = quoteRental({
      baseDailyPrice: 23333,
      startDate: '2027-01-08',
      endDate: '2027-01-11',
      rules,
    })
    assert.equal(q.total, q.dailyPrice * q.days)
  })

  test('ignore les règles mal formées sans planter', ({ assert }) => {
    const r = normalizePricingRules({
      weekendPercent: 'abc',
      seasons: [
        { name: 'x', startDate: '2027-13-40', endDate: '2027-14-01', percent: 10 },
        { startDate: '2027-05-10', endDate: '2027-05-01', percent: 10 },
        { startDate: '2027-06-01', endDate: '2027-06-30', percent: 15 },
      ],
      longStay: [{ minDays: 7, percent: 500 }],
    })
    assert.equal(r.weekendPercent, 0)
    // Date impossible et dates inversées écartées ; nom par défaut.
    assert.deepEqual(r.seasons, [
      { name: 'Haute saison', startDate: '2027-06-01', endDate: '2027-06-30', percent: 15 },
    ])
    assert.equal(r.longStay[0].percent, 90)
    assert.deepEqual(normalizePricingRules(null), { weekendPercent: 0, seasons: [], longStay: [] })
  })
})
