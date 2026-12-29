import { randomInt } from 'node:crypto'
import { Exception } from '@adonisjs/core/exceptions'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import ClientAccount from '#models/client_account'
import Client from '#models/client'
import Setting from '#models/setting'

/**
 * Fidélité et parrainage, réglés par chaque agence.
 * La remise est prise sur la commission de l’agence : le propriétaire touche la même chose.
 */
export type LoyaltyOptions = {
  enabled: boolean
  /** Remise dès la 3e location chez l’agence (2 locations terminées avant). */
  loyaltyPercent: number
  /** Remise du filleul sur sa 1re location, et bon du parrain quand le filleul a fini la sienne. */
  referralPercent: number
}

export type DiscountKind = 'loyalty' | 'referral_welcome' | 'referral_reward'

export type DiscountContext = {
  /** Locations terminées du client chez cette agence. */
  completedAtAgency: number
  /** Le client a été parrainé et n’a pas encore profité de sa remise de bienvenue. */
  welcomeAvailable: boolean
  /** Bons gagnés en parrainant, pas encore utilisés. */
  rewardsAvailable: number
}

export type DiscountChoice = { kind: DiscountKind; percent: number }

export type DiscountQuote = DiscountChoice & { amount: number; label: string }

export const LOYALTY_MIN_COMPLETED = 2
const MAX_PERCENT = 50

export const EMPTY_LOYALTY_OPTIONS: LoyaltyOptions = {
  enabled: false,
  loyaltyPercent: 0,
  referralPercent: 0,
}

export const DISCOUNT_LABELS: Record<DiscountKind, string> = {
  loyalty: 'Remise fidélité',
  referral_welcome: 'Remise parrainage (bienvenue)',
  referral_reward: 'Bon de parrainage',
}

function percentOf(value: unknown) {
  const n = Math.round(Number(value))
  if (!Number.isFinite(n)) return 0
  return Math.min(MAX_PERCENT, Math.max(0, n))
}

export function normalizeLoyaltyOptions(raw: unknown): LoyaltyOptions {
  if (!raw || typeof raw !== 'object') return { ...EMPTY_LOYALTY_OPTIONS }
  const o = raw as Record<string, unknown>
  return {
    enabled: o.enabled === true,
    loyaltyPercent: percentOf(o.loyaltyPercent),
    referralPercent: percentOf(o.referralPercent),
  }
}

export function hasLoyaltyOptions(options: LoyaltyOptions) {
  return options.enabled || options.loyaltyPercent > 0 || options.referralPercent > 0
}

/**
 * Choisit une seule remise : la plus forte. À égalité, on garde celle qui
 * ne consomme rien (fidélité), puis la bienvenue, puis le bon du parrain.
 */
export function pickDiscount(options: LoyaltyOptions, ctx: DiscountContext): DiscountChoice | null {
  if (!options.enabled) return null
  const candidates: DiscountChoice[] = []
  if (options.loyaltyPercent > 0 && ctx.completedAtAgency >= LOYALTY_MIN_COMPLETED) {
    candidates.push({ kind: 'loyalty', percent: options.loyaltyPercent })
  }
  if (options.referralPercent > 0 && ctx.welcomeAvailable) {
    candidates.push({ kind: 'referral_welcome', percent: options.referralPercent })
  }
  if (options.referralPercent > 0 && ctx.rewardsAvailable > 0) {
    candidates.push({ kind: 'referral_reward', percent: options.referralPercent })
  }
  let best: DiscountChoice | null = null
  for (const c of candidates) {
    if (!best || c.percent > best.percent) best = c
  }
  return best
}

/** Montant de la remise sur le loyer (prix/jour × jours), plafonné à la commission. */
export function discountAmount(input: {
  dailyPrice: number
  days: number
  commissionPerDay: number
  percent: number
}) {
  const base = Math.max(0, input.dailyPrice * input.days)
  const raw = Math.round((base * input.percent) / 100)
  const cap = Math.max(0, Math.round(input.commissionPerDay * input.days))
  return Math.max(0, Math.min(raw, cap))
}

/** Libellé affiché au client ; sans pourcentage quand la remise est plafonnée à la commission. */
export function discountLabel(
  choice: DiscountChoice,
  input: { dailyPrice: number; days: number },
  amount: number
) {
  const full = Math.round((Math.max(0, input.dailyPrice * input.days) * choice.percent) / 100)
  const base = DISCOUNT_LABELS[choice.kind]
  return amount < full ? base : `${base} −${choice.percent} %`
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function normalizeReferralCode(raw: string) {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
}

function digits(phone: string | null | undefined) {
  const d = (phone ?? '').replace(/\D/g, '')
  // Ignore l’indicatif du Sénégal pour comparer 77… et +221 77…
  return d.startsWith('221') && d.length > 9 ? d.slice(3) : d
}

/** Location confirmée dont la période est finie (même logique que le statut « Terminée »). */
function completedRentalsQuery(clientId: number, today: string) {
  return db
    .from('rentals')
    .where('client_id', clientId)
    .whereNotIn('status', ['Annulée', 'En attente'])
    .whereRaw('GREATEST(end_date, start_date + 1) <= ?::date', [today])
}

export default class LoyaltyService {
  async options(agencyId: number) {
    const settings = await Setting.current(agencyId)
    return normalizeLoyaltyOptions(settings.loyaltyOptions)
  }

  async context(account: ClientAccount, agencyId: number): Promise<DiscountContext> {
    const today = DateTime.now().toISODate()!
    const clientId = account.clientId

    const [atAgency] = await completedRentalsQuery(clientId, today)
      .where('agency_id', agencyId)
      .count('* as total')
    const completedAtAgency = Number(atAgency?.total ?? 0)

    let welcomeAvailable = false
    if (account.referredByAccountId) {
      const [anyCompleted] = await completedRentalsQuery(clientId, today).count('* as total')
      const [welcomeUsed] = await db
        .from('rentals')
        .where('client_id', clientId)
        .where('discount_kind', 'referral_welcome')
        .whereNot('status', 'Annulée')
        .count('* as total')
      welcomeAvailable =
        Number(anyCompleted?.total ?? 0) === 0 && Number(welcomeUsed?.total ?? 0) === 0
    }

    const { available } = await this.rewards(account)
    return { completedAtAgency, welcomeAvailable, rewardsAvailable: available }
  }

  /**
   * Bons du parrain : un par filleul qui a terminé au moins une location,
   * moins ceux déjà utilisés (une réservation annulée rend le bon).
   */
  async rewards(account: ClientAccount) {
    const today = DateTime.now().toISODate()!
    const referees = await ClientAccount.query()
      .where('referredByAccountId', account.id)
      .select('id', 'clientId')
    let earned = 0
    for (const referee of referees) {
      const [row] = await completedRentalsQuery(referee.clientId, today).count('* as total')
      if (Number(row?.total ?? 0) > 0) earned++
    }
    const [usedRow] = await db
      .from('rentals')
      .where('client_id', account.clientId)
      .where('discount_kind', 'referral_reward')
      .whereNot('status', 'Annulée')
      .count('* as total')
    const used = Number(usedRow?.total ?? 0)
    return { referred: referees.length, earned, used, available: Math.max(0, earned - used) }
  }

  /** Remise applicable à une réservation marketplace (null si aucune). */
  async quote(
    account: ClientAccount,
    input: { agencyId: number; dailyPrice: number; days: number; commissionPerDay: number }
  ): Promise<DiscountQuote | null> {
    const options = await this.options(input.agencyId)
    if (!options.enabled) return null
    const choice = pickDiscount(options, await this.context(account, input.agencyId))
    if (!choice) return null
    const amount = discountAmount({ ...input, percent: choice.percent })
    if (amount <= 0) return null
    return { ...choice, amount, label: discountLabel(choice, input, amount) }
  }

  /** Code de parrainage du compte, créé à la première demande. */
  async ensureCode(account: ClientAccount) {
    if (account.referralCode) return account.referralCode
    for (let attempt = 0; attempt < 8; attempt++) {
      let code = ''
      for (let i = 0; i < 6; i++) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]
      const taken = await ClientAccount.query().where('referralCode', code).first()
      if (taken) continue
      account.referralCode = code
      await account.save()
      return code
    }
    throw new Exception('Impossible de créer un code de parrainage. Réessayez.', {
      status: 500,
      code: 'E_REFERRAL_CODE',
    })
  }

  async summary(account: ClientAccount) {
    const code = await this.ensureCode(account)
    const rewards = await this.rewards(account)
    let referredBy: string | null = null
    if (account.referredByAccountId) {
      const sponsor = await ClientAccount.find(account.referredByAccountId)
      referredBy = sponsor?.fullName?.split(' ')[0] ?? null
    }
    const context = account.referredByAccountId
      ? await this.context(account, 0)
      : { welcomeAvailable: false }
    return {
      code,
      referred: rewards.referred,
      rewardsEarned: rewards.earned,
      rewardsAvailable: rewards.available,
      referredBy,
      welcomeAvailable: context.welcomeAvailable,
      canClaim: !account.referredByAccountId && (await this.#hasNoBooking(account)),
    }
  }

  async #hasNoBooking(account: ClientAccount) {
    const [row] = await db
      .from('rentals')
      .where('client_id', account.clientId)
      .whereNot('status', 'Annulée')
      .count('* as total')
    return Number(row?.total ?? 0) === 0
  }

  /** Rattache le compte à un parrain. Refuse l’auto-parrainage et les comptes qui ont déjà loué. */
  async claim(account: ClientAccount, rawCode: string) {
    const code = normalizeReferralCode(rawCode)
    const fail = (message: string, errorCode: string) =>
      new Exception(message, { status: 422, code: errorCode })

    if (!code) throw fail('Code de parrainage invalide.', 'E_REFERRAL_INVALID')
    if (account.referredByAccountId) {
      throw fail('Vous avez déjà un parrain.', 'E_REFERRAL_ALREADY')
    }
    const sponsor = await ClientAccount.query().where('referralCode', code).first()
    if (!sponsor || sponsor.status !== 'active') {
      throw fail('Ce code de parrainage n’existe pas.', 'E_REFERRAL_INVALID')
    }
    if (sponsor.id === account.id || sponsor.referredByAccountId === account.id) {
      throw fail('Vous ne pouvez pas utiliser ce code.', 'E_REFERRAL_SELF')
    }
    const [mine, theirs] = await Promise.all([
      Client.find(account.clientId),
      Client.find(sponsor.clientId),
    ])
    const sameEmail = account.email.toLowerCase() === sponsor.email.toLowerCase()
    const myPhone = digits(mine?.phone ?? account.phone)
    const theirPhone = digits(theirs?.phone ?? sponsor.phone)
    const samePhone = myPhone.length >= 7 && myPhone === theirPhone
    if (sameEmail || samePhone || account.clientId === sponsor.clientId) {
      throw fail('Vous ne pouvez pas utiliser ce code.', 'E_REFERRAL_SELF')
    }
    if (!(await this.#hasNoBooking(account))) {
      throw fail(
        'Le parrainage est réservé aux nouveaux clients, avant leur première réservation.',
        'E_REFERRAL_NOT_NEW'
      )
    }

    account.referredByAccountId = sponsor.id
    account.referredAt = DateTime.now()
    await account.save()
    return { sponsorName: sponsor.fullName?.split(' ')[0] ?? null }
  }
}
