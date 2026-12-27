import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Caution suivie sur la location (montant prévu, reçue, rendue)
 * et date d’envoi de l’alerte « boost terminé ».
 */
export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('rentals', (table) => {
      table.integer('deposit_amount').nullable()
      table.string('deposit_status', 16).nullable()
      table.timestamp('deposit_received_at', { useTz: true }).nullable()
      table.timestamp('deposit_returned_at', { useTz: true }).nullable()
    })
    this.schema.alterTable('vehicles', (table) => {
      table.timestamp('boost_end_notified_at', { useTz: true }).nullable()
    })
  }

  async down() {
    this.schema.alterTable('rentals', (table) => {
      table.dropColumn('deposit_amount')
      table.dropColumn('deposit_status')
      table.dropColumn('deposit_received_at')
      table.dropColumn('deposit_returned_at')
    })
    this.schema.alterTable('vehicles', (table) => {
      table.dropColumn('boost_end_notified_at')
    })
  }
}
