import { BaseSchema } from '@adonisjs/lucid/schema'

/** Part chauffeur figée à la réservation : elle revient à l’agence, pas au propriétaire. */
export default class extends BaseSchema {
  protected tableName = 'rentals'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.integer('chauffeur_daily_price').notNullable().defaultTo(0)
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('chauffeur_daily_price')
    })
  }
}
