import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DoubleSide, FrontSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { avenue } from '../src/avenuePlan'
import { clearRoads } from '../src/clearance'
import { curbLine } from '../src/curbs'
import { Batch } from '../src/mesh'
import { nuecesTenthStreet, nuecesTenthStripes } from '../src/nuecesTenthStreet'
import { paving } from '../src/pavedEdges'
import { sideEntrances } from '../src/sideStreets'
import { profileStreets } from '../src/streetProfiles'
import { westTenthStreet } from '../src/westTenthStreet'
import { city } from './lavacaChecks'

const walk = new Batch(),
  lot = new Batch(),
  paint = new Batch()
nuecesTenthStreet(walk, lot, city.ground)
nuecesTenthStripes(paint, city.ground)
const concrete = new MeshBVH(walk.geo()),
  asphalt = new MeshBVH(lot.geo())
const westLot = new Batch()
westTenthStreet(new Batch(), westLot, city.ground)
const circle = new MeshBVH(westLot.geo())
const ray = new Ray(new Vector3(), new Vector3(0, -1, 0))
function height(bvh: MeshBVH, u: number, v: number) {
  const [x, z] = avenue(u, v)
  ray.origin.set(x, 90, z)
  return bvh.raycastFirst(ray, FrontSide)?.point.y ?? -Infinity
}

test('The full pool deck is level and the stepped basin stays open to water', () => {
  for (let v = 271.41; v < 281.8; v += 0.2)
    for (const u of [-659.25, -657.48, -654.21]) {
      assert.ok(Math.abs(height(concrete, u, v) - 22.984) < 0.001, String([u, v]))
    }
  for (const [u, v] of [
    [-646.8, 267],
    [-644.01, 283.4],
    [-648, 287.4],
    [-655.04, 285],
    [-652, 272.3],
  ])
    assert.ok(Math.abs(height(concrete, u, v) - 22.984) < 0.001, String([u, v]))
  for (let v = 274.31; v < 286; v += 0.2)
    for (let u = -653.65; u < (v > 278 && v < 282.69 ? -643.75 : -647.18); u += 0.19) {
      assert.equal(height(concrete, u, v), -Infinity, String([u, v]))
      assert.equal(height(asphalt, u, v), -Infinity)
    }
})

test('Courtyard paving joins the parking approach and encloses six curb cuts', () => {
  const world = profileStreets(clearRoads(city.world), city.world)
  for (const [id, sign, count] of [
    [50, -1, 1],
    [100, 1, 2],
    [838, -1, 2],
    [992, 1, 1],
  ]) {
    const road = world.roads[id],
      fit = paving(road)!
    const batch = new Batch()
    curbLine(batch, road, world, city.ground)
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
        const h = (mesh.raycastFirst(ray, DoubleSide)?.point.y ?? -Infinity) - city.ground(X, Z)
        assert.ok(Math.abs(h - 0.083) < 0.032, String([id, s, h]))
      }
  }
  for (const [u, v] of [
    [-628.84, 245.21],
    [-625.57, 249.58],
    [-652.75, 333.03],
    [-627.34, 288.03],
    [-610.87, 320.38],
    [-659.7, 328],
    [-667.33, 303.52],
    [-673.35, 325.69],
    [-685.4, 326.82],
    [-697.54, 315.7],
  ]) {
    assert.ok(
      Math.abs(height(concrete, u, v) - city.ground(...avenue(u, v)) - 0.054) < 0.04,
      String([u, v])
    )
  }
  for (let u = -704; u < -673; u += 0.15)
    assert.ok(Number.isFinite(Math.max(height(asphalt, u, 295.63), height(circle, u, 295.63))), String(u))
  assert.ok(Number.isFinite(height(asphalt, -695, 307.51)))
  assert.ok(paint.pos.every(Number.isFinite) && paint.idx.length > 250)
})

test('Survey return 737039 fills the seam between the circle and the fitted Tenth carriageway', () => {
  for (const [u, v] of [
    [-687.49, 339.14],
    [-686.54, 338.32],
    [-684.17, 338.3],
  ])
    assert.ok(Number.isFinite(height(asphalt, u, v)), String([u, v]))
  // North return at Nueces and Eleventh, along the neighboring walk.
  for (const [u, v] of [
    [-608.91, 228.27],
    [-611.51, 229.83],
    [-608.71, 230.07],
  ])
    assert.ok(Number.isFinite(height(asphalt, u, v)), String([u, v]))
  for (let u = -691; u < -683.95; u += 0.09)
    for (const v of [341.22, 346.57]) {
      const h = Math.max(height(circle, u, v), height(asphalt, u, v))
      assert.ok(Math.abs(h - city.ground(...avenue(u, v)) - 0.054) < 0.069, String([u, v, h]))
    }
})

test('The sloped garage apron follows its tapered sides up to the W Tenth sill', () => {
  for (let u = -655.13; u < -650.51; u += 0.08)
    for (let v = 330.96; v < 333.55; v += 0.08) {
      const h = height(concrete, u, v) - city.ground(...avenue(u, v))
      assert.ok(Math.abs(h - 0.054) < 0.03, String([u, v, h]))
    }
})
