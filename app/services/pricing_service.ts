import { DateTime } from 'luxon'
import { daysBetween } from '#services/finance_service'

/**
 * Règles de prix d’une agence, appliquées à toute sa flotte.
 *
 * - Week-end : samedi et dimanche majorés de `weekendPercent` %.
 * - Hautes saisons : périodes datées (incluses) majorées de `percent` %.
 *   Si deux saisons se chevauchent, la plus forte s’applique.
 * - Week-end et saison s’additionnent le même jour (+15 % et +20 % → +35 %).
 * - Longue durée : la réduction du palier le plus haut atteint, sur le total.
 *
 * Seul le prix du véhicule varie ; le supplément chauffeur reste fixe.
 */
export type PricingSeason = { name: string; startDate: string; endDate: string; percent: number }
export type LongStayTier = { minDays: number; percent: number }
export type PricingRules = {
  weekendPercent: number
  seasons: PricingSeason[]
  longStay: LongStayTier[]
}

export type RentalQuote = {
  days: number
  baseDailyPrice: number
  chauffeurDailyPrice: number
  /** Total au prix de base, sans règle. */
  baseTotal: number
  weekendExtra: number
  seasonExtra: number
  longStayDiscount: number
  longStayPercent: number
  /** Saisons rencontrées sur la période (pour l’affichage). */
  seasons: string[]
  /** Prix par jour enregistré sur la location (moyenne arrondie, chauffeur inclus). */
  dailyPrice: number
  /** Total facturé = dailyPrice × days : identique partout (facture, propriétaire). */
  total: number
  hasRules: boolean
}

export const EMPTY_PRICING_RULES: PricingRules = { weekendPercent: 0, seasons: [], longStay: [] }

const ISO = /^\d{4}-\d{2}-\d{2}$/
const isDate = (v: unknown): v is string =>
  typeof v === 'string' && ISO.test(v) && DateTime.fromISO(v).isValid

function percent(value: unknown, min: number, max: number) {
  const n = Number(value)
  if (!Number.isFinite(n)) return 0
  return Math.min(max, Math.max(min, Math.round(n)))
}

/** Lit des règles venant de la base (JSON libre) sans jamais lever d’erreur. */
export function normalizePricingRules(raw: unknown): PricingRules {
  if (!raw || typeof raw !== 'object') return { ...EMPTY_PRICING_RULES }
  const value = raw as Record<string, unknown>
  const seasons = (Array.isArray(value.seasons) ? value.seasons : [])
    .map((s) => s as Record<string, unknown>)
    .filter((s) => isDate(s.startDate) && isDate(s.endDate) && s.endDate >= s.startDate)
    .map((s) => ({
      name:
        String(s.name ?? '')
          .trim()
          .slice(0, 60) || 'Haute saison',
      startDate: String(s.startDate),
      endDate: String(s.endDate),
      percent: percent(s.percent, 0, 200),
    }))
    .filter((s) => s.percent > 0)
  const longStay = (Array.isArray(value.longStay) ? value.longStay : [])
    .map((t) => t as Record<string, unknown>)
    .map((t) => ({ minDays: percent(t.minDays, 2, 365), percent: percent(t.percent, 0, 90) }))
    .filter((t) => t.percent > 0)
    .sort((a, b) => a.minDays - b.minDays)
  return { weekendPercent: percent(value.weekendPercent, 0, 200), seasons, longStay }
}

export function hasPricingRules(rules: PricingRules) {
  return rules.weekendPercent > 0 || rules.seasons.length > 0 || rules.longStay.length > 0
}

/**
 * Devis d’une location. Jours facturés : du départ inclus au retour exclu
 * (un aller-retour le même jour compte 1 jour), comme partout dans l’API.
 */
export function quoteRental(input: {
  baseDailyPrice: number
  chauffeurDailyPrice?: number | null
  startDate: string
  endDate: string
  rules?: PricingRules | null
}): RentalQuote {
  const rules = input.rules ?? EMPTY_PRICING_RULES
  const base = Math.max(0, Math.round(Number(input.baseDailyPrice) || 0))
  const chauffeur = Math.max(0, Math.round(Number(input.chauffeurDailyPrice) || 0))
  const days = daysBetween(input.startDate, input.endDate)
  const start = DateTime.fromISO(input.startDate)

  let weekendExtra = 0
  let seasonExtra = 0
  const seasonNames = new Set<string>()
  for (let i = 0; i < days; i += 1) {
    const day = start.plus({ days: i })
    const iso = day.toISODate()!
    // Luxon : 6 = samedi, 7 = dimanche.
    if (rules.weekendPercent > 0 && day.weekday >= 6) {
      weekendExtra += (base * rules.weekendPercent) / 100
    }
    let best: PricingSeason | null = null
    for (const season of rules.seasons) {
      if (
        iso >= season.startDate &&
        iso <= season.endDate &&
        (!best || season.percent > best.percent)
      ) {
        best = season
      }
    }
    if (best) {
      seasonExtra += (base * best.percent) / 100
      seasonNames.add(best.name)
    }
  }

  const baseTotal = base * days
  const vehicleTotal = baseTotal + weekendExtra + seasonExtra
  const tier = [...rules.longStay].reverse().find((t) => days >= t.minDays) ?? null
  const longStayPercent = tier?.percent ?? 0
  const longStayDiscount = (vehicleTotal * longStayPercent) / 100

  const exactTotal = vehicleTotal - longStayDiscount + chauffeur * days
  const dailyPrice = Math.max(0, Math.round(exactTotal / days))

  // Le détail affiché doit tomber juste sur le total facturé : l’écart d’arrondi
  // (moins d’un franc par jour) est porté par le dernier ajustement présent.
  const lines = {
    weekend: Math.round(weekendExtra),
    season: Math.round(seasonExtra),
    discount: Math.round(longStayDiscount),
  }
  const total = dailyPrice * days
  const gap = total - (baseTotal + chauffeur * days + lines.weekend + lines.season - lines.discount)
  if (lines.discount > 0) lines.discount -= gap
  else if (lines.season > 0) lines.season += gap
  else if (lines.weekend > 0) lines.weekend += gap

  return {
    days,
    baseDailyPrice: base,
    chauffeurDailyPrice: chauffeur,
    baseTotal,
    weekendExtra: lines.weekend,
    seasonExtra: lines.season,
    longStayDiscount: lines.discount,
    longStayPercent,
    seasons: [...seasonNames],
    dailyPrice,
    total,
    hasRules: hasPricingRules(rules),
  }
}

/** Devis pour un véhicule avec les règles de son agence. */
export async function quoteVehicle(
  vehicle: { agencyId: number; dailyPrice: number; chauffeurDailyPrice: number | null },
  startDate: string,
  endDate: string,
  withChauffeur = false
) {
  const { default: Setting } = await import('#models/setting')
  const settings = await Setting.current(vehicle.agencyId)
  return quoteRental({
    baseDailyPrice: Number(vehicle.dailyPrice || 0),
    chauffeurDailyPrice: withChauffeur ? Number(vehicle.chauffeurDailyPrice ?? 0) : 0,
    startDate,
    endDate,
    rules: normalizePricingRules(settings.pricingRules),
  })
}
