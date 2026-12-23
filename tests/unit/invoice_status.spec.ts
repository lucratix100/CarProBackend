import { test } from '@japa/runner'
import { invoiceBalance, resolveInvoiceStatus } from '#services/invoice_payment_service'

test.group('Statut de facture', () => {
  test('une location annulée donne une facture annulée, sans reste dû', ({ assert }) => {
    assert.equal(resolveInvoiceStatus(0, 106200, 'Annulée'), 'Annulée')
    assert.equal(resolveInvoiceStatus(20000, 106200, 'Annulée'), 'Annulée')
    assert.equal(invoiceBalance('Annulée', 106200, 20000), 0)
  })

  test('les autres cas restent inchangés', ({ assert }) => {
    assert.equal(resolveInvoiceStatus(0, 1000, 'Réservée'), 'En attente')
    assert.equal(resolveInvoiceStatus(500, 1000, 'En cours'), 'Partiellement payée')
    assert.equal(resolveInvoiceStatus(1000, 1000, 'Terminée'), 'Payée')
    assert.equal(resolveInvoiceStatus(0, 1000, 'Terminée'), 'En retard')
    assert.equal(invoiceBalance('En attente', 1000, 300), 700)
  })
})
