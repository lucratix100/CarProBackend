import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Signature électronique du contrat par le client, recueillie avec
 * l’état des lieux de départ. L’empreinte permet de voir si la location
 * a été modifiée après la signature.
 */
export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('rentals', (table) => {
      table.timestamp('contract_signed_at').nullable()
      table
        .integer('contract_inspection_id')
        .unsigned()
        .nullable()
        .references('id')
        .inTable('rental_inspections')
        .onDelete('SET NULL')
      /** SHA-256 des conditions du contrat au moment de la signature. */
      table.string('contract_fingerprint', 64).nullable()
    })
  }

  async down() {
    this.schema.alterTable('rentals', (table) => {
      table.dropColumn('contract_fingerprint')
      table.dropColumn('contract_inspection_id')
      table.dropColumn('contract_signed_at')
    })
  }
}
