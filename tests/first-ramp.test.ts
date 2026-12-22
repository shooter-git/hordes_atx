import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { init } from '@dimforge/rapier3d-compat'
import {
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Vector3,
  Raycaster,
  type BufferGeometry,
} from 'three'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { avenue } from '../src/avenuePlan'
import { ashton, congress100, firstWestPlates } from '../src/firstWestPlan'
import {
  firstRampGround,
  firstRampObstacles,
  firstRampBlocks,
  rampY,
  rampWalls,
} from '../src/firstRampPlan'
import { firstRamp, refineFirstRamp, firstRampTerrain } from '../src/firstRamp'
import { coarseIndices } from '../src/terrainBands'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const data = { terrain: world.terrain, water: [], roads: [] }
const raw = new City({ ...data, buildings: [] })
const ground = (x: number, z: number) => firstRampGround(x, z, raw.ground(x, z))
const grade = (u: number, v: number) => ground(...avenue(u, v))
const fixtures = [...firstRampObstacles(ashton), ...firstRampObstacles(congress100)]
const blocks = world.buildings.flatMap((b) =>
  firstWestPlates(b)
    .filter(([, h]) => h === null)
    .map(([p, , h]) => ({ p, h, id: 'block' }))
)
const collision = new City({ ...data, buildings: [...blocks, ...fixtures] })

test('the parking profile and upper alley are independent right up to the closed portal', () => {
  for (const [v, y, Y] of [
    [1282.51, 10.3, 13.54],
    [1286, 10.7, 13.5],
    [1292, 11.3, 13.3],
    [1297, 11.9, 13.2],
    [1302, 12.2, 13],
    [1309, 12.4, 12.8],
    [1316, 12.5, 12.5],
  ]) {
    assert.ok(Math.abs(grade(-116, v) - y) < 0.092)
    assert.ok(Math.abs(grade(-108, v) - Y) < 0.092)
  }
  assert.ok(grade(-116, 1281.72) > 13.56)
  assert.ok(Math.abs(grade(-74, 1272) - 13.64) < 0.05)
  assert.ok(Math.abs(grade(-65, 1272) - 13.5) < 0.04)
  assert.ok(Math.abs(grade(-57, 1272) - 13.37) < 0.05)
  for (const [u, v] of [
    [-137, 1286],
    [-80, 1263],
    [-39, 1270],
    [-110, 1320],
    [0, 0],
  ])
    assert.equal(grade(u, v), raw.ground(...avenue(u, v)))
  for (let v = 1282.5; v < 1317; v += 0.191)
    assert.ok(Math.abs(grade(-117, v + 0.191) - grade(-117, v)) < 0.025)
})
test('vehicle sweeps stop at header and side walls and both approaches remain open', async () => {
  await init()
  function move(u: number, v: number, U: number, V: number, r: number) {
    const [x, z] = avenue(u, v),
      [X, Z] = avenue(U, V)
    return collision.sweep({ x, y: ground(x, z), z }, X - x, Z - z, r)
  }
  for (const x of [-118.7, -114.74]) {
    for (let v = 1316; v > 1285; v -= 0.557) assert.equal(move(x, v, x, v - 0.557, 1.43), false)
    assert.equal(move(x, 1285, x, 1279, 1.43), true)
  }
  for (let v = 1284; v < 1313; v += 2.378) {
    assert.equal(move(-116, v, -109, v, 0.4), true)
    assert.equal(move(-116, v, -123, v, 0.4), true)
  }
  for (let v = 1231; v < 1315; v += 0.77) assert.equal(move(-108.33, v, -108.33, v + 0.77, 1.68), false)
  for (const s of [-1, 1]) {
    assert.equal(move(-73.5, 1273, -66.93, 1273, 0.46), false)
    assert.equal(move(-66.93, 1273, -56.64, 1273 + s * 10.29, 0.46), false)
  }
  assert.equal(move(-67.2, 1273, -61, 1273, 0.44), true)
  assert.equal(collision.blocked(...avenue(-160.69, 1231.09), 0.35), true)
})
test('the garage blocks sight at the concrete top regardless of which ground profile was sampled', () => {
  for (const [i, [u, U]] of rampWalls.entries()) {
    for (const t of [0.03, 0.97]) {
      const [x, z] = avenue(u + (U - u) * t, 1287.5)
      const blocked = (y: number) => firstRampBlocks('first-ramp-wall-' + i, x, z, y, ground(x, z), 1)
      assert.ok(blocked(13.65))
      assert.ok(!blocked(15.1))
    }
  }
  assert.ok(firstRampBlocks('first-ramp-portal', ...avenue(-116, 1282.21), 14.89, 10.27, 4.68))
  assert.ok(!firstRampBlocks('first-ramp-portal', ...avenue(-116, 1282.11), 14.91, 13.66, 4.68))
})
function land(Z: number, coarse: boolean) {
  const x = -580,
    g = new PlaneGeometry(240, 240, 24, 24)
  for (let i = 0; i < 625; i++) {
    const X = x + (i % 25) * 10,
      z = Z + Math.floor(i / 25) * 10
    g.attributes.position.setXYZ(i, X, raw.ground(X, z) - 0.085, z)
  }
  const index = coarseIndices(24, 24, (i, j) => refineFirstRamp(x + 10 * i, Z + 10 * j))
  const far = Array.from(firstRampTerrain(g, index, ground))
  if (coarse) g.setIndex(far)
  return g
}
function query(g: BufferGeometry) {
  const m = new Mesh(g, new MeshBasicMaterial({ side: DoubleSide })),
    ray = new Raycaster()
  return (u: number, v: number) => {
    const [x, z] = avenue(u, v)
    ray.set(new Vector3(x, 20, z), new Vector3(0, -1, 0))
    return ray.intersectObject(m)[0]?.point.y
  }
}
for (const near of [false, true])
  test(
    'paving and soil meet across the terrain seam and measured retaining walls ' +
      (near ? 'near' : 'far'),
    () => {
      const n = land(960, !near),
        s = land(1200, !near)
      const north = query(n),
        south = query(s)
      const g = new Batch()
      firstRamp(ashton, g, ground, near)
      firstRamp(congress100, g, ground, near)
      assert.ok(g.idx.length / 3 < (near ? 5800 : 1920))
      assert.ok(g.pos.every(Number.isFinite) && g.uv.every(Number.isFinite))
      const vertex = (i: number) => new Vector3().fromArray(g.pos, g.idx[i] * 3)
      for (let i = 0; i < g.idx.length; i += 3) {
        const a = vertex(i),
          b = vertex(i + 1).sub(a),
          c = vertex(i + 2).sub(a)
        assert.ok(b.cross(c).lengthSq() > 1e-10, 'collapsed triangle ' + i / 3)
      }
      const road = query(g.geo())
      for (let v = 1282.31; v < 1314.7; v += 0.502)
        for (const u of [-120.86, -118.12, -115.81, -112.59]) {
          const terrain = (avenue(u, v)[1] < 1200 ? north : south)(u, v)
          assert.ok(terrain < rampY(v) - 0.076, [u, v, terrain].join())
          assert.ok(Math.abs(road(u, v) - rampY(v) - 0.065) < 0.011)
        }
      for (let v = 1230.43; v < 1314.7; v += 0.577)
        assert.ok(Math.abs(road(-108.28, v) - grade(-108.28, v) - 0.065) < 0.021)
      for (const sign of [-1, 1]) {
        for (let d = 0; d < 10.69; d += 0.215) {
          const u = -66.93 + d,
            v = 1273 + sign * d
          const h = road(u, v) - grade(u, v)
          assert.ok(h > 0.009 && h < 0.19, [u, v, h].join())
        }
      }
      const line = (g: PlaneGeometry) => {
        const map = new Map<number, number>(),
          p = g.attributes.position
        for (let i = 625; i < p.count; i++) if (p.getZ(i) === 1200) map.set(p.getX(i), p.getY(i))
        return map
      }
      assert.deepEqual(line(n), line(s))
      assert.ok(line(n).size > 65)
    }
  )
