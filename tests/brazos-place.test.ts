import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { avenue } from '../src/avenuePlan'
import { brazosPlaceExterior } from '../src/brazosPlace'
import { brazosPlacePlates, brazosPlaceId } from '../src/brazosPlacePlan'
import { Batch } from '../src/mesh'
import { City, within } from '../src/city'
import type { World, Point } from '../src/world'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(w)
const lot = w.buildings.find((b) => b.id === brazosPlaceId)!
function area(p: Point[]) {
  return p.reduce((sum, [x, z], i) => {
    const [u, v] = p[(i + 1) % p.length]
    return sum + (x * v - z * u) * 0.5
  }, 0)
}

test('the seven Brazos Place sections keep the City perimeter and the Ninth Street notch', () => {
  const plates = brazosPlacePlates(lot)
  const ground = plates.filter(([, base]) => base === null)
  assert.equal(ground.length, 7)
  assert.ok(Math.abs(area(lot.p) - ground.reduce((s, [p]) => s + area(p), 0)) < 1e-6)
  for (const c of lot.p) assert.ok(ground.some(([p]) => p.includes(c)))
  for (const [ring, base] of plates) {
    if (base === null) continue
    const support = plates.find(([, , top]) => top === base)!
    assert.ok(support)
    for (const point of ring) assert.ok(within(...point, support[0], 0.001))
  }
  assert.ok(!ground.some(([p]) => within(...avenue(55, 483), p, 0)))
  assert.deepEqual(brazosPlacePlates({ ...lot, id: 'other' }), [])
})

test('both distances retain the angled return, sloped deck approximation and tower silhouette', () => {
  for (const near of [true, false]) {
    const g = new Batch()
    brazosPlaceExterior(lot, g, city.ground, near, 0.375)
    assert.ok(g.pos.every(Number.isFinite))
    assert.ok(g.idx.length / 3 < (near ? 4000 : 1700))
    let windows = 0
    for (let i = 0; i < g.uv.length; i += 2)
      if (g.uv[i] < -5000) {
        assert.equal(Math.floor(g.uv[i + 1] / 128), 24577)
        windows++
      }
    assert.ok(windows > 800)
    const mesh = g.mesh()
    const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
    for (const [u, v, h] of [
      [74, 489, 38.59],
      [47, 512, 40.73],
      [54, 514, 41.22],
      [66, 501, 41.94],
      [48, 545, 34.77],
      [60, 536, 42.91],
      [73, 501, 56.48],
      [75, 516, 59.19],
      [81, 523, 67.26],
      [74, 545, 65.58],
      [76, 537, 62.93],
      [86, 535, 59.59],
    ]) {
      const [x, z] = avenue(u, v)
      ray.ray.origin.set(x, 75, z)
      const y = ray.intersectObject(mesh)[0]?.point.y
      assert.ok(Math.abs(y - h) < 0.01, [u, v, y, h].join(','))
    }
    // The long east face has projecting metal balconies above the arches.
    const [dx, dz] = avenue(-1, 0)
    ray.ray.direction.set(dx, 0, dz)
    const [x, z] = avenue(94, 505.66)
    ray.ray.origin.set(x, 36.35, z)
    const deck = ray.intersectObject(mesh)[0].distance
    ray.ray.origin.y = 27.66
    const base = ray.intersectObject(mesh)[0].distance
    assert.ok(base - deck > 1 && base - deck < 1.38)
    mesh.geometry.dispose()
  }
})
