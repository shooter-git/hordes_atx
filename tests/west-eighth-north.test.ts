import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { MeshBVH } from 'three-mesh-bvh'
import { DoubleSide, Ray, Vector3 } from 'three'
import type { World } from '../src/world'
import { Batch } from '../src/mesh'
import { avenue } from '../src/avenuePlan'
import { height, stairPoint } from '../src/ninthNorthPlan'
import { westEighthNorth } from '../src/westEighthNorth'
import { isWestEighthNorth, approaches, equipment, grid, eighthRoof } from '../src/westEighthNorthPlan'
import { city, down } from './lavacaChecks'
const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const buildings = world.buildings.filter((b) => isWestEighthNorth(b.id))
const stations: Record<string, number[][]> = {
  '507397': [
    [-801.29, 466],
    [-799, 469],
  ],
  '696422': [
    [-795, 482],
    [-791.34, 485],
  ],
  '485447': [
    [-800, 501.2],
    [-798, 495.4],
  ],
  '733119': [
    [-781, 496],
    [-779.41, 497],
  ],
  '696653': [
    [-763.17, 479],
    [-761.58, 471],
  ],
  '548422': [
    [-731, 478],
    [-730, 485],
  ],
  '734783': [
    [-752, 504.43],
    [-757.975, 504.085],
    [-742.615, 505.045],
    [-735, 500.86],
  ],
}
for (const near of [true, false])
  test('West Eighth and Ninth roof and stair support at near=' + near, () => {
    assert.equal(buildings.length, 7)
    for (const b of buildings) {
      const g = new Batch()
      westEighthNorth(b, g, city.ground, near, 0.57, new Batch())
      assert.ok(g.pos.every(Number.isFinite))
      assert.equal(g.uv.length * 3, g.pos.length * 2)
      const bvh = new MeshBVH(g.geo())
      function fit(x: number, z: number, y: number, from: number, tolerance = 0.072) {
        const hit = bvh.raycastFirst(new Ray(new Vector3(x, from, z), down), DoubleSide)
        assert.ok(hit && Math.abs(hit.point.y - y) < tolerance, [b.id, x, z, hit?.point.y, y].join())
      }
      if (b.id === grid)
        for (const [u, v, , , h] of equipment) {
          const [x, z] = avenue(u, v),
            y = eighthRoof(grid, u, v) + h
          fit(x, z, y, 45)
          assert.ok(Math.abs(city.roofTop(x, z, 45)!.y - y) < 0.017)
        }
      for (const [u, v] of stations[b.id]) {
        const [x, z] = avenue(u, v),
          y = eighthRoof(b.id, u, v)
        fit(x, z, y, 45)
        assert.ok(Math.abs(city.roofTop(x, z, 45)!.y - y) < 0.017, b.id)
      }
      for (const s of approaches.filter((s) => s.id === b.id)) {
        if (b.id !== grid) {
          const [x, z] = stairPoint(s, 0, -0.68)
          const top = city.roofTop(x, z, 40)
          assert.ok(top && top.y >= s.top + 2.3, b.id)
          fit(x, z, top.y, 40, 0.11)
          assert.ok(!city.solid(x, s.top + 1.82, z))
        }
        for (const t of [-0.31, 0, 0.31]) {
          for (let i = 0; i < s.n; i++) {
            const [x, z] = stairPoint(s, s.w * t, ((i + 0.5) * s.run) / s.n),
              y = height(s, i)
            fit(x, z, y, y + 1.53, 0.011)
            assert.ok(Math.abs(city.ground(x, z) - y) < 0.01, [s.id, i].join())
          }
          const [x, z] = stairPoint(s, s.w * t, s.run + 0.045)
          const rise = height(s, s.n - 1) - city.ground(x, z)
          assert.ok(rise > 0.03 && rise < 0.255, [b.id, rise].join())
        }
      }
    }
  })
