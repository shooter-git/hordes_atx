import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DoubleSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { avenue, inAvenue } from '../src/avenuePlan'
import { Batch } from '../src/mesh'
import { nuecesExterior } from '../src/nueces'
import { rioExterior } from '../src/rio'
import { Simulation } from '../src/sim'
import { city, down, pos } from './lavacaChecks'

const game = new Simulation(city.world, ['walker'], 'runner')
game.state.zombies = []

function geometry(id: string, exterior: typeof nuecesExterior, near: boolean) {
  const batch = new Batch()
  exterior(
    game.world.buildings.find((b) => b.id === id)!,
    batch,
    game.ground,
    near
  )
  const tree = new MeshBVH(batch.geo())
  return (u: number, v: number, y: number, d = down) =>
    tree.raycastFirst(new Ray(pos(u, v, y), d), DoubleSide)
}

function check(actual: number | undefined, target: number, epsilon: number, label: string) {
  assert.ok(
    actual !== undefined && Math.abs(actual - target) < epsilon,
    label + ' expected ' + target + ', got ' + actual
  )
}

// Use the real movement loop. Walk through the opening, around either side
// of the fountain, up the rear steps and back out through the street arch.
test('Posada has a continuous street to courtyard walk in both directions', () => {
  const p = game.state.players.walker
  const meshes = [false, true].map((near) => geometry('503676', nuecesExterior, near))
  const walk = (U: number, V: number) => {
    const [a, b] = avenue(U, V)
    for (let i = 0; i < 580; i++) {
      const [u, v] = inAvenue(p.x, p.z)
      const label = 'walk ' + u.toFixed(2) + ',' + v.toFixed(2)
      const h = game.ground(p.x, p.z)
      // Descent can be airborne by a single riser between ticks.
      check(p.y, h, v > 724.5 || v < 682.5 ? 0.16 : 0.07, label)
      assert.equal(p.inside, '', label)
      assert.equal(game.solid(p.x, p.y + 1.6, p.z), false, label)
      if (v > 682.6)
        for (const mesh of meshes) {
          const y = mesh(u, v, h + 1.6)?.point.y
          check(y, h, v > 724.54 ? 0.17 : 0.09, label + ' paving')
        }
      if (Math.hypot(a - p.x, b - p.z) < 0.08) return
      const yaw = Math.atan2(a - p.x, p.z - b)
      game.step({ walker: { forward: 1, yaw } })
      check(game.ground(p.x, p.z), h, 0.05, label + ' step')
    }
    assert.fail('Stopped at ' + inAvenue(p.x, p.z) + ' on the way to ' + [U, V])
  }
  for (const offset of [-0.6, 0, 0.6]) {
    const center = -538.1 + offset
    const [x, z] = avenue(center, 675)
    Object.assign(p, { x, z, y: game.ground(x, z), vy: 0, yaw: 0, pitch: 0, inside: '', roof: '' })
    walk(center, 713)
    const flank = offset < 0 ? -542 : -536
    walk(flank, 713)
    walk(flank, 726.75)
    walk(flank, 713)
    walk(center, 713)
    walk(center, 675)
  }
})

test('Posada foyer sight lines agree with visible opening, ceiling and walls', () => {
  const a = pos(-538.1, 680, 18.1),
    b = pos(-538.1, 711, 18.1)
  assert.ok(game.visible(a, b) && game.visible(b, a))
  const up = new Vector3(0, 1, 0)
  for (const near of [false, true]) {
    const hit = geometry('503676', nuecesExterior, near)
    assert.ok((hit(-538.1, 680, 18.1, pos(0, 1, 0))?.distance ?? Infinity) > 31)
    for (const v of [684.5, 692, 700]) {
      check(hit(-538.1, v, 18.1, up)?.point.y, 19.86, 0.04, 'foyer ceiling')
      const eye = pos(-538.1, v, 18.1)
      assert.equal(game.visible(eye, pos(-538.1, v + (v > 695 ? -5 : 5), 21.5)), false)
      for (const s of [1, -1]) {
        check(hit(-538.1, v, 18.1, pos(s, 0, 0))?.distance, 1.98, 0.2, 'foyer side')
        assert.equal(game.visible(eye, pos(-538.1 + s * 5, v, 18.1)), false)
      }
    }
    for (const [u, v, y] of [
      [-545, 705, 17.008],
      [-538.8, 717.48, 19.38],
    ]) {
      assert.ok(game.blocked(...avenue(u, v)))
      check(hit(u, v, 20)?.point.y, y, 0.04, 'pool or fountain')
    }
    check(hit(-532, 704, 19)?.point.y, 17.164, 0.04, 'lawn')
  }
})

// Independent samples across the upper roof, west ledge, plant and pool.
// The raised water surface and coping sit a step above the slab.
test('Seven has a stepped roof and an uncovered southeast terrace', () => {
  for (const near of [false, true]) {
    const hit = geometry('735287', rioExterior, near)
    for (const [u, v, h] of [
      [-690, 692, 92.31],
      [-697, 709, 92.31],
      [-699, 694, 85.93],
      [-678, 702.6, 94.47],
      [-651, 716, 35.79],
      [-654, 715, 35.79],
    ]) {
      const label = 'Seven ' + [u, v, near]
      const support = game.support(...avenue(u, v), 110)
      check(support.y, h, 0.04, label + ' landing')
      check(hit(u, v, 110)?.point.y, h, h < 36 ? 0.22 : 0.06, label + ' mesh')
    }
  }
})
