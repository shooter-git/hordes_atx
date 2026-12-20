import rio from '../src/data/rioPaving.json'
import { pavingSheets } from '../src/sidePaving'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DoubleSide, FrontSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { avenue, inAvenue } from '../src/avenuePlan'
import { avenueGrade } from '../src/avenueGrade'
import { clearRoads } from '../src/clearance'
import { curbLine } from '../src/curbs'
import { hillShelters, westSeventhHillPlates } from '../src/westSeventhHillPlan'
import { westSeventhHillShelters } from '../src/westSeventhHillShelters'
import { westSeventhHillSignPosts } from '../src/westSeventhHillSigns'
import { Batch } from '../src/mesh'
import { westSeventhHillStreet, westSeventhHillStripes } from '../src/westSeventhHillStreet'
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
// The earlier Rio panel owns the last six metres of the drive.
pavingSheets([{ id: '506563' }, { id: '735287' }], walk, lot, grade, rio, 444)
westSeventhHillStreet(walk, lot, grade)
westSeventhHillStripes(paint, grade)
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

test('The West and Seventh curb meshes follow the parking and service entrances', () => {
  const world = profileStreets(clearRoads(city.world), city.world)
  for (const [id, sign, count] of [
    [699, -1, 1],
    [699, 1, 3],
    [974, 1, 1],
    [974, -1, 2],
    [243, 1, 2],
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
        if (id === 699 && (s < 11 || s > 94) && h === -Infinity) {
          const [u, v] = inAvenue(X, Z)
          const support = Math.max(height(asphalt, u, v), height(concrete, u, v)) - grade(X, Z)
          assert.ok(Math.abs(support - 0.054) < 0.06, String([id, s, u, v, support]))
          continue
        }
        assert.ok(Math.abs(h - 0.083) < 0.032, String([id, s, h]))
      }
  }
})

test('Each open shade footprint carries a two-sided roof and one plate overhead', () => {
  const plates = westSeventhHillPlates()
  const posts = westSeventhHillSignPosts().filter((p) => p.r > 0.1)
  assert.equal(plates.length, 4)
  assert.equal(posts.length, 24)
  const up = new Ray(new Vector3(), new Vector3(0, 1, 0))
  for (const near of [true, false]) {
    const g = new Batch()
    westSeventhHillShelters(g, grade, near)
    const roof = new MeshBVH(g.geo())
    for (const [i, row] of hillShelters.entries()) {
      const [poly, bottom, top] = plates[i]
      assert.deepEqual(poly, row.points)
      assert.ok(bottom !== null)
      for (const [x, z] of row.posts) {
        assert.ok(posts.some((p) => Math.hypot(p.x - x, p.z - z) < 0.001))
        const y = grade(x, z)
        up.origin.set(x, y - 0.18, z)
        const foot = roof.raycastFirst(up, DoubleSide)
        assert.ok(foot && foot.point.y < y + 0.12)
      }
      for (let j = 0; j < 10; j++)
        for (const t of [0.15, 0.5, 0.85])
          for (const s of [0.03, 0.45, 0.98]) {
            const [x, z] = row.at(s, (j + t) / 10)
            const [u, v] = inAvenue(x, z)
            supported(asphalt, u, v)
            const floor = height(asphalt, u, v)
            up.origin.set(x, floor + 1, z)
            const shade = roof.raycastFirst(up, FrontSide)
            assert.ok(
              shade && shade.point.y >= bottom - 0.01 && shade.point.y < top,
              String([row.id, u, v, shade?.point.y])
            )
            assert.ok(bottom - floor > 2.57, String([row.id, u, v, bottom - floor]))
            assert.ok(Math.abs(height(roof, u, v) - top) < 0.012)
          }
    }
    assert.ok(g.pos.every(Number.isFinite) && g.idx.every((i) => i >= 0 && 3 * i < g.pos.length))
  }
})

test('Both aisles and the connecting lane continue to Seventh with room for a car', () => {
  const posts = westSeventhHillSignPosts()
  const path = (u: number, v: number) => {
    supported(asphalt, u, v)
    const [x, z] = avenue(u, v)
    assert.ok(posts.every((p) => Math.hypot(p.x - x, p.z - z) - p.r > 1.1))
  }
  for (let v = 622; v < 651; v += 0.2) {
    path(-799.35, v)
    path(-779.43, v)
  }
  for (let u = -799.35; u < -779.43; u += 0.18) path(u, 651.87)
  for (let v = 651.87; v < 662.21; v += 0.16) path(-784.13, v)
  for (let u = -755.11; u < -719.15; u += 0.15) {
    const v = Math.min(641.22, 637.27 + Math.max(0, (u + 734) * 0.35))
    path(u, v)
  }
})

test('West footpaths and the Eighth refuge match the continuing surfaces', () => {
  for (const [u, v] of [
    [-812.18, 581.96],
    [-729.91, 626.74],
    [-726.85, 644.92],
    [-721.45, 582.56],
    [-813.56, 613.48],
    [-725.78, 607.05],
    [-811.03, 637.11],
    [-765.45, 658.84],
    [-722.29, 654.45],
    [-712.79, 580.29],
    [-755.77, 574.97],
    [-833.11, 645.28],
  ])
    supported(concrete, u, v)
  for (let u = -703.713; u < -702.31; u += 0.2)
    for (let v = 613.27; v < 614.88; v += 0.2) supported(asphalt, u, v)
  supported(asphalt, -759.96, 624.03)
  supported(asphalt, -771.64, 683.74)
  assert.ok(
    paint.pos.every(Number.isFinite) && paint.idx.every((i) => i >= 0 && 3 * i < paint.pos.length)
  )
})

test('The western flight joins the two through routes and the outer corner walk', () => {
  const world = profileStreets(clearRoads(city.world), city.world)
  for (const id of [699, 974]) {
    const road = world.roads[id],
      fit = paving(road)!
    const [[x, z], [a, b]] = road.p,
      len = Math.hypot(a - x, b - z)
    for (const side of [-1, 1]) {
      const at = (s: number) => {
        const offset = fit.offset(s, side * 1.58)
        return grade(
          x + ((a - x) * s + (b - z) * offset) / len,
          z + ((b - z) * s - (a - x) * offset) / len
        )
      }
      for (let j = 1; j <= 500; j++) {
        const previous = at((len * (j - 1)) / 500),
          next = at((len * j) / 500)
        assert.ok(Math.abs(previous - next) < 0.055, String([id, side, j, previous, next]))
      }
      const rise = at(len) - at(0)
      assert.ok(id === 699 ? rise > 1.25 : rise < -3.2, String([id, side, rise]))
    }
  }
  for (let v = 652; v <= 684; v += 0.5) {
    const z = (v - 992 * Math.sin(0.306)) / Math.cos(0.306)
    const low = grade(-992.02, z),
      high = grade(-991.98, z)
    assert.ok(Math.abs(high - low) < 0.02, String([v, low, high]))
  }
})

test('The map retains the displaced trees clear of both walls and the driveway', () => {
  const world = profileStreets(clearRoads(city.world), city.world)
  const trees = world.trees!.filter(([x, z]) => {
    const [u, v] = inAvenue(x, z)
    return u > -765 && u < -712 && v > 580 && v < 648
  })
  for (const [u, v] of [
    [-757.01, 588.02],
    [-731.66, 612.96],
    [-751.58, 633.11],
    [-728.86, 612.04],
  ]) {
    const [x, z] = avenue(u, v)
    assert.ok(
      trees.some(([a, b]) => Math.hypot(a - x, b - z) < 0.01),
      String([u, v])
    )
    assert.ok(!city.blocked(x, z, 0.36), String([u, v]))
  }
  for (let u = -755.11; u < -719.15; u += 0.33) {
    const v = Math.min(641.22, 637.27 + Math.max(0, (u + 734) * 0.35))
    const [x, z] = avenue(u, v)
    for (const [a, b] of trees) assert.ok(Math.hypot(a - x, b - z) > 1.6, String([u, v, a, b]))
  }
})
