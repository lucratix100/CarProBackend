import { test } from '@japa/runner'
import { clientWhatsappMessage } from '#services/agency_whatsapp_service'

const base = {
  source: 'marketplace',
  status: 'Réservée',
  cancelledBy: null,
  cancelReason: null,
  reviewed: false,
  clientName: 'Awa Diop',
  clientPhone: '77 123 45 67',
  agencyName: 'Dakar Auto',
  vehicleLabel: 'Kia Sportage 2019',
  startDate: '2026-12-20',
  endDate: '2026-12-23',
  reviewUrl: 'https://mobiprofil.com/reservations?noter=42',
  catalogUrl: 'https://mobiprofil.com',
}

test.group('Message WhatsApp de l’agence au client', () => {
  test('confirmation vers le numéro du client', ({ assert }) => {
    const message = clientWhatsappMessage(base)!
    assert.equal(message.kind, 'confirmed')
    assert.isTrue(message.url.startsWith('https://wa.me/221771234567?text='))
    assert.include(message.text, 'Bonjour Awa, c’est Dakar Auto, via mobiprofil.')
    assert.include(message.text, 'Kia Sportage 2019 du 20/12/2026 au 23/12/2026 est confirmée')
  })

  test('annulation par l’agence avec le motif', ({ assert }) => {
    const message = clientWhatsappMessage({
      ...base,
      status: 'Annulée',
      cancelledBy: 'agency',
      cancelReason: 'Véhicule en panne',
    })!
    assert.equal(message.kind, 'cancelled')
    assert.include(message.text, 'Motif : Véhicule en panne')
    assert.include(message.text, 'https://mobiprofil.com')
  })

  test('demande d’avis seulement si le client n’a pas encore noté', ({ assert }) => {
    const message = clientWhatsappMessage({ ...base, status: 'Terminée' })!
    assert.equal(message.kind, 'review')
    assert.include(message.text, base.reviewUrl)
    assert.isNull(clientWhatsappMessage({ ...base, status: 'Terminée', reviewed: true }))
  })

  test('rien pour une demande en attente, annulée par le client ou sans numéro', ({ assert }) => {
    assert.isNull(clientWhatsappMessage({ ...base, status: 'En attente' }))
    assert.isNull(clientWhatsappMessage({ ...base, status: 'Annulée', cancelledBy: 'client' }))
    assert.isNull(clientWhatsappMessage({ ...base, clientPhone: 'À compléter' }))
    assert.isNull(clientWhatsappMessage({ ...base, source: 'agency' }))
  })
})
