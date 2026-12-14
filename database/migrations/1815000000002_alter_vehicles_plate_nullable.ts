import { BaseSchema } from '@adonisjs/lucid/schema'

/** Immatriculation facultative pour les véhicules uniquement à vendre. */
export default class extends BaseSchema {
  protected tableName = 'vehicles'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.string('plate', 40).nullable().alter()
    })
  }

  async down() {
    this.defer(async (db) => {
      await db.from(this.tableName).whereNull('plate').update({ plate: db.raw("'SANS-' || id") })
    })
    this.schema.alterTable(this.tableName, (table) => {
      table.string('plate', 40).notNullable().alter()
    })
  }
}
