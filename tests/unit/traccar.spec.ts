import { test } from '@japa/runner'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import TraccarService, {
  isGpsEnabled,
  mapTracking,
  normalizeDeviceId,
} from '#services/traccar_service'
import { gpsPositionFor } from '#services/gps_position'
import { canTrack, type GpsAccessInput } from '#services/gps_access'

const on = { enabled: true, url: 'https://gps.test', token: 'jeton' }

test.group('Suivi GPS Traccar', () => {
  test('désactivé par défaut ou sans URL / jeton', ({ assert }) => {
    assert.isFalse(isGpsEnabled({ enabled: false, url: 'https://gps.test', token: 'x' }))
    assert.isFalse(isGpsEnabled({ enabled: true, url: null, token: 'x' }))
    assert.isFalse(isGpsEnabled({ enabled: true, url: 'https://gps.test', token: null }))
    assert.isTrue(isGpsEnabled(on))
  })

  test('identifiant du traceur sans espaces, vide → null', ({ assert }) => {
    assert.equal(normalizeDeviceId(' 3569 3803 1234 567 '), '356938031234567')
    assert.isNull(normalizeDeviceId('   '))
    assert.isNull(normalizeDeviceId(null))
  })

  test('position Traccar convertie (nœuds → km/h, contact)', ({ assert }) => {
    const t = mapTracking(
      { id: 1, uniqueId: 'A1', status: 'online', lastUpdate: '2027-01-01T10:00:00Z' },
      {
        latitude: 14.6928,
        longitude: -17.4467,
        speed: 27,
        course: 93.6,
        fixTime: '2027-01-01T09:59:58Z',
        attributes: { ignition: true },
      }
    )
    assert.deepEqual(t, {
      status: 'online',
      lastUpdate: '2027-01-01T10:00:00Z',
      position: {
        latitude: 14.6928,
        longitude: -17.4467,
        speedKmh: 50,
        course: 94,
        fixedAt: '2027-01-01T09:59:58Z',
        address: null,
        ignition: true,
      },
    })
  })

  test('traceur sans position et statut inconnu', ({ assert }) => {
    const t = mapTracking({ id: 1, uniqueId: 'A1', status: 'weird' }, null)
    assert.deepEqual(t, { status: 'unknown', lastUpdate: null, position: null })
  })

  test('suivi désactivé : aucune requête, enabled false', async ({ assert }) => {
    const r = await gpsPositionFor(
      { id: 1, gpsDeviceId: 'A1' },
      new TraccarService({ enabled: false, url: null, token: null })
    )
    assert.deepEqual(r, { enabled: false, linked: false, tracking: null, error: null })
  })

  test('véhicule sans traceur : linked false', async ({ assert }) => {
    const r = await gpsPositionFor({ id: 1, gpsDeviceId: null }, new TraccarService(on))
    assert.deepEqual(r, { enabled: true, linked: false, tracking: null, error: null })
  })

  test('serveur GPS injoignable : erreur lisible, pas de plantage', async ({ assert }) => {
    const r = await gpsPositionFor(
      { id: 1, gpsDeviceId: 'A1' },
      new TraccarService({ enabled: true, url: 'http://127.0.0.1:9', token: 'x' })
    )
    assert.equal(r.error, 'Serveur GPS injoignable')
    assert.isTrue(r.linked)
    assert.isNull(r.tracking)
  })

  test('interroge Traccar avec le jeton et renvoie la dernière position', async ({ assert }) => {
    const seen: string[] = []
    const server = createServer((req, res) => {
      seen.push(`${req.headers.authorization} ${req.url}`)
      res.setHeader('content-type', 'application/json')
      if (req.url?.startsWith('/api/devices')) {
        res.end(
          JSON.stringify([{ id: 7, uniqueId: '356938031234567', status: 'online', positionId: 42 }])
        )
      } else {
        res.end(JSON.stringify([{ latitude: 14.7, longitude: -17.45, speed: 0, course: 0 }]))
      }
    })
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
    const { port } = server.address() as AddressInfo
    try {
      const r = await gpsPositionFor(
        { id: 3, gpsDeviceId: '356938031234567' },
        new TraccarService({ enabled: true, url: `http://127.0.0.1:${port}`, token: 'jeton' })
      )
      assert.deepEqual(seen, [
        'Bearer jeton /api/devices?uniqueId=356938031234567',
        'Bearer jeton /api/positions?id=42',
      ])
      assert.equal(r.tracking?.status, 'online')
      assert.equal(r.tracking?.position?.latitude, 14.7)
      assert.isNull(r.error)
    } finally {
      server.close()
    }
  })
})

test.group('Suivi GPS : accès en cascade', () => {
  const open: GpsAccessInput = {
    platform: true,
    role: 'owner',
    agencyGpsEnabled: true,
    ownerGpsAccess: true,
    ownerActive: true,
  }

  test('serveur GPS non configuré : fermé pour tout le monde, super admin compris', ({
    assert,
  }) => {
    for (const role of ['super_admin', 'admin', 'staff', 'owner'] as const) {
      assert.isFalse(canTrack({ ...open, platform: false, role }))
    }
  })

  test('super admin : toujours ouvert dès que la plateforme est configurée', ({ assert }) => {
    assert.isTrue(canTrack({ ...open, role: 'super_admin', agencyGpsEnabled: false }))
  })

  test('agence bloquée par le super admin : fermé pour l’agence et ses propriétaires', ({
    assert,
  }) => {
    for (const role of ['admin', 'staff', 'owner'] as const) {
      assert.isFalse(canTrack({ ...open, role, agencyGpsEnabled: false }))
    }
  })

  test('agence ouverte : l’équipe suit la flotte sans réglage propriétaire', ({ assert }) => {
    assert.isTrue(canTrack({ ...open, role: 'admin', ownerGpsAccess: false }))
    assert.isTrue(canTrack({ ...open, role: 'staff', ownerGpsAccess: false }))
  })

  test('propriétaire : seulement si l’agence lui a ouvert l’accès et que son compte est actif', ({
    assert,
  }) => {
    assert.isTrue(canTrack(open))
    assert.isFalse(canTrack({ ...open, ownerGpsAccess: false }))
    assert.isFalse(canTrack({ ...open, ownerActive: false }))
  })
})
