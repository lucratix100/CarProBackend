import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Accès au suivi GPS, en cascade :
 * - agencies.gps_enabled : le super admin ouvre le suivi à l’agence ;
 * - owners.gps_access : l’agence autorise le propriétaire à suivre ses véhicules.
 * Fermé par défaut des deux côtés.
 */
export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('agencies', (table) => {
      table.boolean('gps_enabled').notNullable().defaultTo(false)
    })
    this.schema.alterTable('owners', (table) => {
      table.boolean('gps_access').notNullable().defaultTo(false)
    })
  }

  async down() {
    this.schema.alterTable('owners', (table) => {
      table.dropColumn('gps_access')
    })
    this.schema.alterTable('agencies', (table) => {
      table.dropColumn('gps_enabled')
    })
  }
}
