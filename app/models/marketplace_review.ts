import { MarketplaceReviewSchema } from '#database/schema'
import { belongsTo, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import Rental from '#models/rental'
import Client from '#models/client'
import Agency from '#models/agency'
import Vehicle from '#models/vehicle'
import MarketplaceReviewPhoto from '#models/marketplace_review_photo'

export default class MarketplaceReview extends MarketplaceReviewSchema {
  @belongsTo(() => Rental)
  declare rental: BelongsTo<typeof Rental>

  @belongsTo(() => Client)
  declare client: BelongsTo<typeof Client>

  @belongsTo(() => Agency)
  declare agency: BelongsTo<typeof Agency>

  @belongsTo(() => Vehicle)
  declare vehicle: BelongsTo<typeof Vehicle>

  @hasMany(() => MarketplaceReviewPhoto, { foreignKey: 'reviewId' })
  declare photos: HasMany<typeof MarketplaceReviewPhoto>
}
