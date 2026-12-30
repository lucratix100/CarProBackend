import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * État des lieux numérique : un au départ et un au retour par location,
 * avec photos guidées, dégâts, équipements et signature du client.
 */
export default class extends BaseSchema {
  async up() {
    this.schema.createTable('rental_inspections', (table) => {
      table.increments('id')
      table
        .integer('agency_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('agencies')
        .onDelete('CASCADE')
      table
        .integer('rental_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('rentals')
        .onDelete('CASCADE')
      /** « departure » ou « return ». */
      table.string('kind', 10).notNullable()
      table.integer('mileage').notNullable()
      /** Carburant en quarts : 0 (vide) à 4 (plein). */
      table.smallint('fuel_level').notNullable()
      table.jsonb('equipment').notNullable().defaultTo('{}')
      table.text('notes').nullable()
      table.string('signer_name', 150).notNullable()
      table.string('signature_path', 255).notNullable()
      /** Retour uniquement : somme retenue sur la caution (FCFA) et motif. */
      table.integer('deposit_retained').notNullable().defaultTo(0)
      table.text('retention_reason').nullable()
      table
        .integer('created_by_user_id')
        .unsigned()
        .nullable()
        .references('id')
        .inTable('users')
        .onDelete('SET NULL')
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
      table.unique(['rental_id', 'kind'])
    })

    this.schema.createTable('rental_inspection_photos', (table) => {
      table.increments('id')
      table
        .integer('inspection_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('rental_inspections')
        .onDelete('CASCADE')
      /** front, back, left, right, interior, dashboard, damage, other */
      table.string('slot', 20).notNullable()
      table.text('note').nullable()
      table.string('path', 255).notNullable()
      table.integer('position').notNullable().defaultTo(0)
      table.timestamp('created_at').notNullable()
      table.index(['inspection_id'])
    })
  }

  async down() {
    this.schema.dropTable('rental_inspection_photos')
    this.schema.dropTable('rental_inspections')
  }
}
