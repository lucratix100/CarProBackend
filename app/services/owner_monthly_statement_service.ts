import { DateTime } from 'luxon'
import logger from '@adonisjs/core/services/logger'
import mail from '@adonisjs/mail/services/main'
import Owner from '#models/owner'
import Setting from '#models/setting'
import OwnerStatementSend from '#models/owner_statement_send'
import OwnerStatementService, { type OwnerStatementData } from '#services/owner_statement_service'
import OwnerNotificationService from '#services/owner_notification_service'
import { OWNER_NOTIFICATION_TYPES } from '#constants/owner_notification_types'
import OwnerStatementNotification from '#mails/owner_statement_notification'
import { todayISO } from '#services/finance_service'

/** Le relevé du mois précédent part pendant les 7 premiers jours (rattrape une tâche manquée). */
export const SEND_WINDOW_DAYS = 7
/** Mois proposés en téléchargement dans l’espace propriétaire. */
export const PORTAL_MONTHS = 12

const PERIOD_RE = /^(\d{4})-(0[1-9]|1[0-2])$/

const MONTHS = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
]

export function isPeriod(value: string) {
  return PERIOD_RE.test(value)
}

/** « 2026-12 » → 1er et dernier jour du mois. */
export function periodRange(period: string) {
  const start = DateTime.fromISO(`${period}-01`)
  return { from: start.toISODate()!, to: start.endOf('month').toISODate()! }
}

/** « 2026-12 » → « décembre 2026 ». */
export function periodLabel(period: string) {
  const [y, m] = period.split('-').map(Number)
  return `${MONTHS[m - 1]} ${y}`
}

/** Mois précédant la date donnée, « 2027-01-03 » → « 2026-12 ». */
export function previousPeriod(today: string) {
  return DateTime.fromISO(today).startOf('month').minus({ months: 1 }).toFormat('yyyy-MM')
}

/** Mois en cours puis les `count` derniers mois complets, du plus récent au plus ancien. */
export function portalPeriods(today: string, count = PORTAL_MONTHS) {
  const start = DateTime.fromISO(today).startOf('month')
  return Array.from({ length: count + 1 }, (_, i) => start.minus({ months: i }).toFormat('yyyy-MM'))
}

export function isSendWindow(today: string) {
  return DateTime.fromISO(today).day <= SEND_WINDOW_DAYS
}

/** Rien à dire ce mois-là : ni location, ni dépense. */
export function statementHasActivity(data: Pick<OwnerStatementData, 'lines' | 'expenses'>) {
  return data.lines.length > 0 || data.expenses.length > 0
}

export function statementFilename(ownerId: number, period: string) {
  return `releve-${period}-proprietaire-${ownerId}.pdf`
}

export type MonthlySendResult = {
  period: string | null
  sent: number
  skipped: number
  failed: number
}

/**
 * Envoi automatique du relevé du mois précédent aux propriétaires des agences qui l’ont activé.
 * Appelé chaque jour par `rentals:sync-statuses` ; ne fait rien après le 7 du mois,
 * et jamais deux fois le même mois pour un propriétaire (journal owner_statement_sends).
 */
export default class OwnerMonthlyStatementService {
  #statements = new OwnerStatementService()
  #notifications = new OwnerNotificationService()

  async sendDue(today: string = todayISO()): Promise<MonthlySendResult> {
    const result: MonthlySendResult = { period: null, sent: 0, skipped: 0, failed: 0 }
    if (!isSendWindow(today)) return result

    const period = previousPeriod(today)
    result.period = period
    const { from, to } = periodRange(period)

    const enabled = await Setting.query().where('monthlyOwnerStatements', true).select('agencyId')
    const agencyIds = enabled.map((s) => s.agencyId)
    if (agencyIds.length === 0) return result

    const owners = await Owner.query()
      .whereIn('agencyId', agencyIds)
      .where('isActive', true)
      .whereNotExists((q) => {
        q.from('owner_statement_sends')
          .whereColumn('owner_statement_sends.owner_id', 'owners.id')
          .where('owner_statement_sends.period', period)
      })
      .orderBy('id', 'asc')

    for (const owner of owners) {
      const outcome = await this.#sendOne(owner, period, from, to)
      result[outcome] += 1
    }
    return result
  }

  async #sendOne(owner: Owner, period: string, from: string, to: string) {
    let claim: OwnerStatementSend | null = null
    try {
      const data = await this.#statements.build(owner.id, owner.agencyId, {
        from,
        to,
        byStartDate: true,
      })
      if (!data.ownerEmail || !statementHasActivity(data)) return 'skipped' as const

      // Réserve le mois avant d’envoyer : deux passages simultanés ne peuvent pas doubler l’e-mail.
      claim = await OwnerStatementSend.create({
        agencyId: owner.agencyId,
        ownerId: owner.id,
        period,
        email: data.ownerEmail,
        balance: Math.round(data.balance),
        sentAt: DateTime.now(),
      })

      const label = periodLabel(period)
      await mail.send(
        new OwnerStatementNotification({
          email: data.ownerEmail,
          fullName: data.ownerName,
          companyName: data.companyName,
          from,
          to,
          totalNet: data.totalNet,
          totalExpenses: data.totalExpenses,
          balance: data.balance,
          filename: statementFilename(owner.id, period),
          pdf: await this.#statements.generatePdf(data),
          subject: `Votre relevé de ${label} — ${data.companyName}`,
        })
      )

      await this.#notifications.notify(owner.id, {
        type: OWNER_NOTIFICATION_TYPES.MONTHLY_STATEMENT,
        title: `Relevé de ${label}`,
        body: `Votre relevé de ${label} vous a été envoyé par e-mail. Vous pouvez aussi le télécharger ici.`,
        href: '/portal/statements',
        meta: { period },
      })
      return 'sent' as const
    } catch (error) {
      // Une contrainte d’unicité veut dire qu’un autre passage l’a déjà envoyé.
      const duplicate = (error as { code?: string })?.code === '23505'
      if (claim && !duplicate) await claim.delete().catch(() => undefined)
      if (duplicate) return 'skipped' as const
      logger.error({ err: error, ownerId: owner.id, period }, '[owners] Échec relevé mensuel')
      return 'failed' as const
    }
  }

  /** Dernier envoi automatique de l’agence, pour l’afficher dans ses paramètres. */
  async lastSend(agencyId: number) {
    const last = await OwnerStatementSend.query()
      .where('agencyId', agencyId)
      .orderBy('sentAt', 'desc')
      .first()
    if (!last) return null
    const count = await OwnerStatementSend.query()
      .where('agencyId', agencyId)
      .where('period', last.period)
      .count('* as total')
    return {
      period: last.period,
      sentAt: last.sentAt.toISO(),
      count: Number(count[0].$extras.total),
    }
  }
}
