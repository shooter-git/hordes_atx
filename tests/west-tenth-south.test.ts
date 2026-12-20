import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Mesh, MeshBasicMaterial, DoubleSide, Raycaster, Vector3 } from 'three'
import { avenue as a } from '../src/avenuePlan'
import { clearRoads, inLane } from '../src/clearance'
import { profileStreets } from '../src/streetProfiles'
import { curbLine } from '../src/curbs'
import { Batch } from '../src/mesh'
import { Planting } from '../src/trees'
import { tenthGarden, rioBeds } from '../src/tenthGarden'
import { westTenthSouth } from '../src/westTenthSouth'
import {
  isWestTenthSouth,
  westTenthSouthPosts,
  fronts,
  southParts,
  southTop,
  tread,
  basement,
  decks,
} from '../src/westTenthSouthPlan'
import type { Point } from '../src/world'
import { city, down } from './lavacaChecks'

const group = city.world.buildings.filter((b) => isWestTenthSouth(b.id))
const sample: Record<string, Point[]> = {
  '569734': [
    [-799.069, 315.981],
    [-794.95, 318.45],
    [-797.4, 319.15],
    [-793.41, 319.77],
    [-795.56, 318.005],
    [-789.22, 311.14],
  ],
  '588672': [
    [-761.111, 312.073],
    [-758.46, 309.2],
  ],
  '676753': [
    [-737.78, 319.783],
    [-741.415, 317.402],
  ],
  '718140': [
    [-736.412, 301.66],
    [-743.885, 296.965],
  ],
}
function floor(g: Batch) {
  const m = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide }))
  return ([x, z]: Point, y = 45) =>
    new Raycaster(new Vector3(x, y, z), down).intersectObject(m, false)[0]?.point.y
}
const area = (p: Point[]) =>
  p.reduce((s, [x, z], i) => s + x * p[(i + 1) % p.length][1] - z * p[(i + 1) % p.length][0], 0) * 0.5
test('South porches are carved out of the correct survey and south Rio has a planted center', () => {
  assert.equal(group.length, 4)
  for (const b of group) {
    const { body, porch } = southParts(b)
    assert.ok(Math.abs(area(body) + area(porch) - area(b.p)) < 0.001, b.id)
  }
  const w = profileStreets(clearRoads(city.world), city.world)
  assert.equal(inLane(w, ...a(-711.27, 343.34)), false)
  assert.equal(inLane(w, ...a(-711.27, 315)), true)
})
for (const b of group)
  for (const near of [false, true]) {
    test(
      'West Tenth exterior, roof, porch and stair contact ' + b.id + ' ' + (near ? 'near' : 'far'),
      () => {
        const f = fronts[b.id],
          g = new Batch(),
          light = new Batch()
        westTenthSouth(b, g, city.ground, near, 0.5, light)
        assert.ok(g.pos.every(Number.isFinite) && g.uv.every(Number.isFinite))
        assert.equal(g.uv.length * 3, g.pos.length * 2)
        const V = (j: number) => new Vector3().fromArray(g.pos, 3 * g.idx[j])
        for (let j = 0; j < g.idx.length; j += 3) {
          const p = V(j)
          assert.ok(
            V(j + 1)
              .sub(p)
              .cross(V(j + 2).sub(p))
              .lengthSq() > 1e-16,
            'zero area at ' + p.toArray()
          )
        }
        const height = floor(g)
        for (const [u, v] of sample[b.id]) {
          const q = a(u, v),
            y = southTop(b.id, u, v)
          assert.ok(Math.abs(height(q) - y) < 0.06, b.id + ' roof ' + [u, v, y, height(q)])
          assert.ok(Math.abs(city.roofTop(...q, 48)!.y - y) < 0.06)
        }
        for (let j = 0; j < f.n; j++)
          for (const off of [-0.25, 0.25]) {
            const q = f.at(f.door + off * f.w, (j + 0.5) * tread)
            // At the rear cottage the top tread abuts a closed door.
            assert.equal(city.blocked(...q, 0.34), !f.depth && j === 0)
            assert.ok(Math.abs(height(q, f.y + 0.32) - city.ground(...q)) < 0.004, b.id + ' step ' + j)
          }
        const posts = westTenthSouthPosts(b)
        const blocked = ([x, z]: Point) => posts.some((p) => Math.hypot(p.x - x, p.z - z) < 0.32 + p.r)
        if (b.id === '569734') {
          for (let d = 0; d < f.n * tread; d += 0.1)
            for (const s of [-1, -0.5, 0, 0.5, 1])
              assert.equal(blocked(f.at(f.door + s * 0.5 * f.w, d)), Number.isInteger(s))
          for (let i = 0; i <= 11; i++) {
            const u = -803.52 + 0.31 * (i + 0.5)
            assert.ok(Math.abs(height(a(u, 306.82), 26.51) - basement(u)) < 0.004)
          }
        }
        if (['676753', '718140'].includes(b.id)) {
          const [p] = decks[b.id === '676753' ? 0 : 1]
          if (b.id === '676753') {
            assert.ok(blocked([(p[3][0] + p[4][0]) / 2, (p[3][1] + p[4][1]) / 2]))
            assert.ok(Math.abs(city.ground(...a(-744.4, 327.08)) - 25.93) < 0.001)
          }
          const [l, r] = p.slice(-2)
          assert.ok(blocked([(l[0] + r[0]) * 0.5, (l[1] + r[1]) * 0.5]))
        }
        console.log(b.id, near, g.idx.length / 3, light.idx.length / 3)
      }
    )
  }
test('The offset lower flight walks up to the garden and ends before the asphalt', () => {
  const g = new Batch(),
    plants = new Planting()
  tenthGarden(g, city.ground, plants)
  rioBeds(g, city.ground, plants)
  const height = floor(g)
  for (let j = 0; j < 5; j++) {
    const q = a(-794.8, 334.84 + 0.36 * (j + 0.5))
    assert.ok(Math.abs(height(q) - city.ground(...q)) < 0.004)
  }
  assert.equal(height(a(-794.8, 336.69)), undefined)
  for (const u of [-795.3, -794.8, -794.3])
    assert.ok(Math.abs(city.ground(...a(u, 336.65)) - city.ground(...a(u, 336.6))) < 0.29)
  const curb = new Batch()
  const display = profileStreets(clearRoads(city.world), city.world)
  curbLine(curb, display.roads[1273], display, city.ground)
  const rim = floor(curb)
  for (const u of [-796, -795.6, -794.8, -794, -793.6]) {
    const covered = Array.from({ length: 30 }, (_, k) => rim(a(u, 335.8 + 0.05 * k))).some(
      Number.isFinite
    )
    assert.equal(covered, Math.abs(u + 794.8) > 0.91, 'curb beside step ' + u)
  }
  console.log('Beds', g.idx.length / 3)
})
