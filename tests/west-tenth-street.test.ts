import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FrontSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { avenue, inAvenue } from '../src/avenuePlan'
import { clearRoads, inLane } from '../src/clearance'
import { lampSites } from '../src/lampSites'
import { Batch } from '../src/mesh'
import { sideEntrances, sideRoads, sideIndex } from '../src/sideStreets'
import { profileStreets } from '../src/streetProfiles'
import { westTenthStreet, westTenthStripes } from '../src/westTenthStreet'
import { westTenthBounds } from '../src/westTenthRoad'
import { city } from './lavacaChecks'

const walk = new Batch(),
  parking = new Batch(),
  paint = new Batch()
westTenthStreet(walk, parking, city.ground)
westTenthStripes(paint, city.ground)
const surface = new MeshBVH(walk.geo()),
  road = new MeshBVH(parking.geo())
const ray = new Ray(new Vector3(), new Vector3(0, -1, 0))
const display = profileStreets(clearRoads(city.world), city.world)

function rise(mesh: MeshBVH, u: number, v: number) {
  const [x, z] = avenue(u, v)
  ray.origin.set(x, 90, z)
  const face = mesh.raycastFirst(ray, FrontSide)
  return face ? face.point.y - city.ground(x, z) : -Infinity
}
function asphalt(u: number, v: number) {
  const h = rise(road, u, v)
  assert.ok(Math.abs(h - 0.054) < 0.07, String([u, v, h]))
  assert.ok(rise(surface, u, v) < h + 0.01, String([u, v]))
}

test('Both traffic directions pass each island and the brick apron encloses an open tree bed', () => {
  for (let i = 0; i < 360; i++) {
    const a = (i * Math.PI) / 180
    for (const r of [6.34, 8, 9.26]) asphalt(-711.22 + r * Math.cos(a), 343.33 + r * Math.sin(a))
  }
  for (let t = 0; t <= 1; t += 0.01) {
    // Two lanes pass the four tapered noses and meet the wide central annulus.
    for (const v of [340.7, 345.58]) asphalt(-737.28 + t * 18, v)
    for (const v of [341.05, 346.12]) asphalt(-703.3 + t * 19.2, v)
    for (const u of [-713.72, -707.98]) asphalt(u, 317.59 + t * 18)
    for (const u of [-713.84, -708.81]) asphalt(u, 351.15 + t * 18.7)
  }
  for (const [u, v] of [
    [-711.21, 343.3],
    [-716.23, 343.27],
    [-711.2, 360],
    [-710.91, 325],
    [-732, 343],
    [-696, 343.4],
  ]) {
    assert.ok(rise(surface, u, v) > 0.15, String([u, v]))
    assert.equal(rise(road, u, v), -Infinity)
  }
})
test('The block reaches the West Eleventh grade at all nine low samples and spans the alley', () => {
  for (const [u, v] of [
    [-807.953, 242.053],
    [-807.153, 242.053],
    [-805.153, 242.053],
    [-807.953, 242.453],
    [-807.953, 244.053],
    [-807.553, 244.053],
    [-807.153, 244.053],
    [-797.953, 244.053],
    [-787.553, 244.053],
  ]) {
    const h = rise(surface, u, v)
    assert.ok(Math.abs(h - 0.054) < 0.04, String([u, v, h]))
  }
  for (let u = -815.21; u < -716.79; u += 0.19) for (const v of [287.2, 288.47, 290.22]) asphalt(u, v)
  for (const [u, v] of [
    [-813, 265.45],
    [-747, 246],
    [-721, 270],
    [-778, 295.3],
    [-748, 284],
  ])
    asphalt(u, v)
})
test('Four shortened arms retain their endpoints, cuts and a continuous approach', () => {
  assert.deepEqual(
    display.roads.flatMap((r, i) => (westTenthBounds(r) ? [i] : [])),
    [50, 828, 838, 1273]
  )
  for (const id of [50, 828, 838, 1273]) {
    const r = display.roads[id]
    assert.deepEqual(r.p, city.world.roads[id].p)
    const { start, end } = westTenthBounds(r)!
    assert.ok(end - start > 70)
    const [[x, z], [a, b]] = r.p
    const k = (start || end) / Math.hypot(a - x, b - z)
    const [u, v] = inAvenue(x + (a - x) * k, z + (b - z) * k)
    assert.ok(Number.isFinite(rise(road, u, v)), String([id, u, v]))
  }
})
test('Fitted light poles avoid roadway edges, through alleys and the four splitter islands', () => {
  for (const id of [50, 254, 1273]) {
    const r = display.roads[id]
    assert.equal(sideRoads[sideIndex(r) - 16].id, id)
    const [[x, z], [X, Z]] = r.p,
      len = Math.hypot(X - x, Z - z)
    let count = 0
    lampSites(display, r, 1, (s, t, side) => {
      const a = x + ((X - x) * s + (Z - z) * t) / len,
        b = z + ((Z - z) * s - (X - x) * t) / len
      assert.ok(!inLane(display, a, b) && !city.blocked(a, b, 0.2))
      assert.ok((westTenthBounds(r)?.start ?? 0) < s)
      assert.ok(!sideEntrances(r, side)?.some(([l, h]) => s > l - 0.9 && s < h + 0.9))
      count++
    })
    assert.equal(count, 6)
  }
  for (const g of [walk, parking, paint]) {
    assert.ok(g.pos.length && g.pos.every(Number.isFinite))
    assert.ok(g.idx.every((i) => i >= 0 && 3 * i < g.pos.length))
  }
})
