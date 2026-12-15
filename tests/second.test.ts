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

import { austonian, austonianDeckY, austonianLanding } from '../src/secondWestPlan'
import { secondSites, secondCanopy, secondDocks } from '../src/secondWalk'
import { secondMarkings, along } from '../src/secondStreet'
import { signsFor } from '../src/streetSigns'
import { registerPedestrians, approaches } from '../src/junction'
import { streetTrees } from '../src/trees'
import layout from '../src/data/secondStreet.json'

const source: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const w = profileStreets(clearRoads(source), source)
const city = new City(source)
const roads = [157, 615, 814, 817, 818]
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

test('Second Street and the 200 block retain measured curb offsets, monotone markings and unobstructed lamps', () => {
  for (const [id, station, lo, hi] of [
    [157, -100, 1215.39, 1224.53],
    [157, -81.25, 1215.63, 1224.74],
    [615, 1139.75, -178.9, -165.25],
    [615, 1208, -179.42, -164.8],
    [814, 1155.75, -47.81, -28.45],
    [814, 1193.5, -47.98, -28.72],
    [817, 1159.75, 88.91, 102.88],
    [817, 1161.25, 88.91, 104.14],
    [818, 13.25, 1216.2, 1225.11],
    [818, 70, 1216.65, 1224.88],
  ]) {
    const { r, fit, x, z, a, b } = frame(id)
    assert.strictEqual(r, source.roads[id])
    for (const edge of [lo, hi]) {
      const [u, v] = id === 157 || id === 818 ? avenue(station, edge) : avenue(edge, station)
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

test('The Second Street cycle bypass bends around the loading area and avoids street furnishings', () => {
  const g = new Batch()
  secondMarkings(g, city.ground)
  assert.ok(g.pos.length > 4000 && g.pos.every(Number.isFinite))
  assert.ok(Math.abs(along(layout.trackWest, 1170) + 49.44) < 0.08)
  assert.equal(layout.barrierWest.length, 4)
  assert.equal(layout.barrierEast.length, 4)
  for (let j = 0; j < g.pos.length; j += 3) {
    const [x, y, z] = g.pos.slice(j, j + 3)
    const [u, v] = inAvenue(x, z)
    if (v < 1150 || v > 1192 || y - city.ground(x, z) < 0.26) continue
    assert.ok(Math.abs(u - along(layout.trackWest, v)) > 1.14, [u, v].join())
  }
  for (const [, u, v] of secondSites) {
    if (v < 1126 || v > 1206) continue
    for (const line of [layout.trackWest, layout.trackEast])
      assert.ok(Math.abs(along(line, v) - u) > 1.51)
  }
  for (const v of [1127, 1140, 1170, 1195, 1205]) {
    const west = along(layout.trackWest, v),
      east = along(layout.trackEast, v)
    assert.ok(east - west > 16)
    for (const u of [west, east]) assert.ok(!city.blocked(...avenue(u, v), 0.9))
  }
})

test('The new fixtures share the streaming cells and preserve the walk next to the East Second bicycle station', () => {
  const fixtures: Fixture[] = [],
    trees: Point[] = []
  placeFurniture(w, () => ({ fixtures, trees }))
  assert.equal(secondSites.filter(([kind]) => kind === 'bench').length, 10)
  assert.equal(secondSites.filter(([kind]) => kind === 'rack').length, 11)
  for (const [kind, u, v] of secondSites) {
    const [x, z] = avenue(u, v)
    assert.equal(
      fixtures.filter((r) => r.kind === kind && Math.hypot(r.row[0] - x, r.row[1] - z) < 0.3).length,
      1,
      kind + ' ' + [u, v].join()
    )
    assert.ok(!city.blocked(x, z, 0.25) && !inLane(w, x, z), [kind, u, v].join())
  }
  assert.equal(secondDocks.length, 15)
  for (const [u, v] of secondDocks) {
    assert.ok(u > 19.57 && u < 33.02 && v > 1225.09 && v < 1227.74)
    assert.ok(!city.blocked(...avenue(u, v + 2.1), 0.54))
  }
})

test('The fitted 200 block keeps its trees, street signs, lights and signal arms separated', () => {
  function here([x, z]: number[]) {
    const [u, v] = inAvenue(x, z)
    return u >= -172 && u < 97 && v > 1112 && v < 1220
  }
  const planted = streetTrees(w, city),
    lamps: Point[] = []
  const paths = registerPedestrians(w, planted, lamps)
  const signs = signsFor(w, city, [...planted, ...lamps]).filter(here)
  const trees = w.trees!.filter(here)
  assert.equal(trees.length, 32)
  assert.equal(signs.length, 26)
  assert.equal(secondCanopy.length, 29)
  const sites = [...trees, ...secondCanopy, ...signs, ...lamps.filter(here)]
  for (const [i, [x, z]] of sites.entries()) {
    assert.ok(!inLane(w, x, z) && !city.blocked(x, z, 0.2), inAvenue(x, z).join())
    for (const [u, v] of sites.slice(0, i))
      assert.ok(Math.hypot(u - x, v - z) > 0.65, inAvenue(x, z).join() + ' by ' + inAvenue(u, v).join())
  }
  const { r, point } = frame(814)
  const { start, end } = approaches(w, r, 1)
  for (const arm of [start, end]) {
    assert.ok(arm)
    const post = point(arm.post, arm.side)
    assert.ok(!inLane(w, ...post, r) && !inLane(paths, ...post))
  }
})
test('The Austonian lobby leads to a supported terrace and retains jumps across saves', async () => {
  const sim = await createSim(source, ['visitor', 'friend'])
  const room = sim.access.find((a) => a.id === austonian)!
  const p = sim.state.players.visitor
  sim.state.zombies = []
  Object.assign(p, room.door)
  const use = () => sim.step({ visitor: { use: true } })
  use()
  assert.equal(p.inside, austonian)
  for (let i = 0; i < 179; i++) sim.step({ visitor: { forward: 1, sprint: true, yaw: 0 } })
  use()
  assert.equal(p.roof, austonian)
  assert.equal(p.y, austonianDeckY)
  assert.deepEqual([p.x, p.z], austonianLanding)
  for (let i = 0; i < 90; i++) sim.step({ visitor: { forward: 1, sprint: true, yaw: 0 } })
  assert.ok(sim.onRoof(p.x, p.z, austonian) && p.z < room.roofZ - 3)
  const friend = { ...sim.state.players.friend }
  for (const d of [0, 1.45, 4]) {
    Object.assign(sim.state.players.visitor, {
      x: room.x + d,
      z: room.z - d,
      y: 221.57395 + 0.81,
      vy: 1.6,
    })
    sim.load(sim.save())
    const visitor = sim.state.players.visitor
    assert.ok(sim.onRoof(visitor.x, visitor.z, austonian))
    assert.ok(Math.abs(visitor.y - austonianDeckY - 0.81) < 0.001)
    if (d < 2) assert.ok(Math.abs(visitor.x - room.roofX - d) < 0.001)
    assert.equal(visitor.vy, 1.6)
    sim.load(sim.save())
    assert.deepEqual(sim.state.players.visitor, visitor)
    assert.deepEqual(sim.state.players.friend, friend)
  }
})
