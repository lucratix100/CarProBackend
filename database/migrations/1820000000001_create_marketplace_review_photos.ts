import { BaseSchema } from '@adonisjs/lucid/schema'

/** Photos jointes par le client à son avis (4 au plus, réencodées sans métadonnées). */
export default class extends BaseSchema {
  protected tableName = 'marketplace_review_photos'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table
        .integer('review_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('marketplace_reviews')
        .onDelete('CASCADE')
      table.string('path', 255).notNullable()
      table.smallint('position').notNullable().defaultTo(0)
      table.timestamp('created_at').notNullable()
      table.index(['review_id', 'position'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
