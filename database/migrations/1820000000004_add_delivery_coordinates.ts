import { BaseSchema } from '@adonisjs/lucid/schema'

/** Point GPS de livraison / récupération (adresse choisie ou position du client). */
export default class extends BaseSchema {
  protected tableName = 'rentals'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.double('pickup_lat').nullable()
      table.double('pickup_lng').nullable()
      table.double('return_lat').nullable()
      table.double('return_lng').nullable()
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('pickup_lat')
      table.dropColumn('pickup_lng')
      table.dropColumn('return_lat')
      table.dropColumn('return_lng')
    })
  }
}
