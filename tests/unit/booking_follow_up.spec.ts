import { test } from '@japa/runner'
import { bookingFollowUpWhatsappText, scheduleFromNotes } from '#services/agency_whatsapp_service'

test.group('booking follow-up whatsapp', () => {
  test('rappelle la réservation et ses dates', ({ assert }) => {
    const text = bookingFollowUpWhatsappText({
      agencyName: 'Dakar Auto',
      rentalId: 42,
      vehicleLabel: 'Kia Sportage 2019',
      startDate: '2026-12-20',
      endDate: '2026-12-23',
      pickupTime: '08:00',
      returnTime: null,
    })
    assert.include(text, 'Bonjour Dakar Auto')
    assert.include(text, 'n° 42')
    assert.include(text, 'Kia Sportage 2019')
    assert.include(text, 'du 20/12/2026 à 08:00 au 23/12/2026')
  })

  test('sans nom d’agence', ({ assert }) => {
    const text = bookingFollowUpWhatsappText({
      agencyName: null,
      rentalId: 1,
      vehicleLabel: 'X',
      startDate: '2026-01-01',
      endDate: '2026-01-02',
    })
    assert.include(text, 'Bonjour l’agence')
  })
})

test.group('scheduleFromNotes', () => {
  test('lit départ et retour', ({ assert }) => {
    assert.deepEqual(scheduleFromNotes('Livraison SVP\nHoraires : départ 08:00 · retour 18:30'), {
      pickupTime: '08:00',
      returnTime: '18:30',
    })
  })
  test('départ seul', ({ assert }) => {
    assert.deepEqual(scheduleFromNotes('Horaires : départ 9:15'), {
      pickupTime: '9:15',
      returnTime: null,
    })
  })
  test('rien', ({ assert }) => {
    assert.deepEqual(scheduleFromNotes(null), { pickupTime: null, returnTime: null })
    assert.deepEqual(scheduleFromNotes('départ demain'), { pickupTime: null, returnTime: null })
  })
})
