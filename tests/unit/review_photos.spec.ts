import { test } from '@japa/runner'
import type { MultipartFile } from '@adonisjs/bodyparser/types'
import { reviewAuthorName, validateReviewPhotos } from '#services/review_photo_service'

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
