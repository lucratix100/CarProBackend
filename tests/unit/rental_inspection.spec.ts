import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import {
  contractFingerprint,
  contractSignatureState,
  fuelDeltaLabel,
  inspectionComparison,
  inspectionFilename,
  inspectionRuleError,
  type InspectionPayload,
} from '#services/rental_inspection_rules'
import RentalInspectionNotification from '#mails/rental_inspection_notification'
import RentalInspection from '#models/rental_inspection'

const base = (over: Partial<InspectionPayload> = {}): InspectionPayload => ({
  kind: 'departure',
  mileage: 42000,
  fuelLevel: 4,
  equipment: { spareWheel: true, jack: true, papers: true, keys: 2 },
  signerName: 'Awa Diop',
  photos: [{ slot: 'front' }],
  ...over,
})

const check = (payload: InspectionPayload, over: Record<string, unknown> = {}) =>
  inspectionRuleError({
    payload,
    rentalStatus: 'En cours',
    departureMileage: null,
    depositAmount: 100000,
    ...over,
  })

test.group('État des lieux : règles', () => {
  test('un départ complet passe', ({ assert }) => {
    assert.isNull(check(base()))
  })

  test('pas d’état des lieux sur une demande en attente ou annulée', ({ assert }) => {
    assert.match(check(base(), { rentalStatus: 'En attente' })!, /réservée, en cours ou terminée/)
    assert.match(check(base(), { rentalStatus: 'Annulée' })!, /réservée, en cours ou terminée/)
    assert.isNull(check(base(), { rentalStatus: 'Réservée' }))
    assert.isNull(check(base(), { rentalStatus: 'Terminée' }))
  })

  test('le compteur du retour ne peut pas être sous celui du départ', ({ assert }) => {
    const ret = base({ kind: 'return', mileage: 41000 })
    assert.match(check(ret, { departureMileage: 42000 })!, /inférieur à celui du départ \(42000\)/)
    assert.isNull(check(base({ kind: 'return', mileage: 42000 }), { departureMileage: 42000 }))
    // Sans départ enregistré, rien à comparer.
    assert.isNull(check(ret))
  })

  test('retenue sur caution : au retour, avec un motif, sans dépasser la caution', ({ assert }) => {
    assert.match(check(base({ depositRetained: 5000, retentionReason: 'x' }))!, /au retour/)
    const ret = (over: Partial<InspectionPayload>) => base({ kind: 'return', ...over })
    assert.match(check(ret({ depositRetained: 5000 }))!, /motif/)
    assert.match(
      check(ret({ depositRetained: 150000, retentionReason: 'Pare-choc' }))!,
      /dépasse la caution \(100000 F\)/
    )
    assert.match(
      check(ret({ depositRetained: 5000, retentionReason: 'Pare-choc' }), { depositAmount: null })!,
      /Aucune caution/
    )
    assert.isNull(check(ret({ depositRetained: 100000, retentionReason: 'Pare-choc' })))
    assert.isNull(check(ret({ depositRetained: 0 })))
  })

  test('chaque dégât photographié doit être décrit', ({ assert }) => {
    assert.match(check(base({ photos: [{ slot: 'damage', note: '  ' }] }))!, /Décrivez/)
    assert.isNull(check(base({ photos: [{ slot: 'damage', note: 'Rayure portière' }] })))
  })
})

test.group('État des lieux : comparaison', () => {
  test('distance, carburant et nouveaux dégâts', ({ assert }) => {
    const result = inspectionComparison(
      { mileage: 42000, fuelLevel: 4 },
      { mileage: 42350, fuelLevel: 2 },
      1
    )
    assert.deepEqual(result, { distance: 350, fuelDelta: -2, newDamages: 1 })
  })

  test('fonctionne avec de vrais modèles (pas de copie par « ... »)', ({ assert }) => {
    const departure = new RentalInspection()
    departure.mileage = 42100
    departure.fuelLevel = 4
    const ret = new RentalInspection()
    ret.mileage = 42450
    ret.fuelLevel = 2
    assert.deepEqual(inspectionComparison(departure, ret, 1), {
      distance: 350,
      fuelDelta: -2,
      newDamages: 1,
    })
  })

  test('sans retour, rien à comparer', ({ assert }) => {
    assert.deepEqual(inspectionComparison({ mileage: 1, fuelLevel: 1 }, null), {
      distance: null,
      fuelDelta: null,
      newDamages: 0,
    })
  })

  test('libellés carburant', ({ assert }) => {
    assert.equal(fuelDeltaLabel(null), '—')
    assert.equal(fuelDeltaLabel(0), 'Même niveau')
    assert.equal(fuelDeltaLabel(-2), '2/4 de réservoir en moins')
    assert.equal(fuelDeltaLabel(-4), 'un plein en moins')
    assert.equal(fuelDeltaLabel(1), '1/4 de réservoir en plus')
  })

  test('nom du fichier PDF', ({ assert }) => {
    assert.equal(inspectionFilename(81), 'etat-des-lieux-location-81.pdf')
  })
})

test.group('État des lieux : e-mail', () => {
  test('objet selon le départ ou le retour, PDF joint', ({ assert }) => {
    const mail = new RentalInspectionNotification({
      email: 'client@example.test',
      fullName: 'Awa Diop',
      companyName: 'Agence <Test>',
      kind: 'return',
      rentalId: 81,
      vehicleLabel: 'Toyota Corolla',
      filename: 'etat-des-lieux-location-81.pdf',
      pdf: Buffer.from('%PDF'),
    })
    assert.equal(mail.subject, 'État des lieux de retour — Toyota Corolla')
    mail.prepare()
    const message = mail.message.toJSON().message as {
      html: string
      attachments: Array<{ filename: string }>
    }
    assert.include(message.html, 'Agence &lt;Test&gt;')
    assert.equal(message.attachments[0].filename, 'etat-des-lieux-location-81.pdf')
  })
})

const rentalTerms = (over: Record<string, unknown> = {}) => ({
  id: 81,
  vehicleId: 12,
  clientId: 7,
  startDate: DateTime.fromISO('2026-12-30'),
  endDate: DateTime.fromISO('2027-01-02'),
  dailyPrice: 25000,
  chauffeurDailyPrice: 0,
  deliveryFee: 0,
  discountAmount: 0,
  discountPercent: null,
  depositAmount: 100000,
  ...over,
})

test.group('Contrat signé électroniquement', () => {
  test('le contrat se signe au départ, pas au retour', ({ assert }) => {
    assert.isNull(check(base({ contractAccepted: true })))
    assert.match(check(base({ kind: 'return', contractAccepted: true }))!, /départ/)
  })

  test('empreinte stable, sensible aux dates, prix et caution', ({ assert }) => {
    const signed = contractFingerprint(rentalTerms())
    assert.lengthOf(signed, 64)
    assert.equal(contractFingerprint(rentalTerms()), signed)
    assert.notEqual(
      contractFingerprint(rentalTerms({ endDate: DateTime.fromISO('2027-01-03') })),
      signed
    )
    assert.notEqual(contractFingerprint(rentalTerms({ dailyPrice: 20000 })), signed)
    assert.notEqual(contractFingerprint(rentalTerms({ depositAmount: 50000 })), signed)
  })

  test('un paiement ne modifie pas le contrat signé', ({ assert }) => {
    const signed = contractFingerprint(rentalTerms())
    assert.equal(contractFingerprint({ ...rentalTerms(), amountPaid: 75000 } as never), signed)
  })

  test('état : non signé, signé, modifié après signature', ({ assert }) => {
    const signedAt = DateTime.fromISO('2026-12-30T09:41:00Z')
    const fingerprint = contractFingerprint(rentalTerms())
    assert.isFalse(
      contractSignatureState({
        ...rentalTerms(),
        contractSignedAt: null,
        contractFingerprint: null,
      }).signed
    )
    const ok = contractSignatureState({
      ...rentalTerms(),
      contractSignedAt: signedAt,
      contractFingerprint: fingerprint,
    })
    assert.isTrue(ok.signed)
    assert.isFalse(ok.modifiedSinceSignature)
    const changed = contractSignatureState({
      ...rentalTerms({ endDate: DateTime.fromISO('2027-01-05') }),
      contractSignedAt: signedAt,
      contractFingerprint: fingerprint,
    })
    assert.isTrue(changed.modifiedSinceSignature)
  })

  test('e-mail de départ : contrat joint en plus de l’état des lieux', ({ assert }) => {
    const mail = new RentalInspectionNotification({
      email: 'client@example.test',
      fullName: null,
      companyName: 'Agence',
      kind: 'departure',
      rentalId: 81,
      vehicleLabel: 'Toyota Corolla',
      filename: 'etat-des-lieux-location-81.pdf',
      pdf: Buffer.from('%PDF'),
      contract: { filename: 'contrat-location-81.pdf', pdf: Buffer.from('%PDF') },
    })
    mail.prepare()
    const message = mail.message.toJSON().message as {
      html: string
      attachments: Array<{ filename: string }>
    }
    assert.deepEqual(
      message.attachments.map((a) => a.filename),
      ['etat-des-lieux-location-81.pdf', 'contrat-location-81.pdf']
    )
    assert.include(message.html, 'contrat de location')
  })
})
