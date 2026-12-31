import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { Hands, pickup } from '../src/gear'
import type { Player } from '../src/sim'
import { imager } from '../src/thermal'
import { openGear, openModels } from './armoury'

// Made while the files were still on their way.
const early = new T.Box3().setFromObject(pickup(imager.name))
await openModels()
await openGear()

const holder = (ammo = 100) => ({ id: 'local', gear: [{ name: imager.name, ammo }], slot: 0, hp: 100, yaw: 0, pitch: 0, speed: 0, reload: 0 }) as Player
const spend = (h: Hands, p: Player, seconds: number) => {
  for (let i = 0; i < seconds * 60; i++) h.update(p, 1 / 60, [])
  h.updateMatrixWorld(true)
}
const part = (h: Hands, name: string) => h.getObjectByName(name) as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>
const tree = (g: T.BufferGeometry) => {
  const copy = g.clone(),
    bvh = new MeshBVH(copy, { indirect: true })
  copy.boundsTree = bvh
  return bvh
}

test('the right glove closes on the grip, and neither goes through the imager', () => {
  const h = new Hands(),
    p = holder()
  for (const aim of [false, true]) {
    p.aim = aim
    spend(h, p, 1)
    const gloves = [part(h, 'right glove'), part(h, 'left glove')],
      shell = part(h, 'shell')
    for (const hand of gloves) {
      const surface = tree(hand.geometry),
        inverse = hand.matrixWorld.clone().invert()
      for (const name of ['shell', 'button', 'screen']) {
        const target = part(h, name),
          local = inverse.clone().multiply(target.matrixWorld)
        assert.ok(!surface.bvhcast(tree(target.geometry), local, { intersectsTriangles: (a, b) => a.intersectsTriangle(b) }), [hand.name, name, aim].join(' '))
      }
      if (hand !== gloves[0]) continue
      const near = surface.closestPointToGeometry(tree(shell.geometry).geometry, inverse.multiply(shell.matrixWorld), undefined, undefined, 0, 0.002)
      assert.ok(near && near.distance < 0.002, 'held')
    }
  }
})

test('raised, its screen fills the middle of the view', () => {
  const h = new Hands(),
    p = holder()
  p.aim = true
  spend(h, p, 1)
  const camera = new T.PerspectiveCamera(70, 16 / 9, 0.045, 10)
  const box = new T.Box3(),
    glass = part(h, 'screen'),
    at = glass.geometry.attributes.position
  for (let i = 0; i < at.count; i++) box.expandByPoint(new T.Vector3().fromBufferAttribute(at, i).applyMatrix4(glass.matrixWorld).project(camera))
  assert.ok(Math.abs(box.max.y + box.min.y) < 0.06 && Math.abs(box.max.x + box.min.x) < 0.06, 'in the middle')
  const tall = (box.max.y - box.min.y) / 2
  assert.ok(tall > 0.5 && tall < 0.62, String(tall))
  // Nothing of it is cut open by the near plane.
  h.traverseVisible((o) => {
    if (!(o instanceof T.Mesh) || o.name !== 'shell') return
    const all = new T.Box3().setFromBufferAttribute(o.geometry.attributes.position).applyMatrix4(o.matrixWorld)
    assert.ok(all.max.z < -0.045, String(all.max.z))
  })
})

test('its screen goes dark with its battery, and Fire turns its greys round under the thumb', () => {
  const h = new Hands(),
    p = holder()
  spend(h, p, 1)
  const lit = () => part(h, 'screen').material.color.r
  // The sky, at the head of the picture.
  const sky = () => part(h, 'screen').geometry.attributes.color.getX(24 * 33)
  const resting = lit(),
    button = part(h, 'button').position.length()
  assert.ok(resting > 0.4)
  assert.equal(button, 0)
  const white = sky()
  p.lens = { spent: 0, black: true }
  h.update(p, 1 / 60, [])
  assert.ok(part(h, 'button').position.length() > 0.001)
  spend(h, p, 0.5)
  assert.equal(part(h, 'button').position.length(), 0)
  assert.ok(sky() - white > 0.1)
  p.gear[0].ammo = 0
  spend(h, p, 0.5)
  assert.equal(lit(), 0)
})

test('it is as large before its files have arrived', () => {
  const size = early.getSize(new T.Vector3()),
    made = new T.Box3().setFromObject(pickup(imager.name)).getSize(new T.Vector3())
  for (const axis of ['x', 'y', 'z'] as const) assert.ok(Math.abs(size[axis] - made[axis]) < 0.045, axis + ' ' + size[axis] + ' ' + made[axis])
})
