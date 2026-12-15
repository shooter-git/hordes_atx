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

import { thirdSites, thirdWalk } from '../src/thirdWalk'
import { thirdRefuges, thirdWorks } from '../src/thirdPaving'
import { signsFor } from '../src/streetSigns'
import { approaches, registerPedestrians } from '../src/junction'
import { streetTrees } from '../src/trees'
import { crossSection, crossStreet } from '../src/northStreets'
import plan from '../src/data/thirdPaving.json'

const source: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const w = profileStreets(clearRoads(source), source)
const city = new City(source)
const roads = [411, 751, 919, 1005, 1006]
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

test('The new road sections retain both measured edges and all street furniture clearances', () => {
  for (const [id, station, lo, hi] of [
    [1005, 1014.75, -47.14, -28.32],
    [1005, 1095.75, -47.12, -28.53],
    [919, 1060.25, -178.66, -165.02],
    [919, 1081, -178.72, -165.15],
    [751, 1023.75, 89.82, 103.18],
    [751, 1059.25, 89.71, 103.5],
    [411, -13, 1102.47, 1116.99],
    [411, 75.5, 1103.55, 1117.08],
    [1006, -115, 1101.92, 1115.82],
    [1006, -56.5, 1102.36, 1115.87],
  ]) {
    const { r, fit, x, z, a, b } = frame(id)
    assert.strictEqual(r, source.roads[id])
    for (const edge of [lo, hi]) {
      const [u, v] = id === 1006 || id === 411 ? avenue(station, edge) : avenue(edge, station)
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

test('Street trees and poles restore the 300 block without obstructing the service lane', () => {
  function here([x, z]: number[]) {
    const [u, v] = inAvenue(x, z)
    return u >= -171 && u < 98 && v > 1000 && v < 1112
  }
  const beds = streetTrees(w, city),
    lamps: Point[] = []
  registerPedestrians(w, beds, lamps)
  const posts = signsFor(w, city, [...beds, ...lamps]).filter(here)
  const trees = w.trees!.filter(here)
  assert.equal(trees.length, 58)
  assert.equal(lamps.filter(here).length, 30)
  assert.equal(posts.length, 24)
  const sites = [...trees, ...posts, ...lamps.filter(here)]
  for (const [i, [x, z]] of sites.entries()) {
    assert.ok(!inLane(w, x, z) && !city.blocked(x, z, 0.2), inAvenue(x, z).join())
    assert.ok(
      sites.slice(0, i).every(([a, b]) => Math.hypot(a - x, b - z) > 0.65),
      inAvenue(x, z).join()
    )
    const [u, v] = inAvenue(x, z)
    if (v > 1007 && v < 1062) assert.ok(u < 31.7 || u > 36.7)
  }
})

test('The north crosswalk at Third clears the shifted curb and retains the Congress signal', () => {
  const { r, point } = frame(1005)
  const paths = registerPedestrians(w, streetTrees(w, city))
  const { start, from } = approaches(w, r, 1)
  assert.ok(start && from > start.end)
  const post = point(start.post, start.side)
  assert.ok(!inLane(w, ...post, r) && !inLane(paths, ...post))
  for (const d of [-9, 0, 9]) {
    const [, v] = inAvenue(...point(start.start, d))
    assert.ok(v < 1102.15 && v > 1101.5)
  }
})

test('Both Third Street refuges keep pedestrian strips flush, away from vehicle lanes', () => {
  assert.equal(plan.paths.length, 4)
  assert.equal(plan.islands.length, 8)
  for (const id of [411, 1006]) {
    const { r, fit, x, z, a, b } = frame(id)
    const batch = new Batch()
    thirdRefuges(r, batch, city.ground)
    assert.equal(crossSection(crossStreet(r), r).lanes, 2)
    const tops = []
    for (let k = 0; k < batch.pos.length; k += 3) {
      const [X, Y, Z] = batch.pos.slice(k, k + 3)
      const h = Y - city.ground(X, Z)
      const along = (X - x) * a + (Z - z) * b
      const d = (X - x) * b - (Z - z) * a
      if (h > 0.2) tops.push(Math.abs(d - fit.offset(along, 0)))
      else assert.ok(h < 0.1)
    }
    assert.ok(tops.length > 32)
    assert.ok(Math.min(...tops) > 2.7, String(id) + ' ' + Math.min(...tops))
  }
})
test('Brazos and Fourth keep straight markings from the first crosswalk to the last', () => {
  for (const id of [542, 608, 917, 670]) {
    const { fit } = frame(id)
    for (let s = fit.first; s < fit.last - 3.38; s += 0.25)
      assert.ok(Math.abs(fit.offset(s, 0) - fit.offset(s + 3.38, 0)) < 0.1, id + ' ' + s)
  }
})
test('The west alley stays open to Third and the service lane under 301 ends before the lobby', () => {
  for (let v = 1002; v < 1107; v += 0.25) {
    assert.ok(!city.blocked(...avenue(-107.63, v), 1.05), String(v))
    if (v < 1061) assert.ok(!city.blocked(...avenue(34, v), 1.05), String(v))
  }
  assert.ok(city.blocked(...avenue(34, 1074), 0.5))
})
test('Public seating, bike stands, cafe and work area have finite geometry anchored to grade', () => {
  assert.ok(city.blocked(...avenue(-96.12, 1092.71), 0.3))
  assert.ok(!city.blocked(...avenue(-96.12, 1094.72), 0.3))
  const list: Fixture[] = []
  placeFurniture(w, () => ({ fixtures: list, trees: [] as Point[] }))
  for (const [kind, u, v] of thirdSites) {
    const [x, z] = avenue(u, v)
    assert.equal(
      list.filter((f) => f.kind === kind && Math.hypot(f.row[0] - x, f.row[1] - z) < 0.05).length,
      1
    )
    assert.ok(!city.blocked(x, z, 0.24) && !inLane(w, x, z), [kind, u, v].join())
  }
  const g = new Batch(),
    lights = new Batch()
  thirdWalk('624367', g, lights, city.ground)
  thirdWalk('548286', g, lights, city.ground)
  thirdWorks(g, city.ground)
  assert.ok(g.idx.length > 1000 && lights.idx.length > 0)
  for (const m of [g, lights]) {
    assert.ok(m.pos.every(Number.isFinite))
    assert.ok(m.idx.every((n) => n >= 0 && n < m.pos.length / 3))
  }
})

test('Saves from the trailer site recover north of the fence without losing airborne motion', async () => {
  const sim = await createSim(source, ['visitor', 'guest'])
  const [x, z] = avenue(-95.4, 1092.4)
  const [a, b] = avenue(-96.9, 1087)
  Object.assign(sim.state.players.visitor, { x, z, y: sim.ground(x, z) + 0.65, vy: 1.9 })
  Object.assign(sim.state.players.guest, { x: a, z: b, y: sim.ground(a, b) })
  const save = sim.save()
  sim.load(save)
  const { visitor, guest } = sim.state.players
  const [u, v] = inAvenue(visitor.x, visitor.z)
  assert.ok(Math.abs(u + 95.4) < 0.01 && Math.abs(v - 1088.1) < 0.01)
  assert.equal(visitor.vy, 1.9)
  assert.ok(Math.abs(visitor.y - sim.ground(visitor.x, visitor.z) - 0.65) < 0.01)
  assert.deepEqual([guest.x, guest.z], [a, b])
  sim.load(sim.save())
  assert.deepEqual(sim.state.players.visitor, visitor)
})
