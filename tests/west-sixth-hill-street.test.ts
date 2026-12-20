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
import { westSeventhHillStreet } from '../src/westSeventhHillStreet'
import { approaches } from '../src/junction'
import { direction, westSixthExit } from '../src/northStreets'
import { westSixthHillSignPosts, westSixthHillBeds } from '../src/westSixthHillSigns'
import { Batch } from '../src/mesh'
import { westSixthHillStreet, westSixthHillStripes } from '../src/westSixthHillStreet'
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
// Survey strips on Seventh and Rio meet both new sides of this block.
pavingSheets([{ id: '506563' }, { id: '735287' }], walk, lot, grade, rio, 444)
westSeventhHillStreet(walk, lot, grade)
westSixthHillStreet(walk, lot, grade)
westSixthHillStripes(paint, grade)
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

const world = profileStreets(clearRoads(city.world), city.world)
function stations(id: number) {
  const road = world.roads[id],
    fit = paving(road)!
  const [[x, z], [X, Z]] = road.p,
    len = Math.hypot(X - x, Z - z)
  function at(s: number, side: number) {
    const d = fit.offset(s, side)
    return [x + ((X - x) * s + (Z - z) * d) / len, z + ((Z - z) * s - (X - x) * d) / len] as const
  }
  return { road, fit, len, at }
}

test('Both West Avenue lanes and all four westbound Sixth Street lanes keep a smooth grade', () => {
  for (const id of [359, 475, 474, 974]) {
    const { road, at, len } = stations(id)
    assert.equal(direction(road), id === 475 ? 1 : 0)
    const lanes = id === 475 ? [-4.575, -1.525, 1.525, 4.575] : [-1.5, 1.5]
    for (const d of lanes) {
      const start = grade(...at(0, d)),
        end = grade(...at(len, d))
      const change = end - start
      if (id === 475 || id === 974) assert.ok(change < -2.7)
      else assert.ok(change > 1.03)
      let previous = start
      for (let k = 1; k <= 550; k++) {
        const point = at((k * len) / 550, d)
        const h = grade(...point)
        assert.ok(Math.abs(h - previous) < 0.055, String([id, d, k, h, previous]))
        assert.ok(!city.blocked(...point, 0.27), String([id, d, k, inAvenue(...point)]))
        previous = h
      }
    }
  }
  assert.deepEqual(world.roads.filter(westSixthExit), [world.roads[360]])
  assert.equal(direction(world.roads[360]), 1)
  assert.equal(direction(world.roads[331]), 0)
  const s = approaches(world, world.roads[475], 1)
  assert.ok(s.start && s.end)
  assert.ok(approaches(world, world.roads[359], 1).start)
  assert.ok(approaches(world, world.roads[474], 1).start)
})

test('The two alley mouths and the open parking lots have lowered curbs', () => {
  for (const [id, sign, count] of [
    [359, -1, 1],
    [359, 1, 1],
    [474, 1, 3],
    [475, 1, 2],
  ]) {
    const { road, at } = stations(id)
    const mesh = new Batch()
    curbLine(mesh, road, world, grade)
    const bvh = new MeshBVH(mesh.geo())
    const entries = sideEntrances(road, sign)!
    assert.equal(entries.length, count)
    for (const [lo, hi] of entries)
      for (let j = lo + 1; j < hi - 1; j += 0.2) {
        const [x, z] = at(j, sign * (road.w / 2 + 0.126))
        ray.origin.set(x, 90, z)
        const offset = (bvh.raycastFirst(ray, DoubleSide)?.point.y ?? -Infinity) - grade(x, z)
        assert.ok(Math.abs(offset - 0.083) < 0.033, String([id, j, sign, offset]))
      }
  }
})

test('The West Avenue parking recess widens the east curb only', () => {
  const { at, road } = stations(359)
  const width = (s: number) => {
    const [x, z] = at(s, road.w / 2),
      [a, b] = at(s, -road.w / 2)
    return Math.hypot(a - x, b - z)
  }
  assert.ok(width(20) > 16.1 && width(59) < 12.18)
  const [u] = inAvenue(...at(20, 0))
  assert.ok(u > -824 && u < -823)
})

test('A vehicle-width corridor crosses the alley on a continuous paved surface', () => {
  const posts = westSixthHillSignPosts()
  for (let u = -817.85; u < -719.35; u += 0.14) {
    const v = 723.14 + (u + 823.45) * 0.0066
    const [x, z] = avenue(u, v)
    assert.ok(!city.blocked(x, z, 1.12), String([u, v]))
    for (const p of posts) assert.ok(Math.hypot(x - p.x, z - p.z) > 1.32, String([u, v, p]))
    for (const [a, b] of world.trees!)
      if (Math.abs(x - a) < 1.9) assert.ok(Math.hypot(a - x, b - z) > 1.75)
    for (const t of [-1, 0, 1]) {
      const h =
        Math.max(height(concrete, u, v + t), height(asphalt, u, v + t)) - grade(...avenue(u, v + t))
      assert.ok(Math.abs(h - 0.054) < 0.039, String([u, v, t, h]))
    }
  }
})

test('Sidewalks, aprons and parking aisles continue across both shared panel edges', () => {
  for (const [u, v] of [
    [-811.38, 743.87],
    [-811.36, 697.98],
    [-723.15, 708.42],
    [-803.54, 736.25],
    [-725.19, 691.68],
    [-791.61, 678.93],
    [-724.36, 678.89],
    [-800.56, 787.58],
    [-703.89, 754.66],
    [-766.1, 789.03],
    [-814.98, 730.79],
  ])
    supported(concrete, u, v)
  for (const [u, v] of [
    [-801.99, 712.86],
    [-744.98, 710.97],
    [-748.94, 686.06],
    [-759.42, 683.89],
    [-734.74, 682.08],
  ])
    supported(asphalt, u, v)
  assert.ok(paint.pos.length > 1000 && paint.pos.every(Number.isFinite))
})

test('The low beds clear the front steps, approach walks and the alley', () => {
  let west = 0,
    east = 0,
    bulbs = 0
  westSixthHillBeds(
    {
      shrub([x, y, z], radius, height) {
        const [u, v] = inAvenue(x, z)
        assert.ok(height > 0 && height < 0.56)
        assert.ok(Math.abs(grade(x, z) + 0.066 - y) < 0.001)
        if (u < -790) {
          assert.ok(Math.abs(u + 801.65) > 1.47 + radius * 1.65)
          assert.ok(v + radius * 1.5 < 681.9)
          if (u < -802) {
            west++
            assert.ok(u > -810.5 && v - radius * 1.5 > 679.7)
          } else {
            east++
            assert.ok(u + radius * 1.5 < -796.3 && v - radius * 1.5 > 681.09)
          }
        } else {
          bulbs++
          assert.ok(v + radius * 1.5 < 721.24)
        }
      },
    },
    grade
  )
  assert.deepEqual([west, east, bulbs], [13, 8, 20])
})

test('Both paving sheets follow the same garage ramp across West Avenue', () => {
  for (let v = 683.51; v < 690.31; v += 0.12)
    for (let u = -834.65; u < -832.27; u += 0.12) {
      const h = height(concrete, u, v) - city.ground(...avenue(u, v))
      assert.ok(Math.abs(h - 0.046) < 0.09, String([u, v, h]))
    }
})
