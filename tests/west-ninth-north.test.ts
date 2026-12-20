import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { MeshBVH } from 'three-mesh-bvh'
import { DoubleSide, Ray, Vector3 } from 'three'
import type { World } from '../src/world'
import { Batch } from '../src/mesh'
import { avenue } from '../src/avenuePlan'
import { height, stairPoint } from '../src/ninthNorthPlan'
import { westNinthNorth } from '../src/westNinthNorth'
import {
  isWestNinthNorth,
  approaches,
  tudor,
  cottage,
  annex,
  prairie,
  duplex,
  carport,
  westNinthTop,
  piers,
  shade,
  westNinthNorthPosts,
  pedimentTop,
} from '../src/westNinthNorthPlan'
import { city, down } from './lavacaChecks'
const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const buildings = world.buildings.filter((b) => isWestNinthNorth(b.id))
const stations: Record<string, number[][]> = {
  [carport]: [
    [-762.31, 391.19],
    [-755, 389.51],
  ],
  [annex]: [
    [-804, 390.49],
    [-803.81, 391.02],
  ],
  [tudor]: [
    [-797.58, 363.27],
    [-795, 369.56],
    [-798.63, 371.89],
  ],
  [cottage]: [
    [-754.11, 367.26],
    [-759.92, 368.2],
    [-749.72, 371.51],
  ],
  [prairie]: [
    [-732.87, 360.87],
    [-733.53, 366.49],
    [-732.87, 370.2],
  ],
  [duplex]: [
    [-741.29, 388.28],
    [-743.06, 385.96],
    [-736.4, 388.37],
  ],
}
for (const near of [true, false])
  test('West to Rio Grande roof and stair support at near=' + near, () => {
    assert.equal(buildings.length, 6)
    for (const b of buildings) {
      const g = new Batch()
      westNinthNorth(b, g, city.ground, near, 0.57, new Batch())
      assert.ok(g.pos.every(Number.isFinite))
      assert.equal(g.uv.length * 3, g.pos.length * 2)
      const bvh = new MeshBVH(g.geo())
      function fit(x: number, z: number, y: number, from: number, tolerance = 0.072) {
        const hit = bvh.raycastFirst(new Ray(new Vector3(x, from, z), down), DoubleSide)
        assert.ok(hit && Math.abs(hit.point.y - y) < tolerance, [b.id, x, z, hit?.point.y, y].join())
      }
      if (b.id === cottage)
        for (const u of [-757.61, -755.55, -753.324]) {
          const [x, z] = avenue(u, 358.1),
            h = pedimentTop(u)
          fit(x, z, h, 32)
          assert.ok(Math.abs(city.roofTop(x, z, 35)!.y - h) < 0.01)
          assert.ok(!city.solid(x, h + 0.02, z))
        }
      for (const [u, v] of stations[b.id]) {
        const [x, z] = avenue(u, v),
          y = westNinthTop(b.id, u, v)
        fit(x, z, y, 45)
        assert.ok(Math.abs(city.roofTop(x, z, 45)!.y - y) < 0.017, b.id)
      }
      for (const s of approaches.filter((s) => s.id === b.id)) {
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
test('The covered drive off the lane leaves room at eye level between its six posts', () => {
  const posts = westNinthNorthPosts(buildings.find((b) => b.id === carport)!)
  assert.equal(posts.length, piers.length)
  for (const u of [-761, -755])
    for (let v = 395; v > 386.6; v -= 0.123) {
      const [x, z] = avenue(u, v)
      assert.ok(!city.blocked(x, z, 0.36), [x, z].join())
      assert.ok(!city.solid(x, city.ground(x, z) + 1.72, z))
      if (v < 391.41) assert.ok(city.solid(x, 26.36, z))
    }
})
test('Garden seating and runs of fence leave an opening from the east parking aisle', () => {
  const posts = westNinthNorthPosts(buildings.find((b) => b.id === tudor)!)
  for (const q of shade) {
    const [x, z] = avenue(...q)
    assert.ok(posts.some((p) => Math.hypot(p.x - x, p.z - z) < 0.04 && p.r >= 0.5))
  }
  for (let u = -783; u > -790; u -= 0.1) {
    const [x, z] = avenue(u, 380.15)
    assert.ok(posts.every((p) => Math.hypot(x - p.x, z - p.z) > p.r + 0.39))
  }
})
