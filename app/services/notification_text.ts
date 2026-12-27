import { DateTime } from 'luxon'

/**
 * Mise en forme des dates dans les notifications envoyées aux propriétaires
 * (« 9 sept. 2026 » plutôt que « 2026-09-09 »).
 */
function parse(iso: string) {
  return DateTime.fromISO(iso).setLocale('fr')
}

export function formatDay(iso: string) {
  return parse(iso).toFormat('d LLL yyyy')
}

export function formatPeriod(startIso: string, endIso: string) {
  const start = parse(startIso)
  const end = parse(endIso)
  if (start.year !== end.year) return `du ${formatDay(startIso)} au ${formatDay(endIso)}`
  if (start.month !== end.month) {
    return `du ${start.toFormat('d LLL')} au ${end.toFormat('d LLL yyyy')}`
  }
  return `du ${start.toFormat('d')} au ${end.toFormat('d LLL yyyy')}`
}
