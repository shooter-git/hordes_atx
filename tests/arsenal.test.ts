import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { arsenal, assemble } from '../src/arsenal'
import { ammoCache } from '../src/gear'
import { finishNames } from '../src/arsenalShade'
import { readFileSync } from 'node:fs'
import { openModels } from './armoury'

const names = await openModels()

// What the hands move, and the points they move it by (docs/arsenal.md).
const firearms: Record<string, { parts: string[]; pivots: string[] }> = {
  Pistol: { parts: ['motion', 'load'], pivots: ['eject', 'chamber', 'mag'] },
  Revolver: { parts: ['motion', 'load', 'cylinder', 'loader'], pivots: ['chamber', 'cylinder', 'crane', 'hammer'] },
  Rifle: { parts: ['motion', 'load', 'handle'], pivots: ['eject', 'chamber', 'mag', 'handle', 'support'] },
  'Scoped rifle': { parts: ['bolt', 'load'], pivots: ['eject', 'chamber', 'mag', 'bolt', 'handle', 'support'] },
  Shotgun: { parts: ['motion', 'load', 'pump'], pivots: ['eject', 'chamber', 'pump', 'support'] },
  'Lever-action': { parts: ['motion', 'load', 'lever', 'bolt'], pivots: ['eject', 'chamber', 'lever', 'bolt', 'hammer', 'support'] },
  'Double-barrel': { parts: ['motion', 'load', 'barrels', 'latch'], pivots: ['chamber', 'hinge', 'latch', 'hammer', 'support'] },
  'Flare gun': { parts: ['motion', 'load', 'barrels'], pivots: ['chamber', 'hinge', 'hammer'] },
}
const triangles = (name: string, level: 'full' | 'low') =>
  [...arsenal(name, level)!.parts.values()].reduce((n, g) => n + g.index!.count / 3, 0)

test('every firearm has its moving parts and the points they turn on', () => {
  for (const [name, { parts, pivots }] of Object.entries(firearms)) {
    assert.ok(names.includes(name), name)
    const w = arsenal(name)!
    for (const part of ['shell', 'trigger', ...parts]) assert.ok(w.parts.has(part), name + ' ' + part)
    for (const at of ['muzzle', 'sight', 'trigger', ...pivots]) assert.ok(w.pivots[at], name + ' ' + at)
    for (const [at, { axis }] of Object.entries(w.pivots)) if (axis) assert.ok(Math.abs(Math.hypot(...axis) - 1) < 1e-3, name + ' ' + at)
  }
})

test('sights stand on the centre line, above everything the eye looks along', () => {
  for (const name of Object.keys(firearms)) {
    const { sight, muzzle } = arsenal(name)!.pivots
    assert.ok(Math.abs(sight.at[0]) < 1e-6 && Math.abs(muzzle.at[0]) < 1e-6, name)
    assert.ok(sight.at[1] > muzzle.at[1] && sight.at[2] > muzzle.at[2], name)
    if (name === 'Scoped rifle') continue
    // Nothing along the line of sight may stand in the way, from the eye past
    // the front sight, whose tip it touches.
    const item = assemble(name)!
    item.updateMatrixWorld(true)
    const line = new T.Vector3(...sight.axis!), front = arsenal(name)!.pivots.bead
    const at = new T.Vector3(...sight.at)
    assert.ok(Math.abs(at.y + (line.y / line.z) * (front.at[2] - at.z) - front.at[1]) < 2e-4, name + ' front sight off the line')
    const from = at.addScaledVector(line, -0.17).add(new T.Vector3(0, 0.0012, 0))
    const hits = new T.Raycaster(from, line, 0, 2).intersectObject(item, true).filter((h) => h.object.visible)
    assert.deepEqual(hits.map((h) => h.object.name), [], name)
  }
})

test('a magazine slides out along the way it leans', () => {
  for (const name of ['Pistol', 'Rifle', 'Scoped rifle']) {
    const model = assemble(name)!, axis = model.userData.pivots.mag.axis
    const p = (['mag', 'load'].map((n) => model.getObjectByName(n)).find(Boolean) as T.Mesh).geometry.attributes.position
    const ys = Array.from({ length: p.count }, (_, i) => p.getY(i)), low = Math.min(...ys), high = Math.max(...ys)
    const middle = (from: number, to: number) => {
      const zs = ys.flatMap((y, i) => ((y - low) / (high - low) >= from && (y - low) / (high - low) <= to ? p.getZ(i) : []))
      return (Math.min(...zs) + Math.max(...zs)) / 2
    }
    const lean = (middle(0, 0.25) - middle(0.75, 1)) / ((high - low) * 0.75)
    assert.ok(Math.abs(lean - axis[2] / -axis[1]) < 0.06, `${name}: leans ${lean.toFixed(2)}, slides ${(axis[2] / -axis[1]).toFixed(2)}`)
  }
})

test('models keep to their allowance in hand and in the street', () => {
  for (const name of Object.keys(firearms)) {
    assert.ok(triangles(name, 'full') <= 60000, name)
    assert.ok(triangles(name, 'low') <= 6000, name)
  }
  const size = readFileSync(new URL('../public/models/arsenal/arsenal.bin', import.meta.url)).length
  assert.ok(size < 5 * 1024 * 1024, 'arsenal.bin ' + size)
})

test('corners are whole: unit normals, known finishes, no empty faces', () => {
  for (const name of Object.keys(firearms))
    for (const [part, g] of arsenal(name)!.parts) {
      const n = g.attributes.normal,
        make = g.attributes.make
      for (let i = 0; i < n.count; i++) {
        assert.ok(Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1) < 0.01, name + ' ' + part)
        if (make) assert.ok(make.getX(i) < finishNames.length, name + ' ' + part)
      }
    }
})

test('an ammunition cache stands on the ground, shut under its cans or open and empty', () => {
  const [full, empty] = [true, false].map(ammoCache)
  const seen = (g: T.Group) => {
    const parts: string[] = []
    g.traverse((o) => void (o instanceof T.Mesh && parts.push(o.name)))
    return parts.sort()
  }
  assert.deepEqual(seen(full), ['load', 'shell'])
  assert.deepEqual(seen(empty), ['open', 'shell'])
  for (const g of [full, empty]) {
    const box = new T.Box3().setFromObject(g, true)
    assert.ok(Math.abs(box.min.y) < 0.01, 'ground ' + box.min.y)
    assert.ok(box.max.x - box.min.x < 0.75 && box.max.y < 0.85)
  }
})
