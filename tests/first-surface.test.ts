import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { firstDisplay, firstSurface } from '../src/firstStreet'
import { firstAt, firstRoadY, firstLocal } from '../src/firstPlan'
import type { World } from '../src/world'
import { Batch } from '../src/mesh'
import { City } from '../src/city'
import { createSim } from '../src/sim'
import { clearRoads } from '../src/clearance'

import { PlaneGeometry, Vector3, Ray, DoubleSide, MeshBasicMaterial, Mesh, Raycaster } from 'three'
import { bankPatches, gradePatch, refineBank } from '../src/squareTerrain'
import { coarseIndices } from '../src/terrainBands'
import { lowerGrade } from '../src/bridgeGrade'
import { avenue } from '../src/avenuePlan'
import {
  firstEastGrade,
  gardenStairs,
  lawnRamp,
  lakePoolY,
  oneElevenId,
  lakeHotelId,
} from '../src/firstEastPlan'
import {
  firstEastGround,
  firstEastWalk,
  firstEastTerrain,
  refineFirstEast,
} from '../src/firstEastSurface'
import { firstEastExterior } from '../src/firstEast'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const streets = firstDisplay(clearRoads(world))

test('the Drake fork, bridge and south taper have continuous upward asphalt', () => {
  const road = new Batch(),
    paint = new Batch()
  firstSurface(road, paint, streets, (x, z) => city.ground(x, z, 2))
  assert.ok(road.idx.length > 3400 && paint.idx.length > 3000)
  let crown = 0
  for (let i = 0; i < road.idx.length; i += 3) {
    const [j, k, l] = road.idx.slice(i, i + 3).map((v) => 3 * v)
    const p = road.pos,
      x = p[j],
      z = p[j + 2]
    assert.ok((p[k + 2] - z) * (p[l] - x) - (p[k] - x) * (p[l + 2] - z) > 0)
    const { s, d } = firstLocal(x, z)
    if (s > 0 && s < 270) {
      assert.ok(Math.abs(firstRoadY(s, d) - p[j + 1]) < 0.001)
      crown++
    }
  }
  assert.ok(crown > 1000)
  for (const d of [-7.65, -4.59, -1.53, 1.53, 4.59, 7.65]) {
    let y = 9.9
    for (let i = -210; i < 2770; i++) {
      const p = firstAt(i / 10)
      const current = city.ground(p.x + p.dz * d, p.z - p.dx * d, y)
      assert.ok(Math.abs(current - y) < 0.1, [i, d, current, y].join())
      y = current
    }
  }
})

test('the old South First sidewalk chords are absent only from display geometry', () => {
  for (const q of [
    [-754, 1219.8],
    [-728.3, 1229.4],
  ]) {
    const has = (w: World) => w.sidewalks!.some((r) => r.p.some((p) => String(p) === String(q)))
    assert.ok(has(world) && !has(streets))
  }
  assert.deepEqual(world.roads[88].p[0], [-741.8, 1226.5])
  assert.deepEqual(world.roads[1215].p[0], [-822.8, 1467.2])
  assert.deepEqual(streets.roads[88].p[0], [-701.8, 1190.5])
})

test('old roadway saves keep the driver and the jumping passenger above the water', async () => {
  const sim = await createSim(world, ['driver', 'walker'])
  const v = sim.state.vehicles.find((v) => v.name === 'Sedan')!
  const old = { x: -800, z: 1385, y: 8.5 }
  Object.assign(v, old, { driver: 'driver' })
  Object.assign(sim.state.players.driver, old, { vehicle: v.id })
  Object.assign(sim.state.players.walker, old, { vy: 1.5, jumpFloor: 8.5, y: 9 })
  const save = JSON.parse(sim.save())
  delete save.firstRevision
  sim.load(JSON.stringify(save))
  const { walker, driver } = sim.state.players
  const vehicle = sim.state.vehicles.find((a) => a.id === v.id)!
  assert.equal(vehicle.y, driver.y)
  assert.ok(driver.y > 9 && Math.abs(driver.y - sim.ground(driver.x, driver.z)) < 0.001)
  assert.ok(Math.abs(walker.y - walker.jumpFloor! - 0.5) < 0.001)
  const current = sim.save()
  sim.load(current)
  assert.equal(sim.save(), current)
})

const w = world
const t = w.terrain
function grid(x: number, z: number) {
  const u = (x - t.x) / 10,
    v = (z - t.z) / 10,
    s = u % 1,
    q = v % 1,
    i = Math.floor(v) * t.cols + Math.floor(u),
    a = t.heights
  return (a[i] * (1 - s) + a[i + 1] * s) * (1 - q) + (a[i + t.cols] * (1 - s) + a[i + t.cols + 1] * s) * q
}
function ground(x: number, z: number) {
  return firstEastGround(x, z, grid(x, z))
}
function walk(u: number, v: number) {
  const [x, z] = avenue(u, v)
  return firstEastWalk(x, z, grid(x, z))
}
test('Grade ties into the street and leaves the bridge and lower paths alone', () => {
  for (const [u, v] of [
    [-24, 1273],
    [65, 1309],
    [4, 1245],
    [16, 1319],
    [-23, 1401],
    [0, 1404],
    [-30, 1390],
  ]) {
    const [x, z] = avenue(u, v)
    const h = grid(x, z)
    assert.ok(Math.abs(firstEastGround(x, z, h) - h) < 1e-8)
    assert.ok(Math.abs(firstEastWalk(x, z, h) - h) < 1e-8)
  }
  for (let v = 1248; v <= 1316; v += 0.46)
    assert.ok(Math.abs(ground(...avenue(-20, v)) - firstEastGrade(-20, v)!) < 1e-8)
  for (const [u, v] of [
    [-24, 1280],
    [-20, 1280],
    [0, 1248],
    [24, 1316],
    [36, 1319],
    [6, 1399.4],
    [-7, 1381.8],
  ]) {
    const h = walk(u, v)
    for (const a of [-0.001, 0.001]) {
      assert.ok(Math.abs(h - walk(u + a, v)) < 0.002)
      assert.ok(Math.abs(h - walk(u, v + a)) < 0.002)
    }
  }
  assert.ok(Math.abs(walk(-7, 1392) - lakePoolY) < 0.001)
  assert.ok(Math.abs(walk(-7, 1386) - 12.89) < 0.001)
})
// Build the same four intersected tiles and north-bank pass used in
// downtown, with a constant recess instead of the lane classification.
function tile(ox: number, oz: number) {
  const g = new PlaneGeometry(240, 240, 24, 24)
  const pos = g.attributes.position
  for (let j = 0; j < 25; j++)
    for (let i = 0; i < 25; i++) {
      const x = ox + 10 * i,
        z = oz + 10 * j
      pos.setXYZ(j * 25 + i, x, grid(x, z) - 0.089, z)
    }
  let coarse: ArrayLike<number> = coarseIndices(
    24,
    24,
    (i, j) => refineBank(ox + 10 * i, oz + 10 * j) || refineFirstEast(ox + 10 * i, oz + 10 * j)
  )
  for (const p of bankPatches) {
    const [l, t, r, b] = p
    if (ox >= r || ox + 240 <= l || oz >= b || oz + 240 <= t) continue
    coarse = gradePatch(g, coarse, p, (x, z, dem) => {
      const a = grid(x, z),
        weight = Math.max(0, Math.min(1, Math.min(x - l, r - x, z - t, b - z) / 3))
      return dem + (lowerGrade(x, z, a) - Math.max(0.094, a - dem) - dem) * weight
    })
  }
  const prev = g.index!.count,
    far = coarse.length
  coarse = firstEastTerrain(g, coarse, grid)
  assert.ok(g.attributes.position.count < 65536)
  return { g, coarse, fineAdded: g.index!.count - prev, farAdded: coarse.length - far }
}
const tiles = [-580, -340].flatMap((x) => [960, 1200].map((z) => tile(x, z)))
test('Repeated index work stays within the local terrain budget', () => {
  assert.ok(tiles.reduce((s, t) => s + t.fineAdded, 0) < 15000 * 3)
  assert.ok(tiles.reduce((s, t) => s + t.farAdded, 0) < 8100 * 3)
})
// A small spatial index keeps dense vertical ray checks independent of
// world triangle count. The same ray tests every surface in its cell.
function rays(near: boolean, alternate: boolean) {
  const bins = new Map<number, [Vector3, Vector3, Vector3][]>(),
    ray = new Ray(new Vector3(), new Vector3(0, -1, 0)),
    hit = new Vector3()
  const key = (x: number, z: number) => 10000 * Math.floor(x / 3) + Math.floor(z / 3)
  for (const [n, { g, coarse }] of tiles.entries()) {
    const idx = near !== (alternate && (n === 1 || n === 2)) ? g.index!.array : coarse
    const p = g.attributes.position
    let area = 0
    for (let j = 0; j < idx.length; j += 3) {
      const a = new Vector3().fromBufferAttribute(p, idx[j]),
        b = new Vector3().fromBufferAttribute(p, idx[j + 1]),
        c = new Vector3().fromBufferAttribute(p, idx[j + 2])
      const q = ((b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z)) / 2
      assert.ok(q > 0)
      area += q
      if (
        Math.min(a.x, b.x, c.x) < -465 ||
        Math.min(a.z, b.z, c.z) < 1160 ||
        Math.max(a.x, b.x, c.x) > -285 ||
        Math.max(a.z, b.z, c.z) > 1365
      )
        continue
      for (
        let i = Math.floor(Math.min(a.x, b.x, c.x) / 3);
        i <= Math.floor(Math.max(a.x, b.x, c.x) / 3);
        i++
      )
        for (
          let k = Math.floor(Math.min(a.z, b.z, c.z) / 3);
          k <= Math.floor(Math.max(a.z, b.z, c.z) / 3);
          k++
        ) {
          const id = i * 10000 + k
          if (!bins.has(id)) bins.set(id, [])
          bins.get(id)!.push([a, b, c])
        }
    }
    assert.equal(area, 240 * 240)
  }
  return (x: number, z: number) => {
    ray.origin.set(x, 35, z)
    let y: number | undefined
    for (const [a, b, c] of bins.get(key(x, z)) ?? []) {
      if (!ray.intersectTriangle(a, b, c, false, hit)) continue
      if (y !== undefined) assert.ok(Math.abs(y - hit.y) < 0.0001, 'stacked terrain')
      y = hit.y
    }
    assert.notEqual(y, undefined)
    return y!
  }
}
for (const near of [true, false]) {
  test('Mixed terrain detail levels and bank edges match in both directions, near = ' + near, () => {
    const probe = rays(near, true)
    for (const [x, z, X, Z] of [
      [-410, 1240, -410, 1289],
      [-410, 1300, -410, 1350],
      [-430, 1240, -310, 1240],
      [-340, 1170, -340, 1290],
      [-430, 1200, -310, 1200],
      [-310, 1170, -310, 1290],
      [-430, 1170, -430, 1240],
      [-410, 1290, -310, 1290],
    ]) {
      const L = Math.hypot(X - x, Z - z)
      for (let t = 0.133; t < L; t += 0.219) {
        const a = x + ((X - x) * t) / L,
          b = z + ((Z - z) * t) / L,
          dx = ((Z - z) / L) * 0.0001,
          dz = ((X - x) / L) * 0.0001
        assert.ok(Math.abs(probe(a + dx, b + dz) - probe(a - dx, b - dz)) < 0.0006)
      }
    }
  })
  test(
    'Paving clears the substrate and walk slopes follow the rendered stairs and ramp, near = ' + near,
    () => {
      const soil = rays(near, false)
      for (let u = -20.83; u < 10.35; u += 0.31)
        for (let v = 1381.82; v < 1399.4; v += 0.26)
          if (firstEastGrade(u, v)) assert.ok(soil(...avenue(u, v)) < lakePoolY)
      for (let u = 8.2; u < 47.71; u += 0.3)
        for (let v = 1268.1; v < 1312.02; v += 0.34) assert.ok(soil(...avenue(u, v)) < 8.845)
      const g = new Batch()
      for (const id of [oneElevenId, lakeHotelId])
        firstEastExterior(
          w.buildings.find((b) => b.id === id)!,
          g,
          ground,
          near
        )
      const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide })),
        ray = new Raycaster(),
        down = new Vector3(0, -1, 0)
      function top(u: number, v: number, h: number) {
        const [x, z] = avenue(u, v)
        ray.set(new Vector3(x, h + 0.38, z), down)
        const y = ray.intersectObject(mesh)[0]?.point.y
        assert.ok(y !== undefined && soil(x, z) < y, [u, v, h, y].join())
        return y
      }
      for (const [u, v] of [
        [-7, 1391],
        [-7, 1386],
        [11, 1301],
      ]) {
        const h = walk(u, v)
        assert.ok(Math.abs(top(u, v, h) - h) < 0.001)
      }
      for (const path of [
        lawnRamp,
        ...gardenStairs.map((s) => [
          [s.a, s.b],
          [s.u, s.v],
        ]),
      ]) {
        for (let i = 1; i < path.length; i++) {
          const [x, z] = path[i - 1],
            [u, v] = path[i],
            L = Math.hypot(u - x, v - z)
          for (const dt of [-0.61, 0, 0.61]) {
            let prev: number | undefined
            for (let j = 0; j < L / 0.08; j++) {
              const t = 0.051 + j * 0.08
              if (t > L) break
              const a = x + ((u - x) * t - (v - z) * dt) / L,
                b = z + ((v - z) * t + (u - x) * dt) / L
              const h = walk(a, b)
              if (prev !== undefined)
                assert.ok(Math.abs(prev - h) / 0.08 < (path === lawnRamp ? 0.09 : 0.41))
              prev = h
              if (j % 7 === 0) assert.ok(Math.abs(top(a, b, h) - h) < 0.133)
            }
          }
        }
      }
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  )
}
