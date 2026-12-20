import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { MeshBVH } from 'three-mesh-bvh'
import { DoubleSide, Ray, Vector3 } from 'three'
import type { World } from '../src/world'
import { Batch } from '../src/mesh'
import { avenue } from '../src/avenuePlan'
import { height, stairPoint } from '../src/ninthNorthPlan'
import { westSeventhHillNorth } from '../src/westSeventhHillNorth'
import {
  isWestSeventhHillNorth,
  approaches,
  endStacks,
  craft,
  hillRoof,
} from '../src/westSeventhHillNorthPlan'
import { city, down } from './lavacaChecks'
const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const buildings = world.buildings.filter((b) => isWestSeventhHillNorth(b.id))
const stations: Record<string, number[][]> = {
  '466199': [
    [-800.77, 581],
    [-795.35, 583],
    [-788, 574],
  ],
  '656609': [
    [-801.01, 603],
    [-796, 602.6],
  ],
  '614091': [
    [-737.753, 576],
    [-731.08, 577.31],
    [-730.56, 577.31],
    [-730.44, 575.2],
  ],
  '677960': [
    [-770.81, 576],
    [-768.4, 608],
  ],
  '733650': [[-781.99, 592]],
  '554703': [[-756, 583]],
  '675864': [[-784, 612]],
  '623983': [[-769, 612]],
}
for (const near of [true, false])
  test('West Seventh, West Avenue to Rio Grande, roof and stair support at near=' + near, () => {
    assert.equal(buildings.length, 8)
    for (const b of buildings) {
      const g = new Batch()
      westSeventhHillNorth(b, g, city.ground, near, 0.57, new Batch())
      assert.ok(g.pos.every(Number.isFinite))
      assert.equal(g.uv.length * 3, g.pos.length * 2)
      const bvh = new MeshBVH(g.geo())
      function fit(x: number, z: number, y: number, from: number, tolerance = 0.072) {
        const hit = bvh.raycastFirst(new Ray(new Vector3(x, from, z), down), DoubleSide)
        assert.ok(hit && Math.abs(hit.point.y - y) < tolerance, [b.id, x, z, hit?.point.y, y].join())
      }
      if (endStacks[b.id]) {
        const [u, v, y] = endStacks[b.id]
        const [x, z] = avenue(u, v)
        fit(x, z, y, 45)
        assert.ok(Math.abs(city.roofTop(x, z, 45)!.y - y) < 0.003)
      }
      if (b.id === craft) {
        for (const u of [-730.7, -731.27]) {
          const [x, z] = avenue(u, 577.31)
          assert.ok(city.solid(x, hillRoof(craft, u, 577.31) - 0.025, z))
          assert.ok(!city.solid(x, hillRoof(craft, u, 577.31) + 0.025, z))
          assert.ok(!city.solid(x, 21.72, z))
        }
      }
      for (const [u, v] of stations[b.id]) {
        const [x, z] = avenue(u, v),
          y = hillRoof(b.id, u, v)
        fit(x, z, y, 45)
        assert.ok(Math.abs(city.roofTop(x, z, 45)!.y - y) < 0.017, b.id)
      }
      for (const s of approaches.filter((s) => s.id === b.id)) {
        {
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
