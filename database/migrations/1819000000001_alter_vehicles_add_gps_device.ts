import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Suivi GPS (Traccar) : identifiant du traceur installé dans le véhicule
 * (uniqueId Traccar, souvent l’IMEI). Facultatif ; inutilisé tant que
 * TRACCAR_ENABLED n’est pas activé.
 */
export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('vehicles', (table) => {
      table.string('gps_device_id', 64).nullable()
    })
  }

  async down() {
    this.schema.alterTable('vehicles', (table) => {
      table.dropColumn('gps_device_id')
    })
  }
}
