import { test } from '@japa/runner'

test.group('booking identity', () => {
  test('la réservation accepte le nom complet du client', async ({ assert }) => {
    const { marketplaceBookingValidator } = await import('#validators/rental')
    const data = await marketplaceBookingValidator.validate({
      vehicleId: 1,
      startDate: '2027-01-10',
      endDate: '2027-01-12',
      fullName: '  Awa Diop ',
    })
    assert.equal(data.fullName, 'Awa Diop')
  })
})
