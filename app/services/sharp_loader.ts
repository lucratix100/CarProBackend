import type SharpModule from 'sharp'

export type Sharp = typeof SharpModule

/**
 * Charge sharp au premier traitement d'image, pas au démarrage des contrôleurs.
 * Si sa partie native (libvips) manque sur le serveur, seuls les envois d'images
 * échouent : les pages véhicules, clients, locations… continuent de répondre.
 * Un échec n'est pas mémorisé : l'appel suivant réessaie.
 */
export function createSharpLoader(importer: () => Promise<Sharp>) {
  let pending: Promise<Sharp> | null = null
  return function load(): Promise<Sharp> {
    if (!pending) {
      pending = importer().catch((error) => {
        pending = null
        throw error
      })
    }
    return pending
  }
}

export const loadSharp = createSharpLoader(async () => {
  const module = await import('sharp')
  return module.default
})
