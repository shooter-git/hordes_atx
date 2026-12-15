import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { avenue } from '../src/avenuePlan'
import { lavacaRowExterior } from '../src/lavacaRow'
import { lavacaRowPlates, mansionId, carriageId, isLavacaRow } from '../src/lavacaRowPlan'
import { Batch } from '../src/mesh'
import { City } from '../src/city'
import type { World, Point } from '../src/world'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(w)
const sites = w.buildings.filter((b) => isLavacaRow(b.id))

function area(p: Point[]) {
  return p.reduce((sum, [x, z], i) => {
    const [u, v] = p[(i + 1) % p.length]
    return sum + (x * v - z * u) * 0.5
  }, 0)
}

test('Lavaca row plate partitions preserve the area of both City outlines', () => {
  assert.deepEqual(sites.map((b) => b.id).sort(), [mansionId, carriageId])
  for (const b of sites) {
    const plates = lavacaRowPlates(b)
    assert.equal(plates.length, b.id === mansionId ? 4 : 2)
    assert.ok(Math.abs(area(b.p) - plates.reduce((sum, [p]) => sum + area(p), 0)) < 1e-6)
  }
  assert.deepEqual(lavacaRowPlates({ ...sites[0], id: 'other' }), [])
})

test('both distances preserve the wing heights, hipped roof silhouettes and probe values', () => {
  for (const b of sites)
    for (const near of [true, false]) {
      const g = new Batch()
      const mansion = b.id === mansionId
      lavacaRowExterior(b, g, city.ground, near, 0.375)
      assert.ok(g.pos.every(Number.isFinite))
      assert.ok(g.idx.length / 3 < (mansion ? (near ? 4100 : 950) : near ? 750 : 180))
      let windows = 0
      for (let i = 0; i < g.uv.length; i += 2)
        if (g.uv[i] < -5000) {
          assert.equal(Math.floor(g.uv[i + 1] / 128), 24577)
          windows++
        }
      assert.ok(windows > 80)
      const mesh = g.mesh()
      const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
      for (const [u, v, h] of mansion
        ? [
            [-216.34, 294, 49.83],
            [-229, 293, 48.03],
            [-244, 288, 46.86],
            [-251, 292, 42.03],
          ]
        : [
            [-257.53, 256.17, 41.32],
            [-257.134, 271.801, 46.881],
          ]) {
        const [x, z] = avenue(u, v)
        ray.ray.origin.set(x, 75, z)
        assert.ok(Math.abs(ray.intersectObject(mesh)[0].point.y - h) < 0.1)
      }
      mesh.geometry.dispose()
    }
})
