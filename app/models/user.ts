import { UserSchema } from '#database/schema'
import hash from '@adonisjs/core/services/hash'
import { compose } from '@adonisjs/core/helpers'
import { withAuthFinder } from '@adonisjs/auth/mixins/lucid'
import { type AccessToken, DbAccessTokensProvider } from '@adonisjs/auth/access_tokens'
import { belongsTo, hasOne } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasOne } from '@adonisjs/lucid/types/relations'
import Owner from '#models/owner'
import Agency from '#models/agency'
import StaffRole from '#models/staff_role'

export type UserRole = 'super_admin' | 'admin' | 'owner' | 'staff'
export type UserStatus = 'invited' | 'active' | 'suspended' | 'blocked' | 'revoked'

/** Durée de vie d’une session back-office : au-delà, il faut se reconnecter. */
export const BACK_OFFICE_TOKEN_TTL = '30 days'

export default class User extends compose(UserSchema, withAuthFinder(hash)) {
  static accessTokens = DbAccessTokensProvider.forModel(User, {
    expiresIn: BACK_OFFICE_TOKEN_TTL,
  })
  declare currentAccessToken?: AccessToken

  @belongsTo(() => Agency)
  declare agency: BelongsTo<typeof Agency>

  @belongsTo(() => StaffRole)
  declare staffRole: BelongsTo<typeof StaffRole>

  @hasOne(() => Owner)
  declare owner: HasOne<typeof Owner>

  get initials() {
    const [first, last] = this.fullName ? this.fullName.split(' ') : this.email.split('@')
    if (first && last) {
      return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase()
    }
    return `${first.slice(0, 2)}`.toUpperCase()
  }

  get isSuperAdmin() {
    return this.role === 'super_admin'
  }

  get isAdmin() {
    return this.role === 'admin'
  }

  get isOwner() {
    return this.role === 'owner'
  }

  get isStaff() {
    return this.role === 'staff'
  }

  /** Accès console agence (gérant ou collaborateur). */
  get isAgencyOperator() {
    return this.role === 'admin' || this.role === 'staff'
  }

  get isActive() {
    return this.status === 'active'
  }

  get isBlockedOrSuspended() {
    return this.status === 'blocked' || this.status === 'suspended'
  }

  get canLogin() {
    return this.status === 'active' && this.passwordSetAt !== null
  }
}
