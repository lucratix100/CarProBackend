import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import { reviewInvitationStep } from '#services/marketplace_review_invite_service'

const now = DateTime.fromISO('2026-12-20T10:00:00')

function rental(overrides: Partial<Parameters<typeof reviewInvitationStep>[0]> = {}) {
  return {
    source: 'marketplace',
    status: 'Terminée',
    endDate: DateTime.fromISO('2026-12-19'),
    reviewInvitedAt: null,
    reviewRemindedAt: null,
    ...overrides,
  }
}

test.group('Invitation à noter une location', () => {
  test('invite une location marketplace qui vient de se terminer', ({ assert }) => {
    assert.equal(reviewInvitationStep(rental(), now), 'invite')
  })

  test('ignore les locations non terminées ou hors marketplace', ({ assert }) => {
    assert.isNull(reviewInvitationStep(rental({ status: 'En cours' }), now))
    assert.isNull(reviewInvitationStep(rental({ source: 'agency' }), now))
  })

  test('n’invite pas pour une location finie depuis plus de 30 jours', ({ assert }) => {
    assert.isNull(reviewInvitationStep(rental({ endDate: DateTime.fromISO('2026-11-10') }), now))
    assert.equal(reviewInvitationStep(rental({ endDate: DateTime.fromISO('2026-11-20') }), now), 'invite')
  })

  test('un seul rappel, 3 jours après l’invitation', ({ assert }) => {
    const invited2DaysAgo = rental({ reviewInvitedAt: now.minus({ days: 2 }) })
    const invited3DaysAgo = rental({ reviewInvitedAt: now.minus({ days: 3 }) })
    assert.isNull(reviewInvitationStep(invited2DaysAgo, now))
    assert.equal(reviewInvitationStep(invited3DaysAgo, now), 'remind')
    assert.isNull(
      reviewInvitationStep(rental({ reviewInvitedAt: now.minus({ days: 9 }), reviewRemindedAt: now.minus({ days: 6 }) }), now)
    )
  })
})
