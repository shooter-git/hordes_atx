import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { avenue } from '../src/avenuePlan'
import { stationExterior } from '../src/station'
import { stationPlates, studioId, annexId, isStation } from '../src/stationPlan'
import { Batch } from '../src/mesh'
import { City } from '../src/city'
import type { World, Point } from '../src/world'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(w)
const sites = w.buildings.filter((b) => isStation(b.id))

function area(p: Point[]) {
  return p.reduce((sum, [x, z], i) => {
    const [u, v] = p[(i + 1) % p.length]
    return sum + (x * v - z * u) * 0.5
  }, 0)
}

test('the station and annex retain their city perimeters under each stepped roof', () => {
  assert.deepEqual(sites.map((b) => b.id).sort(), [annexId, studioId])
  for (const site of sites) {
    const ground = stationPlates(site).filter(([, base]) => base === null)
    assert.equal(ground.length, site.id === studioId ? 2 : 1)
    assert.ok(Math.abs(area(site.p) - ground.reduce((sum, [p]) => sum + area(p), 0)) < 1e-6)
  }
  assert.deepEqual(stationPlates({ ...sites[0], id: 'other' }), [])
})

test('both station detail levels preserve the ridge, raised roofs and Tenth Street canopy', () => {
  for (const b of sites)
    for (const near of [true, false]) {
      const main = b.id === studioId
      const g = new Batch()
      stationExterior(b, g, city.ground, near, 0.375)
      assert.ok(g.pos.every(Number.isFinite))
      assert.ok(g.idx.length / 3 < (main ? 2000 : 400))
      let windows = 0
      for (let i = 0; i < g.uv.length; i += 2)
        if (g.uv[i] < -5000) {
          assert.equal(Math.floor(g.uv[i + 1] / 128), 24577)
          windows++
        }
      assert.equal(windows > 0, main)
      const mesh = g.mesh()
      const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
      for (const [u, v, h] of main
        ? [
            [45, 369.2, 38.91],
            [82, 368, 41.98],
            [71, 375, 45.62],
            [60, 375, 50.12],
            [63.5, 360.5, 32.26],
          ]
        : [
            [43.87, 377.26, 34.35],
            [42, 380, 36.01],
          ]) {
        const [x, z] = avenue(u, v)
        ray.ray.origin.set(x, 75, z)
        assert.ok(Math.abs(ray.intersectObject(mesh)[0].point.y - h) < 0.1)
      }
      mesh.geometry.dispose()
    }
})
