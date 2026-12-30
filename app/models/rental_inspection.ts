import { RentalInspectionSchema } from '#database/schema'
import { belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import Rental from '#models/rental'
import User from '#models/user'
import RentalInspectionPhoto from '#models/rental_inspection_photo'

export type InspectionEquipment = {
  spareWheel: boolean
  jack: boolean
  papers: boolean
  keys: number
}

/** État des lieux de départ ou de retour d’une location. */
export default class RentalInspection extends RentalInspectionSchema {
  @column({
    prepare: (value: InspectionEquipment | null) => JSON.stringify(value ?? {}),
    consume: (value: string | InspectionEquipment | null) => {
      if (!value) return { spareWheel: false, jack: false, papers: false, keys: 0 }
      if (typeof value === 'object') return value
      try {
        return JSON.parse(value) as InspectionEquipment
      } catch {
        return { spareWheel: false, jack: false, papers: false, keys: 0 }
      }
    },
  })
  declare equipment: InspectionEquipment

  @belongsTo(() => Rental)
  declare rental: BelongsTo<typeof Rental>

  @belongsTo(() => User, { foreignKey: 'createdByUserId' })
  declare createdBy: BelongsTo<typeof User>

  @hasMany(() => RentalInspectionPhoto, { foreignKey: 'inspectionId' })
  declare photos: HasMany<typeof RentalInspectionPhoto>
}
