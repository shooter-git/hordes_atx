import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DoubleSide, FrontSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { avenue } from '../src/avenuePlan'
import { clearRoads } from '../src/clearance'
import { curbLine } from '../src/curbs'
import { Batch } from '../src/mesh'
import { nuecesNinthStreet, nuecesNinthStripes } from '../src/nuecesNinthStreet'
import { paving } from '../src/pavedEdges'
import { sideEntrances } from '../src/sideStreets'
import { profileStreets } from '../src/streetProfiles'
import survey from '../src/data/nuecesNinthPaving.json'
import { pavingSheets } from '../src/sidePaving'
import { city } from './lavacaChecks'

const walk = new Batch(),
  lot = new Batch(),
  paint = new Batch()
nuecesNinthStreet(walk, lot, city.ground)
nuecesNinthStripes(paint, city.ground)
const concrete = new MeshBVH(walk.geo()),
  asphalt = new MeshBVH(lot.geo())
const ray = new Ray(new Vector3(), new Vector3(0, -1, 0))
function height(bvh: MeshBVH, u: number, v: number) {
  const [x, z] = avenue(u, v)
  ray.origin.set(x, 90, z)
  return bvh.raycastFirst(ray, FrontSide)?.point.y ?? -Infinity
}

function supported(bvh: MeshBVH, u: number, v: number) {
  const heightAbove = height(bvh, u, v) - city.ground(...avenue(u, v))
  assert.ok(Math.abs(heightAbove - 0.054) < 0.037, String([u, v, heightAbove]))
}

test('The paved lane connects the four lots and reaches both streets', () => {
  for (let u = -705.1; u < -609.25; u += 0.18)
    for (const v of [395.69, 397.34, 398.98]) supported(asphalt, u, v)
  for (const [u, v] of [
    [-669.36, 386.92],
    [-655.46, 389.83],
    [-685.5, 405.28],
    [-663.39, 405.87],
  ])
    supported(asphalt, u, v)
  for (const [u, v] of [
    [-721.71, 396.88],
    [-721.11, 446.45],
    [-610.16, 395.11],
  ])
    assert.ok(Number.isFinite(height(asphalt, u, v)), String([u, v]))
  assert.ok(paint.pos.every(Number.isFinite) && paint.idx.length > 250)
})

test('Both alley ends and the garage and driveway mouths have lowered returns', () => {
  const world = profileStreets(clearRoads(city.world), city.world)
  for (const [id, sign, count] of [
    [828, -1, 1],
    [828, 1, 1],
    [463, 1, 2],
    [962, -1, 1],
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
})

test('House links, the opposite Rio walk and the three drives have solid paving underfoot', () => {
  const hardscape = new Batch()
  pavingSheets(
    [{ id: '484770' }],
    hardscape,
    new Batch(),
    city.ground,
    { '484770': survey['484770'].filter((p) => p.kind === 0 || p.kind === 2) },
    355
  )
  const slabs = new MeshBVH(hardscape.geo())
  for (const [u, v] of [
    [-691.46, 357.44],
    [-676.3, 358.7],
    [-654.16, 359.9],
    [-681.96, 386.94],
    [-655.94, 380.44],
    [-696.79, 382.65],
    [-645.35, 440.77],
    [-669.72, 425.22],
    [-718.45, 428.46],
    [-721.47, 353.29],
    [-728.9, 351.13],
    [-627.08, 407.89],
    [-674.05, 436.01],
  ]) {
    supported(concrete, u, v)
    supported(slabs, u, v)
  }
  for (let u = -615.06; u < -613.2; u += 0.092)
    for (let v = 380.04; v < 386.2; v += 0.093) supported(slabs, u, v)
})
