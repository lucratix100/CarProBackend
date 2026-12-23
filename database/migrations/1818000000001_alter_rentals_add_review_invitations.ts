import { BaseSchema } from '@adonisjs/lucid/schema'

/** Suivi des e-mails « Notez votre location » : une invitation, puis un seul rappel. */
export default class extends BaseSchema {
  protected tableName = 'rentals'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.timestamp('review_invited_at').nullable()
      table.timestamp('review_reminded_at').nullable()
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('review_invited_at')
      table.dropColumn('review_reminded_at')
    })
  }
}
