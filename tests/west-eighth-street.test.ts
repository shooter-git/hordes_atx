import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DoubleSide, FrontSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { avenue, inAvenue } from '../src/avenuePlan'
import { avenueGrade } from '../src/avenueGrade'
import { clearRoads } from '../src/clearance'
import { curbLine } from '../src/curbs'
import { westEighthBounds, westEighthLane } from '../src/westEighthRoad'
import { westEighthSignPosts } from '../src/westEighthSigns'
import { Batch } from '../src/mesh'
import { westEighthStreet, westEighthStripes } from '../src/westEighthStreet'
import { paving } from '../src/pavedEdges'
import { sideEntrances } from '../src/sideStreets'
import { profileStreets } from '../src/streetProfiles'

import { city } from './lavacaChecks'

// The paving follows Downtown's bilinear terrain and avenue correction.
// The separate stair meshes raise the simulated floor at their treads.
function grade(x: number, z: number) {
  const t = city.world.terrain,
    u = (x - t.x) / t.step,
    v = (z - t.z) / t.step
  const i = Math.floor(v) * t.cols + Math.floor(u),
    s = u % 1,
    q = v % 1,
    a = t.heights
  const base =
    (a[i] * (1 - s) + a[i + 1] * s) * (1 - q) + (a[i + t.cols] * (1 - s) + a[i + t.cols + 1] * s) * q
  return avenueGrade(x, z, base)
}
const walk = new Batch(),
  lot = new Batch(),
  paint = new Batch()
westEighthStreet(walk, lot, grade)
westEighthStripes(paint, grade)
const concrete = new MeshBVH(walk.geo()),
  asphalt = new MeshBVH(lot.geo())
const ray = new Ray(new Vector3(), new Vector3(0, -1, 0))
function height(bvh: MeshBVH, u: number, v: number) {
  const [x, z] = avenue(u, v)
  ray.origin.set(x, 90, z)
  return bvh.raycastFirst(ray, FrontSide)?.point.y ?? -Infinity
}

function supported(bvh: MeshBVH, u: number, v: number) {
  const heightAbove = height(bvh, u, v) - grade(...avenue(u, v))
  assert.ok(Math.abs(heightAbove - 0.054) < 0.037, String([u, v, heightAbove]))
}

test('The West and Eighth curb meshes follow the parking and service entrances', () => {
  const world = profileStreets(clearRoads(city.world), city.world)
  for (const [id, sign, count] of [
    [289, -1, 3],
    [289, 1, 5],
    [274, 1, 1],
    [274, -1, 2],
    [273, 1, 4],
  ]) {
    const road = world.roads[id],
      fit = paving(road)!
    const batch = new Batch()
    curbLine(batch, road, world, grade)
    const mesh = new MeshBVH(batch.geo())
    const [[x, z], [a, b]] = road.p
    const d = Math.hypot(a - x, b - z),
      entries = sideEntrances(road, sign)!
    assert.equal(entries.length, count)
    for (const [lo, hi] of entries)
      for (let s = lo + 1.17; s <= hi - 1.17; s += 0.22) {
        const offset = fit.offset(s, sign * (road.w / 2 + 0.125))
        const X = x + ((a - x) * s + (b - z) * offset) / d,
          Z = z + ((b - z) * s - (a - x) * offset) / d
        ray.origin.set(X, 90, Z)
        const h = (mesh.raycastFirst(ray, DoubleSide)?.point.y ?? -Infinity) - grade(X, Z)
        if (id === 289 && s < 10 && h === -Infinity) {
          const [u, v] = inAvenue(X, Z)
          const support = Math.max(height(asphalt, u, v), height(concrete, u, v)) - grade(X, Z)
          assert.ok(Math.abs(support - 0.054) < 0.06, String([id, s, u, v, support]))
          continue
        }
        assert.ok(Math.abs(h - 0.083) < 0.032, String([id, s, h]))
      }
  }
})
test('Four two-way streets join a continuous turn around the planted core', () => {
  const display = profileStreets(clearRoads(city.world), city.world)
  const arms = display.roads.flatMap((r, i) => (westEighthBounds(r) ? [i] : []))
  assert.deepEqual(arms, [52, 243, 273, 274])
  for (const id of arms) {
    const r = display.roads[id]
    const [[x, z], [a, b]] = r.p,
      len = Math.hypot(a - x, b - z)
    const { start, end } = westEighthBounds(r)!
    const at = start || end
    for (const side of [-1, 1]) {
      const off = paving(r)!.offset(at, side * 2.55)
      const [u, v] = inAvenue(
        x + ((a - x) * at + (b - z) * off) / len,
        z + ((b - z) * at - (a - x) * off) / len
      )
      supported(asphalt, u, v)
    }
    const lane = westEighthLane(r)!
    assert.equal(lane.length, 2)
    for (const [x, z] of lane) assert.ok(Math.hypot(x + 848.2, z - 320.9) > 30.9)
  }
  const posts = westEighthSignPosts()
  for (let i = 0; i < 360; i++) {
    const angle = (i * Math.PI) / 180
    for (const r of [6.34, 7.9, 9.75]) {
      const u = -712.78 + r * Math.cos(angle),
        v = 561.26 + r * Math.sin(angle)
      supported(asphalt, u, v)
      assert.equal(height(concrete, u, v), -Infinity)
      const [x, z] = avenue(u, v)
      assert.ok(!city.blocked(x, z, 0.34))
      assert.ok(posts.every((p) => Math.hypot(p.x - x, p.z - z) > 1.25))
    }
  }
  for (const u of [-712.78, -717.93, -707.6]) {
    assert.ok(height(concrete, u, 561.26) - grade(...avenue(u, 561.26)) > 0.16)
    assert.equal(height(asphalt, u, 561.26), -Infinity)
  }
})
test('Detached drives, the west path, three terraces and the deck meet their natural grades', () => {
  for (const [u, v] of [
    [-729.33, 509.35],
    [-810.83, 489.11],
    [-781.78, 504.23],
    [-751.42, 514.56],
    [-811.13, 481.09],
    [-786.01, 496.58],
    [-784.74, 484.25],
    [-781.13, 482.83],
    [-763.45, 488.79],
    [-749.4, 545.62],
  ])
    supported(concrete, u, v)
  for (let u = -813.9; u < -806.12; u += 0.11) supported(concrete, u, 518.4)
  for (const [u, v] of [
    [-752.93, 482.4],
    [-803.38, 545.12],
    [-788.72, 465.65],
  ])
    supported(asphalt, u, v)
  assert.ok(
    paint.pos.every(Number.isFinite) && paint.idx.every((i) => i >= 0 && 3 * i < paint.pos.length)
  )
})
