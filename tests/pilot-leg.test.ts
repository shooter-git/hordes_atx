import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { animateLeg, pilotLeg } from '../src/pilotLeg'
import { wingModel, animateWing } from '../src/wingModel'
import type { Vehicle } from '../src/sim'
import { packedWing } from '../src/paramotor'

for (const inside of [true, false]) {
  test(
    'Paramotor legs keep a grounded sole at rest and independent knees and ankles ' +
      (inside ? 'in cockpit' : 'outside'),
    () => {
      for (const side of [-1, 1]) {
        const hip = pilotLeg(side, inside)
        const knee = hip.getObjectByName('knee' + side)!,
          ankle = hip.getObjectByName('boot' + side)!
        assert.equal(ankle.parent, knee)
        assert.equal(knee.parent, hip)
        animateLeg(hip, side, true, 0, 0, 0)
        hip.updateMatrixWorld()
        const bounds = new T.Box3().setFromObject(ankle, true)
        assert.ok(bounds.min.y >= -0.001 && bounds.min.y <= 0.003, String(bounds.min.y))
        assert.ok(bounds.max.z - bounds.min.z > 0.29 && bounds.max.z - bounds.min.z < 0.32)
        assert.ok(bounds.max.x - bounds.min.x > 0.12 && bounds.max.x - bounds.min.x < 0.15)
        hip.traverse((child) => {
          if (child instanceof T.Mesh) {
            const geometry = child.geometry as T.BufferGeometry
            assert.ok(geometry.attributes.position.array.every(Number.isFinite))
            assert.ok(geometry.attributes.normal.array.every(Number.isFinite))
            assert.ok(geometry.index!.array.every((i) => i < geometry.attributes.position.count))
          }
        })
        for (const bank of [-0.6, 0, 0.6]) {
          animateLeg(hip, side, false, 1, 10.7, bank)
          hip.updateMatrixWorld()
          const position = ankle.getWorldPosition(new T.Vector3())
          assert.ok(position.x * side > 0.12 && position.y > 0.25 && position.z < -0.6)
          assert.ok(knee.rotation.x < -0.2 && ankle.rotation.x < -0.18)
        }
      }
    }
  )
}
test('Launch changes the visible leg pose smoothly without sharing state across pilots', () => {
  const a = wingModel(true),
    b = wingModel(true)
  const v = { wing: packedWing(), driver: '1', speed: 0 } as Vehicle
  const leg = (model: T.Group) => model.getObjectByName('hip1')!.rotation.x
  animateWing(a, v, 1 / 60)
  v.wing!.landed = false
  animateWing(b, v, 1 / 60)
  assert.ok(leg(b) > 0.97)
  animateWing(a, v, 1 / 60)
  assert.ok(leg(a) > 0 && leg(a) < 0.14)
  for (let i = 0; i < 60; i++) animateWing(a, v, 1 / 60)
  assert.ok(Math.abs(leg(a) - leg(b)) < 0.01)
  v.wing!.landed = true
  animateWing(a, v, 1 / 60)
  assert.ok(leg(a) > 0.84)
})
