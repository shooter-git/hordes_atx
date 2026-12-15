import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { avenue, inAvenue } from '../src/avenuePlan'
import { City } from '../src/city'
import { clearRoads, inLane } from '../src/clearance'
import { brazosCorner, paving } from '../src/pavedEdges'
import { lampSites } from '../src/lampSites'
import { profileStreets } from '../src/streetProfiles'
import { placeFurniture, type Fixture } from '../src/furniture'
import { Batch } from '../src/mesh'
import { serviceLanes } from '../src/serviceLanes'
import type { World, Point } from '../src/world'

const source: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const w = profileStreets(clearRoads(source), source)
const city = new City(source)
const roads = [98, 548, 539, 599, 659]

test('Measured curbs follow the parking bays and the Sixth Street portico without moving graph nodes', () => {
  for (const [id, station, lo, hi] of [
    [98, 0, 775.09, 793.87],
    [98, 40, 777.91, 792.69],
    [98, 58, 775.28, 792.82],
    [98, 68, 775.42, 792.93],
    [98, 70, 777.37, 792.95],
    [548, -124.8, 776.18, 789.37],
    [548, -79.2, 776.51, 789.47],
    [539, 0, 666.76, 684.37],
    [539, 31, 667.11, 684.51],
    [539, 60, 667.51, 684.74],
    [599, 723, -176.4, -163.2],
    [659, 723, 92.37, 105.28],
    [659, 764, 92.48, 104.71],
  ]) {
    const r = w.roads[id],
      fit = paving(r)!
    assert.strictEqual(source.roads[id], r)
    const [[x, z], [X, Z]] = r.p,
      len = Math.hypot(X - x, Z - z),
      a = (X - x) / len,
      b = (Z - z) / len
    for (const edge of [lo, hi]) {
      const [u, v] = id >= 599 ? avenue(edge, station) : avenue(station, edge)
      const s = (u - x) * a + (v - z) * b,
        d = (u - x) * b - (v - z) * a
      assert.ok(Math.abs(fit.offset(s, Math.sign(d) * 8) - d) < 0.09, [id, station, edge].join())
    }
    for (const d of [-8, 0, 8]) for (const s of [0, len]) assert.equal(fit.offset(s, d), d)
  }
})

test('Paint stays between fitted roadsides and lamp feet are off the asphalt', () => {
  for (const id of roads) {
    const r = w.roads[id],
      fit = paving(r)!
    for (let i = 1; i < fit.cuts.length; i++) {
      const s = fit.cuts[i]
      assert.ok(s > fit.cuts[i - 1] && s - fit.cuts[i - 1] < 1.451)
      for (let d = -8; d < 8; d += 0.125)
        assert.ok(fit.offset(s, d) < fit.offset(s, d + 0.125), [id, s, d].join())
    }
    const [[x, z], [X, Z]] = r.p,
      length = Math.hypot(X - x, Z - z),
      a = (X - x) / length,
      b = (Z - z) / length
    let feet = 0
    lampSites(w, r, 1, (s, d, side) => {
      const p: Point = [x + a * s + b * d, z + b * s - a * d]
      assert.ok(!inLane(w, ...p) && !city.blocked(...p, 0.15), [id, s, d].join())
      assert.ok(Math.abs(fit.offset(s, 8 * side) + side * (id === 599 || id === 659 ? 0.68 : 0.58) - d) < 0.01)
      feet++
    })
    assert.ok(feet >= 5)
  }
})

test('The old hotel has two continuous public walking lines beneath the balconies', () => {
  for (let i = 0; i <= 120; i++) {
    const t = i * 0.1
    for (const d of [0, 0.25, 0.5, 0.75, 1]) {
      for (const p of [avenue(57.76 + t, 773 + d), avenue(88 + d, 737.64 + t)])
        assert.ok(!city.blocked(...p, 0.35) && !inLane(w, ...p), inAvenue(...p).join())
    }
  }
  const slab = new Batch()
  serviceLanes('548940', slab, new Batch(), new Batch(), city.ground)
  assert.ok(slab.pos.length > 400)
  for (let i = 0; i < slab.pos.length; i += 3) {
    const [x, y, z] = slab.pos.slice(i, i + 3)
    if (inLane(w, x, z)) assert.ok(y - city.ground(x, z) < 0.03)
  }
})

test('Restored tree sites and bicycle stands remain outside walls and traffic', () => {
  const trees = w.trees!
  for (const n of [9627, 9630, 9650, 9651, 9672, 9761, 9714, 9715, 9716, 9717]) {
    const [x, z] = source.trees![n]
    const near = trees.filter(([a, b]) => Math.hypot(x - a, z - b) < 2.2)
    assert.equal(near.length, 1, String(n))
    assert.ok(!city.blocked(...near[0], 0.3) && !inLane(w, ...near[0]))
  }
  const fixtures: Fixture[] = []
  placeFurniture(w, () => ({ fixtures, trees: [] as Point[] }))
  const sites = fixtures.filter(({ kind, row }) => {
    const [u, v] = inAvenue(row[0], row[1])
    return kind === 'rack' && u > -81 && u < -46 && v > 760 && v < 777
  })
  assert.equal(sites.length, 3)
  for (const {
    row: [x, z, a],
  } of sites)
    for (const side of [-0.37, 0, 0.37]) {
      const p: Point = [x + side * Math.cos(a), z + side * Math.sin(a)]
      assert.ok(!inLane(w, ...p) && !city.blocked(...p, 0.15))
    }
})

test('The low East Seventh canopy leaves a continuous through walk and overhead shadow', () => {
  const pt = (u: number, y: number) => {
    const [x, z] = avenue(u, 665.46)
    return { x, y, z }
  }
  for (let i = 0; i <= 240; i++) {
    const p = pt(-16 + i * 0.2, 23)
    assert.ok(!city.blocked(p.x, p.z, 0.6) && !inLane(w, p.x, p.z))
  }
  assert.ok(city.visible(pt(-14, 23), pt(30, 23)))
  assert.ok(!city.visible(pt(-14, 25.23), pt(30, 25.23)))
})

test('The Sixth and Brazos crosswalks meet at a continuous raised corner', () => {
  const g = new Batch()
  brazosCorner(g, city.ground)
  // Concrete uses the first 20 metres of the shared sidewalk texture coordinates.
  assert.ok(g.uv.every((d) => Math.abs(d) < 2))
  const endpoints = [
    [91.393, 776.241],
    [92.402, 774.85],
  ]
  for (const [u, v] of endpoints) {
    const [x, z] = avenue(u, v)
    assert.ok(
      g.pos.some(
        (X, i) =>
          i % 3 === 0 &&
          Math.hypot(X - x, g.pos[i + 2] - z) < 0.003 &&
          Math.abs(g.pos[i + 1] - city.ground(x, z) - 0.154) < 0.002
      )
    )
  }
  for (let i = 0; i < g.idx.length; i += 3) {
    const [a, b, c] = g.idx.slice(i, i + 3).map((j) => j * 3)
    const area =
      (g.pos[b + 2] - g.pos[a + 2]) * (g.pos[c] - g.pos[a]) -
      (g.pos[b] - g.pos[a]) * (g.pos[c + 2] - g.pos[a + 2])
    assert.ok(area >= -1e-7)
  }
})
