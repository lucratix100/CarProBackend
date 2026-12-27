import { DateTime } from 'luxon'
import { Exception } from '@adonisjs/core/exceptions'
import Invoice from '#models/invoice'
import Payment from '#models/payment'
import Rental from '#models/rental'
import Setting from '#models/setting'
import { invoiceAmounts, todayISO } from '#services/finance_service'

export const INVOICE_STATUSES = [
  'Payée',
  'En attente',
  'En retard',
  'Partiellement payée',
  'Annulée',
] as const

export type CreatePaymentPayload = {
  amount: number
  paidOn: string
  method?: string | null
  reference?: string | null
  notes?: string | null
}

export function resolveInvoiceStatus(totalPaid: number, amountTtc: number, rentalStatus?: string | null) {
  // A cancelled rental owes nothing: its invoice must not count as money to collect.
  if (rentalStatus === 'Annulée') return 'Annulée' as const
  if (amountTtc <= 0) return 'En attente' as const
  if (totalPaid >= amountTtc) return 'Payée' as const
  if (totalPaid > 0) return 'Partiellement payée' as const
  if (rentalStatus === 'Terminée') return 'En retard' as const
  return 'En attente' as const
}

/** What is still owed on an invoice; nothing once it is cancelled. */
export function invoiceBalance(status: string, amountTtc: number, totalPaid: number) {
  if (status === 'Annulée') return 0
  return Math.max(0, amountTtc - totalPaid)
}

export default class InvoicePaymentService {
  async totalPaid(invoiceId: number) {
    const payments = await Payment.query().where('invoiceId', invoiceId).whereNull('cancelledAt')
    return payments.reduce((sum, payment) => sum + payment.amount, 0)
  }

  async syncInvoice(invoice: Invoice) {
    const settings = await Setting.current(invoice.agencyId)
    const { ttc } = invoiceAmounts(invoice.amountHt, Number(settings.tvaRate))
    const totalPaid = await this.totalPaid(invoice.id)

    let rentalStatus: string | null = null
    if (invoice.rentalId) {
      const rental = await Rental.find(invoice.rentalId)
      rentalStatus = rental?.status ?? null
      if (rental && rental.amountPaid !== totalPaid) {
        rental.amountPaid = totalPaid
        await rental.save()
      }
    }

    invoice.status = resolveInvoiceStatus(totalPaid, ttc, rentalStatus)
    await invoice.save()
    return { totalPaid, balanceDue: invoiceBalance(invoice.status, ttc, totalPaid), ttc }
  }

  async ensureInitialPayment(invoice: Invoice, amount: number, note = 'Acompte initial') {
    if (amount <= 0) return null

    const existing = await Payment.query()
      .where('invoiceId', invoice.id)
      .whereNull('cancelledAt')
      .first()
    if (existing) return existing

    const payment = await Payment.create({
      invoiceId: invoice.id,
      amount,
      paidOn: DateTime.fromISO(todayISO()),
      method: 'Espèces',
      notes: note,
    })

    await this.syncInvoice(invoice)
    return payment
  }

  async listForInvoice(invoiceId: number) {
    return Payment.query().where('invoiceId', invoiceId).orderBy('paidOn', 'desc').orderBy('id', 'desc')
  }

  async create(invoiceId: number, payload: CreatePaymentPayload) {
    const invoice = await Invoice.findOrFail(invoiceId)
    const settings = await Setting.current(invoice.agencyId)
    const { ttc } = invoiceAmounts(invoice.amountHt, Number(settings.tvaRate))
    const currentPaid = await this.totalPaid(invoiceId)

    if (currentPaid + payload.amount > ttc) {
      throw new Exception(
        `Le paiement dépasse le solde restant (${Math.max(0, ttc - currentPaid).toLocaleString('fr-FR')} F CFA).`,
        { status: 422, code: 'E_PAYMENT_EXCEEDS_BALANCE' }
      )
    }

    const payment = await Payment.create({
      invoiceId,
      amount: payload.amount,
      paidOn: DateTime.fromISO(payload.paidOn),
      method: payload.method ?? null,
      reference: payload.reference ?? null,
      notes: payload.notes ?? null,
    })

    await this.syncInvoice(invoice)
    return payment
  }

  async remove(paymentId: number) {
    const payment = await Payment.findOrFail(paymentId)
    if (payment.cancelledAt) {
      throw new Exception('Ce paiement est déjà annulé.', {
        status: 422,
        code: 'E_PAYMENT_ALREADY_CANCELLED',
      })
    }
    const invoice = await Invoice.findOrFail(payment.invoiceId)
    payment.cancelledAt = DateTime.now()
    await payment.save()
    await this.syncInvoice(invoice)
  }
}
