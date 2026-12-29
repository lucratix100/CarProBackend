import { OwnerStatementSendSchema } from '#database/schema'
import { belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Owner from '#models/owner'

/** Relevé mensuel envoyé à un propriétaire (un seul par mois). */
export default class OwnerStatementSend extends OwnerStatementSendSchema {
  @belongsTo(() => Owner)
  declare owner: BelongsTo<typeof Owner>
}
