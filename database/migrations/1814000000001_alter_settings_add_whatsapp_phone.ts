import { BaseSchema } from '@adonisjs/lucid/schema'

/** Numéro WhatsApp de l'agence, utilisé en priorité pour contacter les clients marketplace. */
export default class extends BaseSchema {
  protected tableName = 'settings'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.string('whatsapp_phone', 32).nullable()
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('whatsapp_phone')
    })
  }
}
