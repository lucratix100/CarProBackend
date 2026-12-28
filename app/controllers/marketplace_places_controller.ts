import type { HttpContext } from '@adonisjs/core/http'
import vine from '@vinejs/vine'
import AddressSearchService, { isInSenegal, mapsLink } from '#services/address_search_service'

const searchValidator = vine.create({
  q: vine.string().trim().minLength(1).maxLength(100),
})

const reverseValidator = vine.create({
  lat: vine.number().min(-90).max(90),
  lng: vine.number().min(-180).max(180),
})

/** Adresses au Sénégal pour la livraison : suggestions et nom d’une position GPS. */
export default class MarketplacePlacesController {
  #service = new AddressSearchService()

  async search({ request }: HttpContext) {
    const { q } = await request.validateUsing(searchValidator)
    const { results, available } = await this.#service.search(q)
    return {
      available,
      results: results.map((r) => ({ ...r, mapUrl: mapsLink(r.lat, r.lng) })),
    }
  }

  async reverse({ request }: HttpContext) {
    const { lat, lng } = await request.validateUsing(reverseValidator)
    const place = await this.#service.reverse(lat, lng)
    return {
      inSenegal: isInSenegal(lat, lng),
      place: place ? { ...place, mapUrl: mapsLink(place.lat, place.lng) } : null,
      mapUrl: mapsLink(lat, lng),
    }
  }
}
