import { createSim } from '../src/sim'
import { frostId, frostLanding, frostDeckY } from '../src/fourthEastPlan'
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
import { serviceLanes } from '../src/serviceLanes'
import type { World, Point } from '../src/world'

import { fourthDocks, fourthWalk, fourthSites } from '../src/fourthWalk'
import { signsFor, wayfinding, roadside, fourthGuide } from '../src/streetSigns'
import { registerPedestrians } from '../src/junction'
import { streetTrees } from '../src/trees'
import { avenuePaint, congressBlock } from '../src/congressStreet'
import { fourthPocket, direction, crossSection, crossStreet, crossPaint } from '../src/northStreets'

const source: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const w = profileStreets(clearRoads(source), source)
const city = new City(source)
const roads = [514, 542, 608, 670, 917]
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

test('Fourth Street curb lines follow the bike bay and both approaches to Congress', () => {
  for (const [id, station, lo, hi] of [
    [514, 906, -46.29, -27.83],
    [514, 964.5, -46.21, -28.47],
    [542, 949.5, 90.31, 108.87],
    [542, 984.5, 90.15, 103.65],
    [608, -150, 995.23, 1006.86],
    [608, -100, 991.4, 1009.84],
    [608, -60, 994.38, 1007.56],
    [670, 930, -177.89, -163.85],
    [670, 947.75, -181.17, -164.23],
    [917, -5.75, 991.21, 1009.54],
    [917, 31, 994.65, 1010.41],
  ]) {
    const { r, fit, x, z, a, b } = frame(id)
    assert.strictEqual(r, source.roads[id])
    for (const edge of [lo, hi]) {
      const [u, v] = id === 608 || id === 917 ? avenue(station, edge) : avenue(edge, station)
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

test('Fourth narrows from three lanes to two on both flanks of Congress', () => {
  const r = w.roads[514],
    g = new Batch()
  assert.equal(congressBlock(r), 400)
  avenuePaint(r, g, city.ground, 13, 96)
  assert.ok(g.pos.length > 1500 && g.pos.every(Number.isFinite))
  for (const id of [608, 917, 670, 542]) {
    const r = w.roads[id],
      n = crossStreet(r)
    assert.equal(direction(r), 0)
    assert.equal(crossSection(n, r).lanes, r.w === 11 ? 3 : 2)
    if (r.w !== 11) continue
    assert.equal(fourthPocket(r, 20), 1)
    assert.equal(fourthPocket(r, 67), 0)
    const paint = new Batch()
    crossPaint(r, paint, city.ground, 14, 119)
    assert.ok(paint.pos.length > 600 && paint.pos.every(Number.isFinite))
  }
  for (const [id, start, end] of [
    [514, 16.35, 17.87],
    [542, 15.68, 17.29],
    [608, 16.35, 16.04],
    [670, 16.04, 19.315],
    [917, 16.35, 15.68],
  ]) {
    const { r } = frame(id)
    assert.ok(Math.abs(city.ground(...r.p[0]) - start) < 0.105)
    assert.ok(Math.abs(city.ground(...r.p[1]) - end) < 0.105)
  }
})

test('Both service lanes run between buildings, blending into the asphalt', () => {
  for (const [id, u] of [
    ['610792', -107],
    ['593735', 34],
  ] as const) {
    const g = new Batch()
    serviceLanes(id, g, new Batch(), new Batch(), city.ground)
    assert.ok(g.pos.length > 500)
    for (let j = 0; j < g.pos.length; j += 3) {
      const [x, y, z] = g.pos.slice(j, j + 3)
      if (inLane(w, x, z)) assert.ok(y - city.ground(x, z) < 0.03, [id, inAvenue(x, z)].join())
    }
    for (let v = 903; v < 990; v++) assert.ok(!city.blocked(...avenue(u, v), 0.55))
  }
})

test('The 422 bench, three loops and bin clear the curb at both feet', () => {
  const fixes: Fixture[] = []
  placeFurniture(w, () => ({ fixtures: fixes, trees: [] as Point[] }))
  assert.equal(fourthSites.filter(([kind]) => kind === 'rack').length, 3)
  for (const [kind, u, v, a] of fourthSites) {
    const [x, z] = avenue(u, v)
    assert.equal(fixes.filter((p) => p.kind === kind && p.row[0] === x && p.row[1] === z).length, 1)
    for (const side of [-1, 0, 1]) {
      const t = side * (kind === 'bench' ? 0.99 : 0.37)
      const p: Point = [x + t * Math.cos(a), z + t * Math.sin(a)]
      assert.ok(!inLane(w, ...p) && !city.blocked(...p, 0.27), [u, v].join())
    }
  }
  assert.equal(fourthDocks.length, 15)
  for (const [u, v] of fourthDocks) {
    assert.ok(v > 991.8 && v + 1.55 < 995.61)
    assert.ok(!city.blocked(...avenue(u, v), 0.5))
  }
  const g = new Batch(),
    lights = new Batch()
  for (const id of ['610792', '593735']) fourthWalk(id, g, lights, city.ground)
  assert.ok(g.pos.every(Number.isFinite) && lights.pos.length > 0)
})
test('Survey fixtures clear each other and leave the covered alley open', () => {
  function here([x, z]: number[]) {
    const [u, v] = inAvenue(x, z)
    return u >= -171 && u < 98 && v > 894 && v < 1000
  }
  const beds = streetTrees(w, city),
    lamps: Point[] = []
  registerPedestrians(w, beds, lamps)
  const posts = signsFor(w, city, [...beds, ...lamps]).filter(here)
  const trees = w.trees!.filter(here)
  assert.equal(trees.length, 32)
  assert.equal(lamps.filter(here).length, 30)
  assert.equal(posts.length, 43)
  const sites = [...trees, ...posts, ...lamps.filter(here)]
  for (const [i, [x, z]] of sites.entries()) {
    assert.ok(!inLane(w, x, z) && !city.blocked(x, z, 0.2), inAvenue(x, z).join())
    assert.ok(
      sites.slice(0, i).every(([a, b]) => Math.hypot(a - x, b - z) > 0.65),
      inAvenue(x, z).join()
    )
    const [u, v] = inAvenue(x, z)
    if (v > 901 && v < 995) assert.ok(u < 31.7 || u > 36.7)
  }
})

test('Frost arcade leads to a supported terrace and retains jumps across saves', async () => {
  const sim = await createSim(source, ['visitor', 'friend'])
  const room = sim.access.find((a) => a.id === frostId)!
  const p = sim.state.players.visitor
  sim.state.zombies = []
  Object.assign(p, room.door)
  const use = () => sim.step({ visitor: { use: true } })
  use()
  assert.equal(p.inside, frostId)
  for (let i = 0; i < 179; i++) sim.step({ visitor: { forward: 1, sprint: true, yaw: 0 } })
  use()
  assert.equal(p.roof, frostId)
  assert.equal(p.y, frostDeckY)
  assert.deepEqual([p.x, p.z], frostLanding)
  for (let i = 0; i < 90; i++) sim.step({ visitor: { forward: 1, sprint: true, yaw: 0 } })
  assert.ok(sim.onRoof(p.x, p.z, frostId) && p.z < room.roofZ - 3)
  const friend = { ...sim.state.players.friend }
  for (const d of [0, 1.45, 4]) {
    Object.assign(sim.state.players.visitor, {
      x: room.x + 26 + d,
      z: room.z + 10 - d,
      y: 127.14095 + 0.81,
      vy: 1.6,
    })
    sim.load(sim.save())
    const visitor = sim.state.players.visitor
    assert.ok(sim.onRoof(visitor.x, visitor.z, frostId))
    assert.ok(Math.abs(visitor.y - frostDeckY - 0.81) < 0.001)
    if (d < 2) assert.ok(Math.abs(visitor.x - room.roofX - d) < 0.001)
    assert.equal(visitor.vy, 1.6)
    sim.load(sim.save())
    assert.deepEqual(sim.state.players.visitor, visitor)
    assert.deepEqual(sim.state.players.friend, friend)
  }
  for (const [u, v, blocked] of [
    [85.442, 934.008, true],
    [34, 956, false],
    [-11.4, 961.3, false],
  ] as const) {
    const [x, z] = avenue(u, v)
    Object.assign(sim.state.players.visitor, { roof: '', x, z, y: sim.ground(x, z), vy: 0 })
    assert.equal(!!sim.blocked(x, z, 0.35), blocked)
    sim.load(sim.save())
    const actor = sim.state.players.visitor
    assert.ok(!sim.blocked(actor.x, actor.z, 0.35))
    if (!blocked) assert.deepEqual([actor.x, actor.z], [x, z])
  }
})

test('The pedestrian directory and accessible parking post clear the driveway and all panel UVs fit', () => {
  const signs = new Batch(),
    support = new Batch()
  wayfinding(support, signs, city.ground)
  assert.ok(!city.blocked(...fourthGuide, 0.4) && !inLane(w, ...fourthGuide))
  assert.equal(signs.idx.length, 24)
  roadside([-339.4, 900.6, 4, 1.872], support, signs, city.ground)
  assert.equal(signs.idx.length, 30)
  assert.ok(signs.uv.every((n) => n >= 0 && n <= 1))
  assert.ok(support.pos.every(Number.isFinite))
})
