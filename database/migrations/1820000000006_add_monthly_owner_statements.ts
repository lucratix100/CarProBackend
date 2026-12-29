import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Relevé mensuel automatique aux propriétaires : réglage par agence (éteint par défaut)
 * et journal des envois, pour ne jamais envoyer deux fois le même mois.
 */
export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('settings', (table) => {
      table.boolean('monthly_owner_statements').notNullable().defaultTo(false)
    })
    this.schema.createTable('owner_statement_sends', (table) => {
      table.increments('id')
      table
        .integer('agency_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('agencies')
        .onDelete('CASCADE')
      table
        .integer('owner_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('owners')
        .onDelete('CASCADE')
      /** Mois couvert, « 2026-12 ». */
      table.string('period', 7).notNullable()
      table.string('email', 255).notNullable()
      table.integer('balance').notNullable().defaultTo(0)
      table.timestamp('sent_at').notNullable()
      table.unique(['owner_id', 'period'])
      table.index(['agency_id', 'sent_at'])
    })
  }

  async down() {
    this.schema.dropTable('owner_statement_sends')
    this.schema.alterTable('settings', (table) => {
      table.dropColumn('monthly_owner_statements')
    })
  }
}
