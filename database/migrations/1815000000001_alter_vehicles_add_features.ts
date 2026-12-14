import { BaseSchema } from '@adonisjs/lucid/schema'

/** Boîte de vitesses, nombre de places et supplément chauffeur (fiches marketplace). */
export default class extends BaseSchema {
  protected tableName = 'vehicles'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.string('transmission', 20).nullable()
      table.smallint('seats').nullable()
      /** Supplément par jour ; null = pas de chauffeur proposé. */
      table.integer('chauffeur_daily_price').nullable()
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('transmission')
      table.dropColumn('seats')
      table.dropColumn('chauffeur_daily_price')
    })
  }
}
