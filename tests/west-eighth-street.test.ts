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

test('Incoming and outgoing tire tracks clear each splitter nose all the way to the turn', () => {
  // Trace the two sides independently where south Rio bends at the island.
  const lanes = [
    [
      [-732.8, 558.52],
      [-719.52, 558.52],
    ],
    [
      [-732.8, 564.65],
      [-719.52, 564.65],
    ],
    [
      [-690.1, 559.24],
      [-705.52, 559.24],
    ],
    [
      [-690.1, 563.64],
      [-705.52, 563.64],
    ],
    [
      [-714.14, 535.2],
      [-714.14, 545.3],
      [-715.22, 549],
      [-715.22, 554.16],
    ],
    [
      [-709.3, 535.2],
      [-709.3, 554.16],
    ],
    [
      [-715.54, 568.4],
      [-715.54, 573],
      [-714.34, 578],
      [-714.34, 582.5],
    ],
    [
      [-709.53, 568.4],
      [-709.53, 573],
      [-710.75, 578],
      [-710.75, 582.5],
    ],
  ]
  const fixtures = westEighthSignPosts()
  for (const line of lanes)
    for (let j = 0; j < line.length - 1; j++) {
      const [x, z] = line[j],
        [a, b] = line[j + 1]
      const len = Math.hypot(a - x, b - z)
      for (let i = 0; i <= Math.ceil(len * 5); i++) {
        const k = i / Math.ceil(len * 5)
        const [X, Z] = avenue(x + k * (a - x), z + k * (b - z))
        assert.ok(fixtures.every((p) => Math.hypot(X - p.x, Z - p.z) > 1.12))
        for (const s of [-0.79, 0.79]) {
          const u = x + k * (a - x) + (s * (z - b)) / len,
            v = z + k * (b - z) + (s * (a - x)) / len
          supported(asphalt, u, v)
          assert.equal(height(concrete, u, v), -Infinity)
        }
      }
    }
})

test('The two drives stop on opposite grades of the retaining bank', () => {
  const bank = westEighthSignPosts().filter((p) => p.r > 0.1)
  function clearance(u: number, v: number) {
    const [x, z] = avenue(u, v)
    return Math.min(...bank.map((p) => Math.hypot(p.x - x, p.z - z) - p.r))
  }
  for (const [u, v] of [
    [-777.58, 488],
    [-775.88, 502],
    [-775.61, 506],
  ]) {
    assert.ok(clearance(u, v) < 0)
    for (const d of [-0.47, 0.47]) {
      const h = grade(...avenue(u + d, v))
      const top = Math.max(height(concrete, u + d, v), height(asphalt, u + d, v))
      assert.ok(Math.abs(top - h - 0.054) < 0.045, String([u, v, d, top, h]))
      assert.ok(d < 0 ? h < 19 : h > 20)
    }
  }
  for (let u = -786; u < -777; u += 0.17) assert.ok(clearance(u, 505) > 1)
  for (let v = 465; v < 505; v += 0.18) assert.ok(clearance(-773.53, v) > 1)
  for (let u = -775.25; u < -768.5; u += 0.15) {
    assert.ok(clearance(u, 509.16) < 0.015)
    assert.ok(grade(...avenue(u, 508.8)) > grade(...avenue(u, 509.55)) + 0.84)
  }
})

test('The smaller Rio panels and diagonal alley reach the opposite curb', () => {
  for (const [u, v] of [
    [-705.313, 463.27],
    [-705.313, 547.27],
    [-704.713, 477.67],
    [-705.513, 493.27],
    [-832.513, 567.87],
    [-701.313, 568.07],
    [-705.313, 550.67],
  ])
    supported(concrete, u, v)
  for (const [u, v] of [
    [-703.513, 505.87],
    [-706.513, 536.07],
  ])
    supported(asphalt, u, v)
})

test('West Avenue movement follows the rendered road west of the previous grade boundary', () => {
  for (const [u, v] of [[-823.31, 567.16], [-827.4, 550.16], [-823.5, 526.86]]) {
    const [x, z] = avenue(u, v)
    assert.ok(Math.abs(city.ground(x, z) - grade(x, z)) < 0.001, [u, v].join())
  }
})
