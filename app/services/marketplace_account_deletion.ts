/**
 * Valeurs qui remplacent les données personnelles d'un compte client supprimé
 * par son titulaire. L'e-mail reste unique (contrainte SQL) et libère l'adresse :
 * une nouvelle connexion avec la même adresse crée un compte neuf.
 * La fiche `Client` des agences n'est pas touchée (contrats passés).
 */
export function anonymizedAccountValues(accountId: number) {
  return {
    email: `supprime-${accountId}@deleted.invalid`,
    phone: null,
    fullName: null,
    betterAuthUserId: null,
    googleId: null,
    password: null,
    status: 'deleted' as const,
  }
}

/**
 * La fiche `Client` reste aux agences (réservations, contrats), mais perd l'e-mail :
 * sinon une reconnexion avec la même adresse la retrouverait (`findMatch`) et
 * l'ancien historique réapparaîtrait sur le compte neuf.
 */
export function detachedClientValues() {
  return { email: null }
}
