import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { avenue, inAvenue } from '../src/avenuePlan'
import { brazosExterior, brazosPlates } from '../src/brazos'
import { brazosColumns, brazosId, brazosWall } from '../src/brazosPlan'
import { Batch } from '../src/mesh'
import { City, within } from '../src/city'
import type { World, Point } from '../src/world'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(w)
const lot = w.buildings.find((b) => b.id === brazosId)!
function area(p: Point[]) {
  return p.reduce((sum, [x, z], i) => {
    const [u, v] = p[(i + 1) % p.length]
    return sum + (x * v - z * u) * 0.5
  }, 0)
}

test('Brazos sublots fill the stepped wall without covering the portico', () => {
  const ground = brazosPlates(lot).filter(([, base]) => base === null)
  const p = brazosWall(lot)
  assert.equal(ground.length, 6)
  assert.ok(Math.abs(area(p) - ground.reduce((n, [r]) => n + area(r), 0)) < 1e-6)
  assert.equal(brazosColumns.length, 6)
  for (const pt of brazosColumns) {
    assert.ok(!within(...pt, p, 0.25))
    assert.ok(inAvenue(...pt)[1] + 0.2 < 451)
  }
  for (const [r] of ground) for (const pt of r) assert.ok(within(...pt, lot.p, 0.001))
})

test('Ninth street gable, balcony, garage levels and columns survive both distances', () => {
  for (const near of [false, true]) {
    const g = new Batch()
    brazosExterior(lot, g, city.ground, near, 0.375)
    const mesh = g.mesh()
    assert.ok(g.pos.every(Number.isFinite))
    assert.ok(g.idx.length / 3 < (near ? 4000 : 1000))
    let windows = 0
    for (let i = 0; i < g.uv.length; i += 2)
      if (g.uv[i] < -5000) {
        assert.equal(Math.floor(g.uv[i + 1] / 128), 24577)
        windows++
      }
    assert.ok(windows >= 64)
    const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
    for (const [u, v, h] of [
      [49, 422, 37.18],
      [49, 447, 38.57],
      [49, 450, 32.81],
      [78, 441, 40.54],
      [77, 415, 42.04],
      [77, 395, 38.4],
      [61, 429, 44.68],
    ]) {
      const [x, z] = avenue(u, v)
      ray.ray.origin.set(x, 75, z)
      assert.ok(Math.abs(ray.intersectObject(mesh)[0].point.y - h) < 0.1)
    }
    // A horizontal eye ray hits each shaft and clears the spaces between.
    const [dx, dz] = avenue(0, -1)
    ray.ray.direction.set(dx, 0, dz)
    for (const [i, p] of brazosColumns.entries()) {
      const [u] = inAvenue(...p)
      const distance = (t: number) => {
        const [x, z] = avenue(t, 452)
        ray.ray.origin.set(x, city.ground(...p) + 1.6, z)
        return ray.intersectObject(mesh)[0].distance
      }
      assert.ok(distance(u) < 1.35)
      if (i < 5) assert.ok(distance(u + 1.86) > 3.67)
    }
    // Two recessed vehicle bays sit west of the broad white plinth.
    function depth(u: number, y: number) {
      const [x, z] = avenue(u, 452)
      ray.ray.origin.set(x, y, z)
      return 452 - ray.intersectObject(mesh)[0].distance
    }
    for (const t of [61.3, 66.3]) {
      assert.ok(depth(t, 26.9) < 445.01)
      assert.ok(depth(t, 28.1) > 445.09)
    }
    assert.ok(depth(63.72, 26.9) > 445.09)
    assert.ok(depth(71.1, 26.9) > 445.09)
    const [a, d] = avenue(-1, 0)
    ray.ray.direction.set(a, 0, d)
    // The taller plain return farther north has no projected deck bands.
    for (const v of [435, 417]) {
      const [x, z] = avenue(95, v)
      ray.ray.origin.set(x, 40.05, z)
      const u = 95 - ray.intersectObject(mesh)[0].distance
      assert.ok(v === 435 ? u > 89.32 : u < 89.25)
    }
    mesh.geometry.dispose()
  }
})
