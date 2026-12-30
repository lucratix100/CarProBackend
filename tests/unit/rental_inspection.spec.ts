import { test } from '@japa/runner'
import {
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
