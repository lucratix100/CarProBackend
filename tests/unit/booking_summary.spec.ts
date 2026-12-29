import { test } from '@japa/runner'
import {
  bookingConfirmationShareText,
  bookingSummaryRows,
  frLongDate,
  type BookingSummary,
} from '#services/booking_summary'
import MarketplaceBookingSummaryNotification from '#mails/marketplace_booking_summary_notification'

const summary: BookingSummary = {
  rentalId: 42,
  vehicleLabel: 'Kia Sportage 2019',
  agencyName: 'Dakar Auto',
  agencyCity: 'Dakar',
  startDate: '2026-12-20',
  endDate: '2026-12-23',
  pickupTime: '08:00',
  returnTime: null,
  days: 3,
  dailyPrice: 22000,
  chauffeurDailyPrice: null,
  pickupPlace: 'Aéroport AIBD',
  pickupDetails: 'Terminal arrivées',
  pickupMapUrl: 'https://www.google.com/maps?q=14.670000,-17.073000',
  returnPlace: null,
  returnDetails: null,
  returnMapUrl: null,
  deliveryFee: 10000,
  discountLabel: 'Remise parrainage (bienvenue) −5 %',
  discountAmount: 3300,
  tva: 0,
  total: 72700,
}

const value = (label: string, s = summary) =>
  bookingSummaryRows(s).find((row) => row.label === label)?.value

const mailFor = (kind: 'received' | 'confirmed', overrides = {}) =>
  new MarketplaceBookingSummaryNotification({
    kind,
    email: 'awa@example.com',
    fullName: 'Awa Diop',
    summary,
    reservationsUrl: 'https://mobiprofil.com/reservations',
    agencyWhatsappUrl: 'https://wa.me/221771234567?text=Bonjour',
    shareWhatsappUrl: kind === 'confirmed' ? 'https://wa.me/?text=ok' : null,
    ...overrides,
  })

test.group('Récapitulatif de location au client', () => {
  test('dates en toutes lettres, avec l’heure quand elle est connue', ({ assert }) => {
    assert.equal(frLongDate('2026-12-01'), '1er décembre 2026')
    assert.equal(value('Départ'), '20 décembre 2026 à 08:00')
    assert.equal(value('Retour'), '23 décembre 2026')
    assert.equal(value('Durée'), '3 jours')
  })

  test('lieux, livraison, remise et total', ({ assert }) => {
    const rows = bookingSummaryRows(summary)
    assert.equal(value('Agence'), 'Dakar Auto (Dakar)')
    assert.equal(value('Prise en main'), 'Aéroport AIBD — Terminal arrivées')
    assert.equal(rows.find((r) => r.label === 'Prise en main')?.href, summary.pickupMapUrl)
    assert.equal(value('Restitution'), 'À l’agence')
    assert.equal(value('Livraison'), '+10\u202f000 FCFA')
    assert.equal(value('Remise parrainage (bienvenue) −5 %'), '−3\u202f300 FCFA')
    assert.equal(rows.at(-1)?.label, 'Total')
    assert.equal(rows.at(-1)?.value, '72\u202f700 FCFA')
    assert.isUndefined(value('TVA'))
  })

  test('sans livraison ni remise, ces lignes disparaissent', ({ assert }) => {
    const plain = { ...summary, deliveryFee: 0, discountAmount: 0, discountLabel: null, tva: 1200 }
    const labels = bookingSummaryRows(plain).map((r) => r.label)
    assert.notInclude(labels, 'Livraison')
    assert.notInclude(labels.join(' '), 'Remise')
    assert.include(labels, 'TVA')
  })

  test('chauffeur affiché avec son supplément', ({ assert }) => {
    assert.equal(
      value('Chauffeur', { ...summary, chauffeurDailyPrice: 15000 }),
      'Oui (+15\u202f000 FCFA/jour)'
    )
    assert.equal(value('Chauffeur'), 'Non')
  })

  test('message WhatsApp à garder : récapitulatif complet', ({ assert }) => {
    const text = bookingConfirmationShareText(summary, 'https://mobiprofil.com/reservations')
    assert.isTrue(text.startsWith('✅ *Location confirmée — mobiprofil*'))
    assert.include(text, '• Véhicule : Kia Sportage 2019')
    assert.include(text, '• Total : 72\u202f700 FCFA')
    assert.include(text, 'permis de conduire et pièce d’identité')
  })

  test('e-mail « demande reçue » : objet, récapitulatif, bouton agence', ({ assert }) => {
    const mail = mailFor('received')
    assert.equal(mail.subject, 'Demande reçue : Kia Sportage 2019, 20 décembre 2026')
    const html = mail.html('Awa Diop')
    assert.include(html, 'Demande de location reçue')
    assert.include(html, 'Aéroport AIBD — Terminal arrivées')
    assert.include(html, 'Voir sur la carte')
    assert.include(html, 'Écrire à l’agence sur WhatsApp')
    assert.notInclude(html, 'Garder la confirmation')
    assert.include(mail.text('Awa Diop'), 'Aucun paiement n’est demandé')
  })

  test('e-mail « confirmée » : bouton pour garder la confirmation dans WhatsApp', ({ assert }) => {
    const mail = mailFor('confirmed')
    assert.equal(mail.subject, 'Location confirmée : Kia Sportage 2019, 20 décembre 2026')
    const html = mail.html('Awa Diop')
    assert.include(html, 'Votre location est confirmée')
    assert.include(html, 'Garder la confirmation dans WhatsApp')
    assert.include(html, 'href="https://wa.me/?text=ok"')
  })

  test('agence sans WhatsApp : pas de bouton, et le texte est échappé', ({ assert }) => {
    const mail = mailFor('received', {
      agencyWhatsappUrl: null,
      summary: { ...summary, vehicleLabel: 'Kia <b>' },
    })
    const html = mail.html('Awa Diop')
    assert.notInclude(html, 'Écrire à l’agence')
    assert.include(html, 'Kia &lt;b&gt;')
    assert.include(html, 'Voir mes réservations')
  })
})
