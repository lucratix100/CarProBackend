import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Caution : montant fixe ou pourcentage du total (avec minimum) au niveau de
 * l’agence, et caution propre facultative sur chaque véhicule.
 */
export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('settings', (table) => {
      table.string('deposit_mode', 16).notNullable().defaultTo('fixed')
      table.decimal('deposit_percent', 5, 2).nullable()
      table.decimal('deposit_minimum', 12, 2).nullable()
    })
    this.schema.alterTable('vehicles', (table) => {
      table.integer('deposit_amount').nullable()
    })
  }

  async down() {
    this.schema.alterTable('vehicles', (table) => {
      table.dropColumn('deposit_amount')
    })
    this.schema.alterTable('settings', (table) => {
      table.dropColumn('deposit_mode')
      table.dropColumn('deposit_percent')
      table.dropColumn('deposit_minimum')
    })
  }
}
