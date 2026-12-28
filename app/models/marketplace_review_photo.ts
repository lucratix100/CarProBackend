import { MarketplaceReviewPhotoSchema } from '#database/schema'
import { belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import MarketplaceReview from '#models/marketplace_review'

export default class MarketplaceReviewPhoto extends MarketplaceReviewPhotoSchema {
  @belongsTo(() => MarketplaceReview, { foreignKey: 'reviewId' })
  declare review: BelongsTo<typeof MarketplaceReview>
}
