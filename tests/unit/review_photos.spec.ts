import { test } from '@japa/runner'
import type { MultipartFile } from '@adonisjs/bodyparser/types'
import {
  compressReviewPhoto,
  REVIEW_PHOTO_TARGET_BYTES,
  reviewAuthorName,
  validateReviewPhotos,
} from '#services/review_photo_service'

test.group('Avis : nom affiché et photos', () => {
  test('affiche un prénom et une initiale, jamais le nom complet', ({ assert }) => {
    assert.equal(reviewAuthorName('awa ndeye DIOP'), 'Awa D.')
    assert.equal(reviewAuthorName('Moussa'), 'Moussa')
    assert.equal(reviewAuthorName('  '), 'Client mobiprofil')
    assert.equal(reviewAuthorName(null), 'Client mobiprofil')
  })

  test('refuse plus de 4 photos avant tout enregistrement', ({ assert }) => {
    const file = {
      validate() {},
      isValid: true,
      tmpPath: '/tmp/x.jpg',
      size: 10,
    } as unknown as MultipartFile
    assert.lengthOf(validateReviewPhotos([file, file, file, file]), 4)
    assert.throws(
      () => validateReviewPhotos([file, file, file, file, file]),
      '4 photos au maximum par avis.'
    )
  })

  test('refuse un fichier invalide ou trop lourd', ({ assert }) => {
    const bad = {
      validate() {},
      isValid: false,
      tmpPath: '/tmp/x.exe',
      size: 10,
    } as unknown as MultipartFile
    assert.throws(() => validateReviewPhotos([bad]), /formats acceptés/)
    const big = {
      validate() {},
      isValid: false,
      tmpPath: '/tmp/x.jpg',
      size: 9 * 1024 * 1024,
    } as unknown as MultipartFile
    assert.throws(() => validateReviewPhotos([big]), /dépasse 4 Mo/)
  })
})

test.group('Avis : compression des photos', () => {
  test('une photo de téléphone de plusieurs Mo descend sous 200 Ko, sans métadonnées', async ({
    assert,
  }) => {
    const { default: sharp } = await import('sharp')
    const { writeFile, rm, mkdtemp } = await import('node:fs/promises')
    const { join } = await import('node:path')
    const { tmpdir } = await import('node:os')
    const dir = await mkdtemp(join(tmpdir(), 'avis-'))
    const source = join(dir, 'phone.jpg')
    // 4032 x 3024 avec du grain, qualité 95 : proche d'une photo de téléphone.
    const photo = await sharp({
      create: {
        width: 4032,
        height: 3024,
        channels: 3,
        background: '#808080',
        noise: { type: 'gaussian', mean: 128, sigma: 30 },
      },
    })
      .withExif({
        IFD0: { Make: 'TestPhone' },
        IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '14/1 41/1 0/1' },
      })
      .jpeg({ quality: 95 })
      .toBuffer()
    await writeFile(source, photo)
    try {
      const out = await compressReviewPhoto(source)
      const meta = await sharp(out).metadata()
      assert.isAbove(photo.length, 2 * 1024 * 1024)
      assert.isAtMost(out.length, REVIEW_PHOTO_TARGET_BYTES)
      assert.isAtMost(Math.max(meta.width!, meta.height!), 1280)
      assert.isUndefined(meta.exif)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  }).timeout(20000)
})
