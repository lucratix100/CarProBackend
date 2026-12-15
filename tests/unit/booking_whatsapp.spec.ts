import { test } from '@japa/runner'
import { bookingWhatsappText } from '#services/agency_whatsapp_service'

const base = {
  agencyName: 'Dakar Auto',
  rentalId: 42,
  vehicleLabel: 'Kia Sportage 2019',
  plate: 'DK-1234-AB',
  startDate: '2026-12-20',
  endDate: '2026-12-23',
  pickupTime: '08:00',
  returnTime: '18:00',
  days: 3,
  dailyPrice: 50000,
  chauffeurDailyPrice: 15000,
  clientName: 'Awa Diop',
  phone: '77 123 45 67',
  email: 'awa@example.com',
  licenseNumber: 'P-998877',
  licenseExpiresAt: '2028-05-31',
  idCardNumber: '1 234 5678 90123',
  notes: 'Livraison à l’aéroport SVP',
  link: 'https://mobiprofil.com/vehicles/7',
}

test.group('booking whatsapp text', () => {
  test('contient toutes les informations de la demande', ({ assert }) => {
    const text = bookingWhatsappText(base)
    for (const part of [
      'Bonjour Dakar Auto',
      'n° 42',
      'Kia Sportage 2019 (DK-1234-AB)',
      'Du 20/12/2026 à 08:00 au 23/12/2026 à 18:00 (3 jours)',
      'Chauffeur : oui (+15 000 FCFA/jour)',
      'Prix : 50 000 FCFA/jour',
      'Total estimé : 150 000 FCFA',
      'Nom : Awa Diop',
      'Téléphone : 77 123 45 67',
      'E-mail : awa@example.com',
      'Permis : P-998877 (valable jusqu’au 31/05/2028)',
      'Pièce d’identité : 1 234 5678 90123',
      'Message : Livraison à l’aéroport SVP',
      'https://mobiprofil.com/vehicles/7',
    ]) {
      assert.include(text, part)
    }
  })

  test('omet les informations absentes', ({ assert }) => {
    const text = bookingWhatsappText({
      ...base,
      plate: null,
      pickupTime: null,
      returnTime: null,
      days: 1,
      chauffeurDailyPrice: null,
      email: null,
      licenseNumber: null,
      licenseExpiresAt: null,
      idCardNumber: null,
      notes: null,
    })
    assert.include(text, 'Véhicule : Kia Sportage 2019\n')
    assert.include(text, 'Du 20/12/2026 au 23/12/2026 (1 jour)')
    assert.include(text, 'Chauffeur : non')
    assert.notInclude(text, 'E-mail')
    assert.notInclude(text, 'Permis')
    assert.notInclude(text, 'Pièce d’identité')
    assert.notInclude(text, 'Message')
    assert.notInclude(text, 'null')
  })
})
