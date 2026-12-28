import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Règles de prix de l’agence (toute la flotte) : majoration week-end,
 * hautes saisons datées, réduction longue durée. Null = prix fixe.
 */
export default class extends BaseSchema {
  protected tableName = 'settings'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.jsonb('pricing_rules').nullable()
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('pricing_rules')
    })
  }
}
