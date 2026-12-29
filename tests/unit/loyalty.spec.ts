import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import { bookingWhatsappText } from '#services/agency_whatsapp_service'
import {
  discountAmount,
  discountLabel,
  normalizeLoyaltyOptions,
  normalizeReferralCode,
  pickDiscount,
} from '#services/loyalty_service'
import { rentalFinancials } from '#services/finance_service'

const on = normalizeLoyaltyOptions({ enabled: true, loyaltyPercent: 10, referralPercent: 5 })
const none = { completedAtAgency: 0, welcomeAvailable: false, rewardsAvailable: 0 }

test.group('Fidélité et parrainage', () => {
  test('nettoie les réglages : pourcentages entiers entre 0 et 50', ({ assert }) => {
    assert.deepEqual(
      normalizeLoyaltyOptions({ enabled: true, loyaltyPercent: 80, referralPercent: -3 }),
      { enabled: true, loyaltyPercent: 50, referralPercent: 0 }
    )
    assert.deepEqual(normalizeLoyaltyOptions(null), {
      enabled: false,
      loyaltyPercent: 0,
      referralPercent: 0,
    })
  })

  test('aucune remise si l’agence n’a pas activé l’option', ({ assert }) => {
    const off = normalizeLoyaltyOptions({ enabled: false, loyaltyPercent: 10, referralPercent: 5 })
    assert.isNull(pickDiscount(off, { ...none, completedAtAgency: 5, welcomeAvailable: true }))
  })

  test('la fidélité commence à la 3e location (2 terminées avant)', ({ assert }) => {
    assert.isNull(pickDiscount(on, { ...none, completedAtAgency: 1 }))
    assert.deepEqual(pickDiscount(on, { ...none, completedAtAgency: 2 }), {
      kind: 'loyalty',
      percent: 10,
    })
  })

  test('le filleul a sa remise de bienvenue, le parrain son bon', ({ assert }) => {
    assert.deepEqual(pickDiscount(on, { ...none, welcomeAvailable: true }), {
      kind: 'referral_welcome',
      percent: 5,
    })
    assert.deepEqual(pickDiscount(on, { ...none, rewardsAvailable: 2 }), {
      kind: 'referral_reward',
      percent: 5,
    })
  })

  test('les remises ne s’ajoutent pas : la plus forte gagne', ({ assert }) => {
    const all = { completedAtAgency: 3, welcomeAvailable: true, rewardsAvailable: 1 }
    assert.equal(pickDiscount(on, all)?.kind, 'loyalty')
    const referralHigher = normalizeLoyaltyOptions({
      enabled: true,
      loyaltyPercent: 5,
      referralPercent: 15,
    })
    assert.equal(pickDiscount(referralHigher, all)?.kind, 'referral_welcome')
    // À égalité, on garde la fidélité : elle ne consomme pas de bon.
    const tie = normalizeLoyaltyOptions({ enabled: true, loyaltyPercent: 5, referralPercent: 5 })
    assert.equal(pickDiscount(tie, all)?.kind, 'loyalty')
  })

  test('la remise est plafonnée à la commission de l’agence', ({ assert }) => {
    // 3 j × 30 000 = 90 000 → 10 % = 9 000 ; commission 2 000 × 3 = 6 000
    assert.equal(discountAmount({ dailyPrice: 30000, days: 3, commissionPerDay: 2000, percent: 10 }), 6000)
    assert.equal(discountAmount({ dailyPrice: 30000, days: 3, commissionPerDay: 5000, percent: 10 }), 9000)
    assert.equal(discountAmount({ dailyPrice: 30000, days: 3, commissionPerDay: 0, percent: 10 }), 0)
  })

  test('la remise baisse le total et la commission, pas la part du propriétaire', async ({
    assert,
  }) => {
    const base = {
      startDate: DateTime.fromISO('2027-01-10'),
      endDate: DateTime.fromISO('2027-01-13'),
      dailyPrice: 30000,
      deliveryFee: 10000,
    }
    const without = await rentalFinancials(base, 5000, 0.18)
    const withDiscount = await rentalFinancials({ ...base, discountAmount: 9000 }, 5000, 0.18)
    assert.equal(withDiscount.discountTotal, 9000)
    assert.equal(withDiscount.grossTotal, without.grossTotal - 9000)
    assert.equal(withDiscount.commission, without.commission - 9000)
    assert.equal(withDiscount.netTotal, without.netTotal)
    assert.equal(withDiscount.ttc, withDiscount.grossTotal + Math.round(withDiscount.grossTotal * 0.18))
    // Une remise figée trop forte (prix modifié ensuite) reste plafonnée à la commission.
    const capped = await rentalFinancials({ ...base, discountAmount: 50000 }, 5000, 0)
    assert.equal(capped.discountTotal, 15000)
    assert.equal(capped.netTotal, without.netTotal)
  })

  test('le libellé ne promet pas un pourcentage plafonné', ({ assert }) => {
    const choice = { kind: 'loyalty' as const, percent: 50 }
    assert.equal(discountLabel(choice, { dailyPrice: 22000, days: 3 }, 33000), 'Remise fidélité −50 %')
    assert.equal(discountLabel(choice, { dailyPrice: 22000, days: 3 }, 30000), 'Remise fidélité')
  })

  test('le message WhatsApp à l’agence donne la remise et le total remisé', ({ assert }) => {
    const text = bookingWhatsappText({
      agencyName: 'Agence Test',
      rentalId: 1,
      vehicleLabel: 'Dacia Sandero',
      plate: null,
      startDate: '2027-05-03',
      endDate: '2027-05-06',
      days: 3,
      dailyPrice: 22000,
      chauffeurDailyPrice: null,
      discount: { label: 'Remise fidélité −10 %', amount: 6600 },
      clientName: 'Awa',
      phone: '770000000',
      link: 'https://example.test',
    })
    assert.include(text, 'Remise fidélité −10 % : −6')
    assert.match(text, /Total estimé : 59.?400/)
  })

  test('normalise un code saisi à la main', ({ assert }) => {
    assert.equal(normalizeReferralCode('  ab-12 cd '), 'AB12CD')
  })
})
