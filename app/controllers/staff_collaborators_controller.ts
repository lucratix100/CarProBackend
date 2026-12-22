import type { HttpContext } from '@adonisjs/core/http'
import { Exception } from '@adonisjs/core/exceptions'
import User from '#models/user'
import PermissionService from '#services/permission_service'
import PasswordResetService from '#services/password_reset_service'
import StaffInvitationService from '#services/staff_invitation_service'
import {
  inviteStaffValidator,
  updateStaffStatusValidator,
  updateStaffValidator,
} from '#validators/staff'
import UserTransformer from '#transformers/user_transformer'
import AuditService, { diffValues } from '#services/audit_service'
import { isPaginatedRequest, paginationMeta, readPage } from '#services/pagination'

/**
 * Gestion des collaborateurs d’agence — réservée au gérant (admin).
 */
export default class StaffCollaboratorsController {
  #permissions = new PermissionService()
  #invites = new StaffInvitationService()
  #audit = new AuditService()

  async #findStaff(id: number | string, agencyId: number) {
    return User.query()
      .where('id', id)
      .where('agencyId', agencyId)
      .where('role', 'staff')
      .preload('staffRole', (q) => q.preload('permissions'))
      .firstOrFail()
  }

  async #serializeStaff(user: User, serialize: HttpContext['serialize']) {
    const permissions = await this.#permissions.getEffectivePermissionsMap(user)
    const base = await serialize(UserTransformer.transform(user))
    const data = (base as { data?: Record<string, unknown> }).data ?? base
    return {
      ...data,
      permissions,
      staffRole: user.staffRole
        ? {
            id: user.staffRole.id,
            slug: user.staffRole.slug,
            name: user.staffRole.name,
            description: user.staffRole.description,
            isSystem: user.staffRole.isSystem,
            permissionCodes: (user.staffRole.permissions ?? []).map((p) => p.code),
          }
        : null,
    }
  }

  async #summary(agencyId: number) {
    const count = async (status?: string) => {
      const query = User.query().where('agencyId', agencyId).where('role', 'staff')
      if (status) query.where('status', status)
      const rows = await query.count('* as total')
      return Number(rows[0]?.$extras?.total ?? 0)
    }
    const [total, active, invited, suspended, blocked] = await Promise.all([
      count(),
      count('active'),
      count('invited'),
      count('suspended'),
      count('blocked'),
    ])
    return { total, active, invited, suspended, blocked }
  }

  async index({ request, serialize, agencyId }: HttpContext) {
    const status = String(request.input('status') || '')
    const query = User.query()
      .where('agencyId', agencyId!)
      .where('role', 'staff')
      .preload('staffRole')
      .orderBy('fullName', 'asc')
    if (['invited', 'active', 'suspended', 'blocked', 'revoked'].includes(status)) {
      query.where('status', status)
    }

    const users = isPaginatedRequest(request) ? null : await query
    if (users) {
      const items = []
      for (const user of users) {
        items.push(await this.#serializeStaff(user, serialize))
      }
      return { data: items }
    }

    const { page, perPage } = readPage(request)
    const paginator = await query.paginate(page, perPage)
    const items = []
    for (const user of paginator.all()) {
      items.push(await this.#serializeStaff(user, serialize))
    }
    return {
      data: items,
      meta: paginationMeta(paginator, page, perPage),
      summary: await this.#summary(agencyId!),
    }
  }

  async store({ request, response, serialize, agencyId }: HttpContext) {
    const payload = await request.validateUsing(inviteStaffValidator)
    try {
      const { user } = await this.#invites.invite({
        agencyId: agencyId!,
        ...payload,
      })
      await user.load('staffRole', (q) => q.preload('permissions'))
      return response.created(await this.#serializeStaff(user, serialize))
    } catch (error) {
      throw new Exception((error as Error).message, {
        status: 422,
        code: 'E_INVITE_STAFF',
      })
    }
  }

  async show({ params, serialize, agencyId }: HttpContext) {
    const user = await this.#findStaff(params.id, agencyId!)
    return this.#serializeStaff(user, serialize)
  }

  async update({ params, request, serialize, agencyId, auth }: HttpContext) {
    const user = await this.#findStaff(params.id, agencyId!)
    const payload = await request.validateUsing(updateStaffValidator)
    const accessBefore = {
      staffRoleId: user.staffRoleId,
      permissions: [...(await this.#permissions.resolvePermissionCodes(user))].sort(),
    }

    if (payload.firstName || payload.lastName) {
      const parts = (user.fullName ?? '').split(/\s+/)
      const first = payload.firstName?.trim() ?? parts[0] ?? ''
      const last =
        payload.lastName?.trim() ??
        (parts.length > 1 ? parts.slice(1).join(' ') : '')
      user.fullName = `${first} ${last}`.trim()
    }
    if (payload.phone !== undefined) user.phone = payload.phone.trim()
    if (payload.jobTitle !== undefined) user.jobTitle = payload.jobTitle?.trim() || null

    if (payload.staffRoleId !== undefined) {
      const role = await this.#permissions.findRoleForAgency(payload.staffRoleId, agencyId!)
      user.staffRoleId = role.id
    }

    await user.save()

    if (payload.permissionCodes) {
      await this.#permissions.setUserPermissionOverrides(user, payload.permissionCodes)
    }

    const accessAfter = {
      staffRoleId: user.staffRoleId,
      permissions: [...(await this.#permissions.resolvePermissionCodes(user))].sort(),
    }
    const accessDiff = diffValues(accessBefore, accessAfter)
    if (accessDiff) {
      await this.#audit.log({
        actor: auth.use('api').getUserOrFail(),
        agencyId: agencyId!,
        action: 'staff.access_update',
        module: 'staff',
        entityType: 'user',
        entityId: user.id,
        ...accessDiff,
        summary: `Droits modifiés pour ${user.fullName ?? user.email}`,
        ip: request.ip(),
      })
    }

    await user.load('staffRole', (q) => q.preload('permissions'))
    return this.#serializeStaff(user, serialize)
  }

  async updateStatus({ params, request, serialize, agencyId, auth }: HttpContext) {
    const user = await this.#findStaff(params.id, agencyId!)
    const { status } = await request.validateUsing(updateStaffStatusValidator)
    const actor = auth.use('api').getUserOrFail()
    const previous = user.status

    if (user.status === 'invited' && status === 'active') {
      throw new Exception(
        'Ce collaborateur doit d’abord activer son compte via l’invitation.',
        { status: 422, code: 'E_NOT_ACTIVATED' }
      )
    }

    user.status = status
    await user.save()

    if (status === 'blocked' || status === 'suspended') {
      await this.#invites.revokeAllSessions(user)
    }

    await this.#audit.log({
      actor,
      agencyId: agencyId!,
      action:
        status === 'blocked'
          ? 'staff.block'
          : status === 'suspended'
            ? 'staff.suspend'
            : 'staff.reactivate',
      module: 'staff',
      entityType: 'user',
      entityId: user.id,
      oldValues: { status: previous },
      newValues: { status },
      summary: `${user.fullName ?? user.email} : ${previous} → ${status}`,
      ip: request.ip(),
    })

    await user.load('staffRole', (q) => q.preload('permissions'))
    return this.#serializeStaff(user, serialize)
  }

  async resendInvitation({ params, serialize, agencyId }: HttpContext) {
    const user = await this.#findStaff(params.id, agencyId!)
    try {
      await this.#invites.resend(user)
      await user.load('staffRole', (q) => q.preload('permissions'))
      return this.#serializeStaff(user, serialize)
    } catch (error) {
      throw new Exception((error as Error).message, {
        status: 422,
        code: 'E_RESEND_INVITE',
      })
    }
  }

  /**
   * Renvoie un email de réinitialisation à un collaborateur déjà activé.
   */
  async resendPasswordEmail({ params, serialize, agencyId, auth, request }: HttpContext) {
    const user = await this.#findStaff(params.id, agencyId!)
    const actor = auth.use('api').getUserOrFail()

    if (user.status !== 'active' || !user.passwordSetAt) {
      throw new Exception(
        'Ce collaborateur n’a pas encore activé son compte. Renvoyez plutôt l’invitation.',
        { status: 422, code: 'E_NOT_ACTIVATED' }
      )
    }

    try {
      await new PasswordResetService().issueResetForUser(user, undefined, { strict: true })
    } catch (error) {
      throw new Exception((error as Error).message, {
        status: 422,
        code: 'E_MAIL_FAILED',
      })
    }

    await this.#audit.log({
      actor,
      agencyId: agencyId!,
      action: 'staff.password_email',
      module: 'staff',
      entityType: 'user',
      entityId: user.id,
      summary: `Email de réinitialisation envoyé à ${user.email}`,
      ip: request.ip(),
    })

    return serialize({
      message: `Email envoyé à ${user.email}. Le collaborateur peut choisir un nouveau mot de passe.`,
    })
  }

  /**
   * Permissions de l’utilisateur connecté (admin ou staff).
   */
  async myPermissions({ auth, serialize }: HttpContext) {
    const user = auth.use('api').getUserOrFail()
    const permissions = await this.#permissions.getEffectivePermissionsMap(user)
    const catalog = await this.#permissions.listCatalog()
    return serialize({
      permissions,
      catalog: catalog.map((p) => ({
        code: p.code,
        module: p.module,
        label: p.label,
      })),
    })
  }
}
