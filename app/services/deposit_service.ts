import type Setting from '#models/setting'

/**
 * Règle de caution d’un véhicule :
 * - caution propre au véhicule si elle est renseignée ;
 * - sinon la règle de l’agence : montant fixe, ou pourcentage du total de la
 *   location avec un minimum.
 */
export type DepositRule =
  | { mode: 'fixed'; amount: number; source: 'vehicle' | 'agency' }
  | { mode: 'percent'; percent: number; minimum: number; source: 'agency' }

const positive = (value: unknown) => {
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? n : 0
}

export function depositRule(
  vehicle: { depositAmount?: number | null } | null | undefined,
  settings:
    | Pick<Setting, 'depositMode' | 'depositAmount' | 'depositPercent' | 'depositMinimum'>
    | null
    | undefined
): DepositRule | null {
  const own = positive(vehicle?.depositAmount)
  if (own) return { mode: 'fixed', amount: Math.round(own), source: 'vehicle' }
  if (!settings) return null

  if (settings.depositMode === 'percent') {
    const percent = positive(settings.depositPercent)
    if (!percent) return null
    return {
      mode: 'percent',
      percent,
      minimum: Math.round(positive(settings.depositMinimum)),
      source: 'agency',
    }
  }

  const amount = positive(settings.depositAmount)
  return amount ? { mode: 'fixed', amount: Math.round(amount), source: 'agency' } : null
}

/** Montant de caution pour une location d’un total donné (FCFA). */
export function depositFor(rule: DepositRule | null, rentalTotal: number): number | null {
  if (!rule) return null
  if (rule.mode === 'fixed') return rule.amount
  const fromPercent = Math.round((positive(rentalTotal) * rule.percent) / 100)
  return Math.max(fromPercent, rule.minimum)
}
