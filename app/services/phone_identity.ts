/**
 * Comptes créés par connexion téléphone (code SMS) sur le site.
 * Better Auth exige une adresse : le site leur donne une adresse technique
 * sur un domaine réservé (.invalid), où aucun e-mail ne peut arriver.
 * Elle ne doit jamais apparaître dans la fiche client vue par les agences.
 */
export const PHONE_ALIAS_DOMAIN = 'tel.mobiprofil.invalid'

export function isPhoneAlias(email: string | null | undefined) {
  return Boolean(email && email.trim().toLowerCase().endsWith(`@${PHONE_ALIAS_DOMAIN}`))
}

/** Mobile sénégalais (9 chiffres commençant par 7) au format +2217XXXXXXXX, sinon null. */
export function normalizeSenegalPhone(input: string | null | undefined): string | null {
  let digits = (input ?? '').replace(/\D/g, '')
  if (digits.startsWith('00221')) digits = digits.slice(5)
  else if (digits.startsWith('221') && digits.length === 12) digits = digits.slice(3)
  return /^7\d{8}$/.test(digits) ? `+221${digits}` : null
}

/** Ce que la synchronisation écrit et cherche, selon que le compte est e-mail ou téléphone. */
export function authIdentity(payload: { email: string; phone?: string | null }) {
  const accountEmail = payload.email.trim().toLowerCase()
  const phone = payload.phone?.trim() || null
  if (isPhoneAlias(accountEmail)) {
    return { accountEmail, clientEmail: null, matchEmail: null, phone, defaultName: phone ?? 'Client mobiprofil' }
  }
  return { accountEmail, clientEmail: accountEmail, matchEmail: accountEmail, phone, defaultName: accountEmail.split('@')[0] }
}
