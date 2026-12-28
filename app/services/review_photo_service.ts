import { mkdir, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import app from '@adonisjs/core/services/app'
import { Exception } from '@adonisjs/core/exceptions'
import type { MultipartFile } from '@adonisjs/bodyparser/types'
import { INCOMING_IMAGE_BYTES, INCOMING_IMAGE_LABEL } from '#services/image_compress_service'
import { loadSharp } from '#services/sharp_loader'

export const MAX_REVIEW_PHOTOS = 4
export const REVIEW_PHOTO_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif']
const STORAGE = 'storage/uploads/reviews'

/** Vérifie les photos envoyées avec un avis, avant de créer quoi que ce soit. */
export function validateReviewPhotos(files: MultipartFile[]) {
  if (files.length > MAX_REVIEW_PHOTOS) {
    throw new Exception(`${MAX_REVIEW_PHOTOS} photos au maximum par avis.`, {
      status: 422,
      code: 'E_REVIEW_TOO_MANY_PHOTOS',
    })
  }
  for (const file of files) {
    // La taille et le format sont fixés par request.files() : ici, on lit le résultat.
    if (!file.isValid || !file.tmpPath) {
      const tooBig = (file.size ?? 0) > INCOMING_IMAGE_BYTES
      throw new Exception(
        tooBig
          ? `Une photo dépasse ${INCOMING_IMAGE_LABEL}. Choisissez une image plus légère.`
          : 'Photo refusée : formats acceptés JPG, PNG, WEBP ou HEIC.',
        { status: 422, code: 'E_REVIEW_PHOTO_INVALID' }
      )
    }
  }
  return files
}

/** Poids visé pour une photo d’avis stockée : rapide à charger sur mobile. */
export const REVIEW_PHOTO_TARGET_BYTES = 200 * 1024
/** Essais successifs (largeur max, qualité JPEG) jusqu’à passer sous le poids visé. */
const COMPRESSION_STEPS: Array<[number, number]> = [
  [1280, 72],
  [1280, 62],
  [1080, 60],
  [960, 55],
  [800, 50],
]

/**
 * Réencode la photo en JPEG compressé (1280 px max, 200 Ko visés). Sharp
 * retire les métadonnées (position GPS du téléphone, modèle…) : rien de
 * privé n’est republié.
 */
export async function compressReviewPhoto(sourcePath: string) {
  const sharp = await loadSharp()
  let output: Buffer | null = null
  for (const [width, quality] of COMPRESSION_STEPS) {
    output = await sharp(sourcePath, { failOn: 'none' })
      .rotate()
      .resize({ width, height: width, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality, mozjpeg: true })
      .toBuffer()
    if (output.length <= REVIEW_PHOTO_TARGET_BYTES) break
  }
  return output!
}

export async function storeReviewPhoto(file: MultipartFile, reviewId: number, position: number) {
  const dir = app.makePath(STORAGE)
  await mkdir(dir, { recursive: true })
  const fileName = `review-${reviewId}-${position}-${Date.now()}.jpg`
  const destination = join(dir, fileName)
  try {
    await writeFile(destination, await compressReviewPhoto(file.tmpPath!))
  } catch {
    await unlink(destination).catch(() => {})
    throw new Exception('Impossible d’enregistrer une des photos.', {
      status: 422,
      code: 'E_REVIEW_PHOTO_FAILED',
    })
  }
  return `${STORAGE}/${fileName}`
}

export async function removeReviewPhotoFile(relativePath: string) {
  await unlink(app.makePath(relativePath)).catch(() => {})
}

/** « Awa Diop » → « Awa D. » : un prénom et une initiale, jamais le nom complet. */
export function reviewAuthorName(fullName: string | null | undefined) {
  const parts = (fullName || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'Client mobiprofil'
  const first = parts[0].charAt(0).toUpperCase() + parts[0].slice(1).toLowerCase()
  const last = parts.length > 1 ? ` ${parts[parts.length - 1].charAt(0).toUpperCase()}.` : ''
  return `${first}${last}`
}
