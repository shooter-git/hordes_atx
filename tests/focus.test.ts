import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { CameraFocus } from '../src/focus'
import { sightOf } from '../src/sights'
import type { Player } from '../src/sim'
import { imager } from '../src/thermal'

const player = (name: string) =>
  ({ id: 'viewer', hp: 100, slot: 0, gear: [{ name }], reload: 0, aim: true }) as Player

for (const [name, zoom] of [
  ['Rifle', 2],
  ['Scoped rifle', 5],
] as const) {
  test(name + ' camera zooms the live scene and returns to its original projection', () => {
    for (const aspect of [16 / 9, 9 / 16, 1])
      for (const fps of [10, 24, 60, 144]) {
        const c = new PerspectiveCamera(70, aspect, 0.045, 5900)
        const view = new CameraFocus(),
          p = player(name)
        const projected = () => new Vector3(0.6, 1, -25).project(c)
        const base = projected()
        for (const aiming of [true, false]) {
          p.aim = aiming
          for (let i = 0; i < Math.ceil(0.32 * fps); i++) {
            const previous = view.scale
            view.update(p, 1 / fps)
            assert.ok(aiming ? view.scale >= previous : view.scale <= previous)
            c.fov = view.fov
            c.updateProjectionMatrix()
            const v = projected()
            assert.ok(Math.abs(v.x / base.x - view.scale) < 1e-6)
            assert.ok(Math.abs(v.y / base.y - view.scale) < 1e-6)
            assert.ok(Math.abs(v.z - base.z) < 1e-6)
          }
          // The scope's picture takes the place of the gun; iron sights stay in view.
          assert.equal(view.concealed, aiming && name === 'Scoped rifle')
          assert.equal(view.scale, aiming ? zoom : 1)
          assert.equal(view.opacity, Number(aiming))
        }
      }
  })
}

test('camera focus can reverse smoothly and cannot leak to a different player, seat or item', () => {
  const view = new CameraFocus(),
    p = player('Scoped rifle')
  view.update(p, 0.12)
  const mid = view.scale
  assert.ok(mid > 1 && mid < 5)
  p.aim = false
  view.update(p, 0)
  assert.equal(view.scale, mid)
  view.update(p, 0.04)
  assert.ok(view.scale < mid && view.scale > 1)
  p.aim = true
  view.update(p, 0.4)
  assert.equal(view.scale, 5)
  p.reload = 0.7
  view.update(p, 0.2)
  assert.equal(view.scale, 1)
  p.reload = 0
  view.update(p, 0.4)
  p.gear[0].name = 'Pistol'
  view.update(p, 0)
  assert.equal(view.opacity, 0)
  assert.equal(view.fov, 70)
  view.update(p, 0.4)
  const pistol = (2 * Math.atan(Math.tan((35 * Math.PI) / 180) / sightOf('Pistol').zoom) * 180) / Math.PI
  assert.ok(pistol < 60 && Math.abs(view.fov - pistol) < 0.0001)
  p.gear[0].name = 'Rifle'
  view.update(p, 0.3)
  assert.equal(view.scale, 2)
  p.vehicle = 'car'
  view.update(p, 0)
  assert.equal(view.scale, 1)
  p.vehicle = ''
  view.update(p, 0.3)
  assert.equal(view.scale, 2)
  view.update({ ...p, id: 'two', aim: false }, 0)
  assert.equal(view.scale, 1)
  assert.equal(view.opacity, 0)
})

test('magnification steps clamp at the ends, cycle on touch and default again after release', () => {
  for (const [name, levels] of [
    ['Rifle', [1.5, 2, 3]],
    ['Scoped rifle', [3, 5, 7]],
  ] as const) {
    const p = player(name)
    const view = new CameraFocus()
    view.update(p, 1)
    for (const [step, expected] of [
      [1, 2],
      [1, 2],
      [-1, 1],
      [-1, 0],
      [-1, 0],
      ['cycle', 1],
      ['cycle', 2],
      ['cycle', 0],
    ] as const) {
      const old = view.scale
      view.update(p, 0, step)
      assert.equal(view.scale, old)
      view.update(p, 0.15)
      assert.equal(view.scale, levels[expected])
      assert.equal(view.opacity, 1)
      assert.ok(view.adjustable)
    }
    p.aim = false
    view.update(p, 0.2)
    assert.equal(view.adjustable, false)
    p.aim = true
    view.update(p, 0.31)
    assert.equal(view.scale, levels[1])
  }
})

test('the picture begins farther out only when nothing is held before the eye', () => {
  for (const [name, gunSight, near] of [
    ['Rifle', false, 0.045],
    ['Scoped rifle', false, 0.18],
    ['Rifle', true, 0.9],
    [imager.name, false, 0.18],
  ] as const) {
    const view = new CameraFocus(),
      p = player(name)
    assert.equal(view.near, 0.045)
    view.update(p, 1, 0, gunSight)
    assert.equal(view.near, near, name)
    p.aim = false
    view.update(p, 1, 0, false)
    assert.equal(view.near, 0.045)
  }
})

test('the thermal imager comes up in its own time without magnifying, and has two steps', () => {
  const view = new CameraFocus(),
    p = player(imager.name),
    { time } = sightOf(imager.name)
  view.update(p, time * 0.6)
  assert.deepEqual([view.scale, view.opacity, view.concealed], [1, 0, false])
  view.update(p, time * 0.3)
  assert.ok(view.opacity > 0 && view.opacity < 1 && !view.concealed)
  view.update(p, time * 0.11)
  assert.deepEqual([view.scale, view.opacity, view.concealed], [1, 1, true])
  for (const [step, scale] of [
    [-1, 1],
    [1, 2],
    [1, 2],
    ['cycle', 1],
    ['cycle', 2],
  ] as const) {
    view.update(p, 0, step)
    view.update(p, 0.16)
    assert.equal(view.scale, scale)
  }
  p.aim = false
  view.update(p, time * 0.5)
  assert.ok(!view.concealed && !view.adjustable && view.progress > 0.4)
  view.update(p, time)
  assert.deepEqual([view.scale, view.progress], [1, 0])
  // The next look is not magnified.
  p.aim = true
  view.update(p, 1)
  assert.deepEqual([view.scale, view.concealed], [1, true])
})
