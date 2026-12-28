/**
 * Recherche d’adresses au Sénégal via Photon (OpenStreetMap), sans clé ni compte.
 * Les réponses sont gardées en mémoire pour ménager le service public.
 */

export type AddressSuggestion = {
  /** Nom principal : lieu, rue, quartier. */
  label: string
  /** Complément : quartier, ville, région. */
  detail: string | null
  lat: number
  lng: number
  kind: string | null
}

/** Cadre du Sénégal (lon min, lat min, lon max, lat max). */
export const SENEGAL_BBOX = { minLng: -17.6, minLat: 12.3, maxLng: -11.3, maxLat: 16.7 } as const
const PHOTON_URL = 'https://photon.komoot.io'
const TIMEOUT_MS = 5000
const CACHE_TTL_MS = 24 * 60 * 60 * 1000
const CACHE_MAX = 1000

export function isInSenegal(lat: number, lng: number) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= SENEGAL_BBOX.minLat &&
    lat <= SENEGAL_BBOX.maxLat &&
    lng >= SENEGAL_BBOX.minLng &&
    lng <= SENEGAL_BBOX.maxLng
  )
}

/** Lien Google Maps vers un point, lisible sur n’importe quel téléphone. */
export function mapsLink(lat: number, lng: number) {
  return `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`
}

type PhotonFeature = {
  geometry?: { coordinates?: [number, number] }
  properties?: Record<string, string | undefined>
}

/** Transforme une réponse Photon en suggestions sénégalaises, sans doublons. */
export function toSuggestions(features: PhotonFeature[], limit = 6): AddressSuggestion[] {
  const out: AddressSuggestion[] = []
  const seen = new Set<string>()
  for (const feature of features) {
    const p = feature.properties ?? {}
    const [lng, lat] = feature.geometry?.coordinates ?? []
    if (p.countrycode && p.countrycode.toUpperCase() !== 'SN') continue
    if (!isInSenegal(Number(lat), Number(lng))) continue
    const street = [p.housenumber, p.street].filter(Boolean).join(' ')
    const label = p.name || street || p.district || p.locality || p.city
    if (!label) continue
    const detailParts = [
      p.name && street ? street : null,
      p.district && p.district !== label ? p.district : null,
      p.locality && p.locality !== label ? p.locality : null,
      p.city && p.city !== label ? p.city : null,
      p.state && p.state !== p.city ? p.state : null,
    ].filter((part, i, all): part is string => Boolean(part) && all.indexOf(part) === i)
    const detail = detailParts.join(', ') || null
    const key = `${label}|${detail}`.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push({ label, detail, lat: Number(lat), lng: Number(lng), kind: p.osm_value ?? null })
    if (out.length >= limit) break
  }
  return out
}

export default class AddressSearchService {
  static #cache = new Map<string, { at: number; value: AddressSuggestion[] }>()

  #cached(key: string) {
    const hit = AddressSearchService.#cache.get(key)
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.value
    return null
  }

  #store(key: string, value: AddressSuggestion[]) {
    const cache = AddressSearchService.#cache
    if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!)
    cache.set(key, { at: Date.now(), value })
  }

  async #photon(path: string, params: Record<string, string>): Promise<PhotonFeature[]> {
    const url = `${PHOTON_URL}${path}?${new URLSearchParams(params)}`
    const res = await fetch(url, {
      headers: { 'User-Agent': 'mobiprofil-api', 'Accept': 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!res.ok) throw new Error(`Photon ${res.status}`)
    const body = (await res.json()) as { features?: PhotonFeature[] }
    return body.features ?? []
  }

  /** Suggestions pour un texte saisi ; liste vide si le service ne répond pas. */
  async search(query: string): Promise<{ results: AddressSuggestion[]; available: boolean }> {
    const q = query.trim().replace(/\s+/g, ' ').slice(0, 100)
    if (q.length < 3) return { results: [], available: true }
    const key = `s:${q.toLowerCase()}`
    const hit = this.#cached(key)
    if (hit) return { results: hit, available: true }
    try {
      const b = SENEGAL_BBOX
      const features = await this.#photon('/api/', {
        q,
        limit: '12',
        lang: 'fr',
        bbox: `${b.minLng},${b.minLat},${b.maxLng},${b.maxLat}`,
      })
      const results = toSuggestions(features)
      this.#store(key, results)
      return { results, available: true }
    } catch {
      return { results: [], available: false }
    }
  }

  /** Nom lisible d’une position GPS (quartier, rue). */
  async reverse(lat: number, lng: number): Promise<AddressSuggestion | null> {
    if (!isInSenegal(lat, lng)) return null
    // Arrondi à ~10 m : la même position ne redemande pas le service.
    const key = `r:${lat.toFixed(4)},${lng.toFixed(4)}`
    const hit = this.#cached(key)
    if (hit) return hit[0] ? { ...hit[0], lat, lng } : null
    try {
      const features = await this.#photon('/reverse', {
        lat: String(lat),
        lon: String(lng),
        lang: 'fr',
        limit: '1',
      })
      const results = toSuggestions(features, 1)
      this.#store(key, results)
      return results[0] ? { ...results[0], lat, lng } : null
    } catch {
      return null
    }
  }
}
