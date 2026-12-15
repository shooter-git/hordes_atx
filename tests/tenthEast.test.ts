import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { avenue } from '../src/avenuePlan'
import { tenthEastExterior } from '../src/tenthEast'
import { tenthEastPlates, isTenthEast } from '../src/tenthEastPlan'
import { Batch } from '../src/mesh'
import { City, within } from '../src/city'
import type { World, Point } from '../src/world'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(w)
const lot = w.buildings.find((b) => isTenthEast(b.id))!

function area(p: Point[]) {
  return p.reduce((sum, [x, z], i) => {
    const [u, v] = p[(i + 1) % p.length]
    return sum + (x * v - z * u) * 0.5
  }, 0)
}

test('all six plan sections reconstruct the City outline while keeping the alley open', () => {
  assert.equal(lot.id, '626468')
  const plates = tenthEastPlates(lot)
  assert.ok(Math.abs(area(lot.p) - plates.slice(0, 6).reduce((sum, [p]) => sum + area(p), 0)) < 1e-6)
  for (const v of [308, 325]) {
    const pt = avenue(37, v)
    assert.ok(within(...pt, lot.p, 0))
    const covering = plates.filter(([p]) => within(...pt, p, 0))
    assert.equal(covering.length, 1)
    assert.ok(Number(covering[0][1]) - city.ground(...pt) > 8)
  }
  assert.deepEqual(tenthEastPlates({ ...lot, id: 'other' }), [])
})

test('Brazos ridge, garage, two western towers and both suspended links agree across detail levels', () => {
  for (const near of [true, false]) {
    const g = new Batch()
    tenthEastExterior(lot, g, city.ground, near, 0.375)
    assert.ok(g.pos.every(Number.isFinite))
    assert.ok(g.idx.length / 3 < (near ? 2400 : 800))
    let windows = 0
    for (let i = 0; i < g.uv.length; i += 2)
      if (g.uv[i] < -5000) {
        assert.equal(Math.floor(g.uv[i + 1] / 128), 24577)
        windows++
      }
    assert.ok(windows > 80)
    const mesh = g.mesh()
    const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
    for (const [u, v, h] of [
      [50, 303, 46.04],
      [54, 327, 47.4],
      [81.47, 316, 40.89],
      [77, 304, 35.45],
      [42, 300, 48.89],
      [42, 334, 50.19],
      [37, 308, 39.87],
      [37, 325, 41.57],
    ]) {
      const [x, z] = avenue(u, v)
      ray.ray.origin.set(x, 75, z)
      assert.ok(Math.abs(ray.intersectObject(mesh)[0].point.y - h) < 0.1)
    }
    const [x, z] = avenue(37, 297)
    const [dx, dz] = avenue(0, 1)
    ray.ray.origin.set(x, 29.2, z)
    ray.ray.direction.set(dx, 0, dz)
    assert.equal(ray.intersectObject(mesh).length, 0)
    mesh.geometry.dispose()
  }
})
