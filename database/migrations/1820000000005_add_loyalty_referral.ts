import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Fidélité et parrainage : réglages de l’agence, code de parrainage du client
 * et remise figée sur la location (prise sur la commission de l’agence).
 */
export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('settings', (table) => {
      table.jsonb('loyalty_options').nullable()
    })
    this.schema.alterTable('client_accounts', (table) => {
      table.string('referral_code', 16).nullable().unique()
      table
        .integer('referred_by_account_id')
        .unsigned()
        .nullable()
        .references('id')
        .inTable('client_accounts')
        .onDelete('SET NULL')
      table.timestamp('referred_at').nullable()
      table.index(['referred_by_account_id'])
    })
    this.schema.alterTable('rentals', (table) => {
      table.integer('discount_amount').notNullable().defaultTo(0)
      table.string('discount_kind', 24).nullable()
      table.integer('discount_percent').nullable()
    })
  }

  async down() {
    this.schema.alterTable('rentals', (table) => {
      table.dropColumn('discount_amount')
      table.dropColumn('discount_kind')
      table.dropColumn('discount_percent')
    })
    this.schema.alterTable('client_accounts', (table) => {
      table.dropIndex(['referred_by_account_id'])
      table.dropColumn('referred_by_account_id')
      table.dropColumn('referred_at')
      table.dropColumn('referral_code')
    })
    this.schema.alterTable('settings', (table) => {
      table.dropColumn('loyalty_options')
    })
  }
}
