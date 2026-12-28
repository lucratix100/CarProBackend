import { Exception } from '@adonisjs/core/exceptions'
import { isInSenegal } from '#services/address_search_service'

export type DeliveryKind = 'airport' | 'hotel' | 'zone'
export type DeliveryPlace = { id: string; name: string; kind: DeliveryKind; price: number }
export type DeliveryOptions = {
  places: DeliveryPlace[]
  /** Remise à une adresse libre donnée par le client. */
  customAddress: { enabled: boolean; price: number }
}
/** Choix du client : à l’agence, une adresse libre, ou l’id d’un lieu de l’agence. */
export type DeliveryChoice = {
  place?: string | null
  details?: string | null
  /** Point GPS choisi (suggestion d’adresse ou position du téléphone). */
  lat?: number | null
  lng?: number | null
}
export type ResolvedLeg = {
  place: string | null
  details: string | null
  fee: number
  lat: number | null
  lng: number | null
}

export const AGENCY_PLACE = 'agency'
export const CUSTOM_PLACE = 'custom'
export const MAX_DELIVERY_PLACES = 20
export const EMPTY_DELIVERY_OPTIONS: DeliveryOptions = {
  places: [],
  customAddress: { enabled: false, price: 0 },
}

const KINDS: DeliveryKind[] = ['airport', 'hotel', 'zone']
const KIND_LABEL: Record<DeliveryKind, string> = {
  airport: 'Aéroport',
  hotel: 'Hôtel',
  zone: 'Zone',
}

function price(value: unknown) {
  const n = Math.round(Number(value))
  return Number.isFinite(n) ? Math.min(1_000_000, Math.max(0, n)) : 0
}

function slug(name: string, taken: Set<string>) {
  const base =
    name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'lieu'
  let id = base
  for (let i = 2; taken.has(id) || id === AGENCY_PLACE || id === CUSTOM_PLACE; i++)
    id = `${base}-${i}`
  taken.add(id)
  return id
}

/** Relit des options stockées ou saisies ; ignore ce qui est mal formé. */
export function normalizeDeliveryOptions(raw: unknown): DeliveryOptions {
  if (!raw || typeof raw !== 'object') return structuredClone(EMPTY_DELIVERY_OPTIONS)
  const input = raw as Record<string, any>
  const taken = new Set<string>()
  const places: DeliveryPlace[] = []
  for (const item of Array.isArray(input.places) ? input.places : []) {
    if (!item || typeof item !== 'object') continue
    const name = typeof item.name === 'string' ? item.name.trim().slice(0, 80) : ''
    if (!name) continue
    const kind: DeliveryKind = KINDS.includes(item.kind) ? item.kind : 'zone'
    const wanted = typeof item.id === 'string' ? item.id.trim() : ''
    const id =
      wanted &&
      /^[a-z0-9-]{1,48}$/.test(wanted) &&
      !taken.has(wanted) &&
      wanted !== AGENCY_PLACE &&
      wanted !== CUSTOM_PLACE
        ? (taken.add(wanted), wanted)
        : slug(name, taken)
    places.push({ id, name, kind, price: price(item.price) })
    if (places.length >= MAX_DELIVERY_PLACES) break
  }
  const custom =
    input.customAddress && typeof input.customAddress === 'object' ? input.customAddress : {}
  return {
    places,
    customAddress: { enabled: custom.enabled === true, price: price(custom.price) },
  }
}

export function hasDeliveryOptions(options: DeliveryOptions) {
  return options.places.length > 0 || options.customAddress.enabled
}

export function deliveryKindLabel(kind: DeliveryKind) {
  return KIND_LABEL[kind]
}

/** Résout un trajet (remise ou retour) : lieu figé, précision, frais. */
export function resolveDeliveryLeg(
  options: DeliveryOptions,
  choice: DeliveryChoice | undefined
): ResolvedLeg {
  const place = choice?.place?.trim() || AGENCY_PLACE
  const hasPoint =
    choice?.lat !== undefined &&
    choice?.lat !== null &&
    choice?.lng !== undefined &&
    choice?.lng !== null &&
    isInSenegal(Number(choice.lat), Number(choice.lng))
  const lat = hasPoint ? Number(choice!.lat) : null
  const lng = hasPoint ? Number(choice!.lng) : null
  const details = choice?.details?.trim().slice(0, 200) || (hasPoint ? 'Position GPS' : null)
  if (place === AGENCY_PLACE) return { place: null, details: null, fee: 0, lat: null, lng: null }
  if (place === CUSTOM_PLACE) {
    if (!options.customAddress.enabled) {
      throw new Exception('Cette agence ne livre pas à une adresse libre.', {
        status: 422,
        code: 'E_DELIVERY_UNAVAILABLE',
      })
    }
    if (!details) {
      throw new Exception('Indiquez l’adresse de livraison.', {
        status: 422,
        code: 'E_DELIVERY_DETAILS',
      })
    }
    return { place: 'Adresse du client', details, fee: options.customAddress.price, lat, lng }
  }
  const found = options.places.find((p) => p.id === place)
  if (!found) {
    throw new Exception('Ce lieu de livraison n’est plus proposé par l’agence.', {
      status: 422,
      code: 'E_DELIVERY_UNAVAILABLE',
    })
  }
  return { place: found.name, details, fee: found.price, lat, lng }
}

/** Remise et retour : frais total et champs à enregistrer sur la location. */
export function resolveDelivery(
  options: DeliveryOptions,
  pickup: DeliveryChoice | undefined,
  dropoff: DeliveryChoice | undefined
) {
  const out = resolveDeliveryLeg(options, pickup)
  const back = resolveDeliveryLeg(options, dropoff)
  return {
    deliveryFee: out.fee + back.fee,
    pickupFee: out.fee,
    returnFee: back.fee,
    pickupPlace: out.place,
    pickupDetails: out.details,
    pickupLat: out.lat,
    pickupLng: out.lng,
    returnPlace: back.place,
    returnDetails: back.details,
    returnLat: back.lat,
    returnLng: back.lng,
  }
}
