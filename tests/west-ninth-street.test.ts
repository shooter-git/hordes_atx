import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DoubleSide, FrontSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { avenue } from '../src/avenuePlan'
import { avenueGrade } from '../src/avenueGrade'
import { clearRoads } from '../src/clearance'
import { curbLine } from '../src/curbs'
import { nuecesNinthStreet } from '../src/nuecesNinthStreet'
import { Batch } from '../src/mesh'
import { westNinthStreet, westNinthStripes } from '../src/westNinthStreet'
import { paving } from '../src/pavedEdges'
import { sideEntrances } from '../src/sideStreets'
import { profileStreets } from '../src/streetProfiles'
import survey from '../src/data/westNinthPaving.json'
import { pavingSheets } from '../src/sidePaving'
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
westNinthStreet(walk, lot, grade)
westNinthStripes(paint, grade)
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

test('The rear lane joins both streets and serves the two surviving lots', () => {
  const crossing = new Batch()
  nuecesNinthStreet(new Batch(), crossing, grade)
  const join = new MeshBVH(crossing.geo())
  for (let u = -815.73; u < -718; u += 0.12)
    for (const v of [395.24, 396.4, 397.82]) {
      if (u < -722) supported(asphalt, u, v)
      else {
        // The lower infill from 0238 continues to the fitted Rio curb.
        const dz = Math.max(height(asphalt, u, v), height(join, u, v)) - grade(...avenue(u, v))
        assert.ok(Math.abs(dz - 0.009) < 0.036, String([u, v, dz]))
      }
    }
  for (const [u, v] of [
    [-775.51, 350.5],
    [-782, 374],
    [-767, 390],
    [-772.49, 393.8],
    [-765, 443],
    [-763, 421],
    [-775, 403],
  ])
    supported(asphalt, u, v)
  for (const [u, v] of [
    [-803, 382],
    [-771, 403],
    [-798, 385],
    [-789, 386],
  ]) {
    assert.equal(height(asphalt, u, v), -Infinity)
    supported(concrete, u, v)
  }
  assert.ok(
    paint.pos.every(Number.isFinite) && paint.idx.every((i) => i >= 0 && i * 3 < paint.pos.length)
  )
})

test('The West and Ninth curb meshes follow fifteen measured entrances', () => {
  const world = profileStreets(clearRoads(city.world), city.world)
  for (const [id, sign, count] of [
    [163, -1, 3],
    [163, 1, 4],
    [466, 1, 5],
    [466, -1, 3],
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
        assert.ok(Math.abs(h - 0.083) < 0.032, String([id, s, h]))
      }
  }
})

test('The private approaches and the west-facing low patio connect to the walks', () => {
  const hardscape = new Batch()
  pavingSheets(
    [{ id: '569514' }],
    hardscape,
    new Batch(),
    grade,
    { '569514': survey['569514'].filter((p) => p.kind === 0 || p.kind === 2 || p.kind === 4) },
    355
  )
  const slabs = new MeshBVH(hardscape.geo())
  for (const [u, v] of [
    [-801.62, 358.71],
    [-755.55, 355.37],
    [-725.27, 365.35],
    [-727.82, 384.01],
    [-805.71, 423.85],
    [-810.94, 408],
    [-777.99, 436.14],
    [-778.86, 415.16],
    [-724.44, 407],
    [-722.59, 428.3],
  ])
    supported(slabs, u, v)
  for (let u = -815.28; u < -807.27; u += 0.063)
    for (const v of [389.87, 390.43, 391.08]) supported(slabs, u, v)
  assert.ok(Math.abs(height(slabs, -807.37, 390.43) - 21.27) < 0.07)
  const high = height(concrete, -805.7, 386.25)
  assert.ok(high > 23.9 && high < 24.2, String(high))
})

test('The covered drive is paved to the lane and the opposite curb cuts have landings', () => {
  for (const u of [-761, -755]) for (let v = 386.47; v < 395; v += 0.071) supported(concrete, u, v)
  supported(concrete, -755.55, 358.72)
  for (const [u, v] of [
    [-831.31, 372.07],
    [-764.71, 457.87],
    [-767.71, 458.07],
    [-722.91, 458.27],
  ])
    supported(concrete, u, v)
  for (const [u, v] of [
    [-830.91, 381.07],
    [-828.71, 363.87],
    [-775.91, 458.27],
    [-828.11, 425.07],
  ])
    supported(asphalt, u, v)
  assert.ok(Number.isFinite(height(asphalt, -828.71, 337.47)))
})

test('West Avenue descends over six metres while the alley remains passable', () => {
  assert.ok(city.ground(...avenue(-822, 344)) - city.ground(...avenue(-822, 450)) > 6.26)
  for (let u = -815; u < -718; u += 0.1) {
    const rise = city.ground(...avenue(u + 0.1, 396.4)) - city.ground(...avenue(u, 396.4))
    assert.ok(Math.abs(rise) < 0.04, String([u, rise]))
  }
})
