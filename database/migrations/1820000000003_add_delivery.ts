import { BaseSchema } from '@adonisjs/lucid/schema'

/** Livraison aéroport / hôtel / adresse : lieux de l’agence et frais figés sur la location. */
export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('settings', (table) => {
      table.jsonb('delivery_options').nullable()
    })
    this.schema.alterTable('rentals', (table) => {
      table.integer('delivery_fee').notNullable().defaultTo(0)
      table.string('pickup_place', 160).nullable()
      table.string('pickup_details', 200).nullable()
      table.string('return_place', 160).nullable()
      table.string('return_details', 200).nullable()
    })
  }

  async down() {
    this.schema.alterTable('rentals', (table) => {
      table.dropColumn('delivery_fee')
      table.dropColumn('pickup_place')
      table.dropColumn('pickup_details')
      table.dropColumn('return_place')
      table.dropColumn('return_details')
    })
    this.schema.alterTable('settings', (table) => {
      table.dropColumn('delivery_options')
    })
  }
}
