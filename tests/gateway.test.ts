import { createSim } from '../src/sim'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { avenue, inAvenue } from '../src/avenuePlan'
import { City } from '../src/city'
import { clearRoads, inLane } from '../src/clearance'
import { paving } from '../src/pavedEdges'
import { lampSites } from '../src/lampSites'
import { profileStreets } from '../src/streetProfiles'
import { placeFurniture, type Fixture } from '../src/furniture'
import { Batch } from '../src/mesh'
import type { World, Point } from '../src/world'

import { gatewaySites, gatewayCanopy, gatewayDocks } from '../src/gatewayWalk'
import { along } from '../src/secondStreet'
import { firstMarkings, gatewayPaving } from '../src/gatewayStreet'
import { signsFor } from '../src/streetSigns'
import { butlerJoin } from '../src/riverSurface'
import { riverLocal, riverPlans } from '../src/riverPlan'
import { registerPedestrians, approaches } from '../src/junction'
import { streetTrees } from '../src/trees'
import layout from '../src/data/firstStreet.json'

const source: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const w = profileStreets(clearRoads(source), source)
const city = new City(source)
const roads = [431, 707, 708, 731, 732]
function frame(i: number) {
  const r = w.roads[i],
    fit = paving(r)!
  const [[x, z], [X, Z]] = r.p,
    len = Math.hypot(X - x, Z - z),
    a = (X - x) / len,
    b = (Z - z) / len
  function point(s: number, d: number): Point {
    return [x + a * s + b * d, z + b * s - a * d]
  }
  return { r, fit, x, z, a, b, len, point }
}

test('The final block and the lake approach fit the mapped curbs without reversing any paint', () => {
  for (const [id, station, lo, hi] of [
    [431, 1307.5, -179.96, -166.37],
    [707, 1231.25, -47.63, -29.48],
    [707, 1276.75, -47.64, -29.97],
    [707, 1312.25, -47.93, -30.15],
    [708, -123, 1317.86, 1337.33],
    [731, 1281.25, 88.31, 101.58],
    [732, 5, 1318.6, 1336.4],
  ]) {
    const { r, fit, x, z, a, b } = frame(id)
    assert.strictEqual(r, source.roads[id])
    for (const edge of [lo, hi]) {
      const [u, v] = id === 708 || id === 732 ? avenue(station, edge) : avenue(edge, station)
      const s = (u - x) * a + (v - z) * b,
        d = (u - x) * b - (v - z) * a
      assert.ok(Math.abs(fit.offset(s, (Math.sign(d) * r.w) / 2) - d) < 0.11, [id, station, edge].join())
    }
  }
  for (const id of roads) {
    const { fit, r, point } = frame(id)
    for (const s of fit.cuts)
      for (let d = -r.w / 2; d < r.w / 2; d += 0.125)
        assert.ok(fit.offset(s, d) < fit.offset(s, d + 0.125), [id, s, d].join())
    let count = 0
    lampSites(w, r, 1, (s, d) => {
      const p = point(s, d)
      assert.ok(!inLane(w, ...p) && !city.blocked(...p, 0.2), inAvenue(...p).join())
      count++
    })
    assert.ok(count >= 6)
  }
})
import { gardenStairs, lawnRamp } from '../src/firstEastPlan'

test('The raised bicycle strips clear every separator and the fixed furniture', () => {
  const g = new Batch()
  firstMarkings(g, city.ground)
  assert.ok(g.pos.length > 4000)
  for (let i = 0; i < g.pos.length; i += 3) {
    const [x, y, z] = g.pos.slice(i, i + 3)
    if (y - city.ground(x, z) < 0.254) continue
    const [u, v] = inAvenue(x, z)
    for (const line of [layout.trackWest, layout.trackEast])
      assert.ok(Math.abs(u - along(line, v)) >= 1.143, [u, v].join())
  }
  for (const [kind, u, v] of gatewaySites)
    if (v >= 1230 && v < 1314)
      for (const line of [layout.trackWest, layout.trackEast])
        assert.ok(Math.abs(u - along(line, v)) > 1.5, [kind, u, v].join())
})

test('Street furniture and tree wells leave traffic clear from Second to the lake', () => {
  const fixtures: Fixture[] = [],
    additions: Point[] = []
  placeFurniture(w, () => ({ fixtures, trees: additions }))
  assert.equal(gatewaySites.filter(([k]) => k === 'bench').length, 8)
  assert.equal(gatewaySites.filter(([k]) => k === 'rack').length, 12)
  for (const [kind, u, v] of gatewaySites) {
    const [x, z] = avenue(u, v)
    assert.equal(
      fixtures.filter((f) => f.kind === kind && Math.hypot(f.row[0] - x, f.row[1] - z) < 0.3).length,
      1,
      [kind, u, v].join()
    )
  }
  assert.equal(gatewayCanopy.length, 6)
  assert.equal(gatewayDocks.length, 23)
  for (const [u, v] of gatewayDocks)
    for (const d of [-1.53, -1, 0, 0.33]) {
      const p = avenue(u, v + d)
      assert.ok(!city.blocked(...p, 0.31) && !city.wet(...p))
    }
  function here([x, z]: number[]) {
    const [u, v] = inAvenue(x, z)
    return u >= -176 && u < 96 && v > 1220 && v < 1328
  }
  const planted = streetTrees(w, city),
    lamps: Point[] = []
  const paths = registerPedestrians(w, planted, lamps)
  const signs = signsFor(w, city, [...planted, ...lamps]).filter(here)
  const trees = w.trees!.filter(here)
  assert.equal(trees.length, 71)
  assert.equal(signs.length, 18)
  assert.equal(lamps.filter(here).length, 30)
  const sites = [...trees, ...signs, ...lamps.filter(here)]
  for (const [i, [x, z]] of sites.entries()) {
    assert.ok(!city.blocked(x, z, 0.2) && !inLane(w, x, z), inAvenue(x, z).join())
    for (const [a, b] of sites.slice(0, i))
      assert.ok(Math.hypot(x - a, z - b) > 0.65, [...inAvenue(x, z), ...inAvenue(a, b)].join())
  }
  const { r, point } = frame(707)
  const { start, end } = approaches(w, r, 1)
  for (const arm of [start, end]) {
    assert.ok(arm)
    const p = point(arm.post, arm.side)
    assert.ok(!inLane(w, ...p, r) && !inLane(paths, ...p), inAvenue(...p).join())
  }
})

test('Drop-off loop, slip road, island and service aprons have finite, noncollapsed triangles', () => {
  for (const id of ['622486', '527480', '462758']) {
    const road = new Batch(),
      g = new Batch()
    gatewayPaving(id, road, g, city.ground)
    assert.ok(road.idx.length + g.idx.length > 300)
    for (const b of [road, g]) {
      assert.ok(b.pos.every(Number.isFinite))
      for (let i = 0; i < b.idx.length; i += 3) {
        const [a, b1, c] = b.idx.slice(i, i + 3).map((q) => q * 3)
        const p = b.pos
        const dx = p[b1] - p[a],
          dy = p[b1 + 1] - p[a + 1],
          dz = p[b1 + 2] - p[a + 2]
        const x = p[c] - p[a],
          y = p[c + 1] - p[a + 1],
          z = p[c + 2] - p[a + 2]
        assert.ok(Math.hypot(dy * z - y * dz, dz * x - z * dx, dx * y - x * dy) > 1e-8, [id, i].join())
      }
    }
  }
})

test('Three parallel paths remain clear across the garden flights, seat and every ramp segment', () => {
  const stairs = gardenStairs.map(({ a, b, u, v }) => [
    [a, b],
    [u, v],
  ])
  for (const path of [
    ...stairs,
    lawnRamp,
    [
      [12.84, 1289.26],
      [10, 1293],
      [10, 1304],
    ],
  ]) {
    const width = path.length === 2 ? 0.96 : 0.58
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1],
        [u, v] = path[i],
        len = Math.hypot(u - a, v - b)
      for (const d of [-width, 0, width]) {
        let y
        for (let j = 0; j <= Math.ceil(len * 10); j++) {
          const t = j / Math.ceil(len * 10),
            p = avenue(a + t * (u - a) - (d * (v - b)) / len, b + t * (v - b) + (d * (u - a)) / len)
          assert.ok(!city.blocked(...p, 0.35), inAvenue(...p).join())
          const h = city.ground(...p)
          if (y !== undefined) assert.ok(Math.abs(h - y) < 0.055, inAvenue(...p).join())
          y = h
        }
      }
    }
  }
})

test('Old saves and nearby spawns cannot strand a visitor, zombie or vehicle on a sealed terrace or behind railings', async () => {
  const sim = await createSim(source, ['visitor', 'driver'])
  const place = (u: number, v: number) => {
    const [x, z] = avenue(u, v)
    return { x, z, y: sim.ground(x, z) }
  }
  Object.assign(sim.state.players.visitor, place(-7, 1391))
  Object.assign(sim.state.zombies[0], place(-18, 1390))
  const cart = sim.state.vehicles.find((v) => v.name === 'Golf cart')!
  Object.assign(cart, place(-122.326, 1295.781), { driver: 'driver' })
  Object.assign(sim.state.players.driver, place(-122.326, 1295.781), { vehicle: cart.id })
  const truck = sim.state.vehicles.find((v) => v.name === 'Pickup')!
  Object.assign(truck, place(14.166, 1297.138))
  sim.load(sim.save())
  const { visitor, driver } = sim.state.players
  for (const p of [
    visitor,
    sim.state.zombies[0],
    driver,
    sim.state.vehicles.find((v) => v.id === truck.id)!,
  ]) {
    assert.ok(!sim.blocked(p.x, p.z) && !sim.wet(p.x, p.z))
    const [u, v] = inAvenue(p.x, p.z)
    assert.ok(
      !(u > -123.4 && u < -121.3 && v > 1282 && v < 1314) && Math.hypot(u - 14.166, v - 1297.138) > 1.6
    )
  }
  const vehicle = sim.state.vehicles.find((v) => v.id === cart.id)!
  assert.deepEqual([driver.x, driver.z], [vehicle.x, vehicle.z])
  sim.load(sim.save())
  assert.deepEqual(sim.state.players.visitor, visitor)
  assert.deepEqual(sim.state.players.driver, driver)
})

import { mappedCrowns } from '../src/mappedCrowns'
test('Historical canopy follows original sites into the fitted wells and leaves unrelated worlds alone', () => {
  const fit = mappedCrowns(source.trees)
  assert.equal(source.trees!.filter((p) => fit(p).length === 5).length, 7482)
  for (const [p, h, r] of [
    [[-361.1, 1065.6], 8.5, 2.9],
    [[-358, 1061.3], 5.6, 1.7],
  ] as const) {
    const q = fit([...p])
    assert.deepEqual(q.slice(2), [h, r, 0])
    const display = fit([q[0], q[1]])
    assert.deepEqual(display, q)
  }
  assert.deepEqual(mappedCrowns([])([1, 2]), [1, 2])
})

test('Colorado driveway reaches its mapped endpoint behind the sidewalk without opening the private garage', () => {
  for (let v = 1262; v <= 1264.7; v += 0.15)
    for (let u = -172; u <= -159; u += 0.1) assert.ok(!city.blocked(...avenue(u, v), 0.35))
  assert.ok(city.blocked(...avenue(-158.2, 1263.4), 0.35))
  assert.ok(city.blocked(...avenue(-159.3, 1259.38), 0.35))
  for (const [u, v, h] of [
    [13, 1327.8, 12.66],
    [37.6, 1327.7, 12.56],
  ]) {
    assert.ok(Math.abs(city.ground(...avenue(u, v)) - h) < 0.11)
  }
})

test('Only the two north Butler spurs meet the west stone walk at its grade and full width', () => {
  const bridge = riverPlans[1]
  const matched = []
  for (const [id, r] of w.roads.entries()) {
    const join = butlerJoin(r)
    if (!join) continue
    matched.push(id)
    const { s: center } = riverLocal(bridge, ...r.p[r.p.length - 1])
    for (const side of [-r.w / 2, 0, r.w / 2]) {
      const [x, y, z] = join(side)
      const { s, d } = riverLocal(bridge, x, z)
      assert.ok(Math.abs(s - center + side) < 1e-6)
      assert.ok(d > -bridge.width / 2 && d < -bridge.width / 2 + 0.04)
      assert.ok(Math.abs(y - bridge.grade(s, d) - 0.006) < 1e-6)
    }
  }
  assert.deepEqual(matched, [1398, 1426])
})
