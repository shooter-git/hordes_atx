import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { avenue, inAvenue } from '../src/avenuePlan'
import { City } from '../src/city'
import { clearRoads, inLane } from '../src/clearance'
import roads from '../src/data/rioRoads.json'
import panels from '../src/data/rioPaving.json'
import { approaches } from '../src/junction'
import { lampSites } from '../src/lampSites'
import { direction } from '../src/northStreets'
import { paving } from '../src/pavedEdges'
import { sevenWells, sideSites } from '../src/sideWalk'
import { towerWells } from '../src/rioWalk'
import { profileStreets } from '../src/streetProfiles'
import { TerrainBands } from '../src/terrainBands'
import type { World } from '../src/world'

const source: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const display = profileStreets(clearRoads(source), source)
const city = new City(source)

test('Rio Grande and Sixth preserve two travel directions except on westbound Sixth', () => {
  assert.equal(roads.length, 11)
  assert.equal(
    roads.reduce((n, r) => n + r.curbs.length, 0),
    271
  )
  let cuts = 0,
    lamps = 0
  for (const row of roads) {
    const r = display.roads[row.id],
      fit = paving(r)!
    const [[x, z], [X, Z]] = r.p
    const len = Math.hypot(X - x, Z - z)
    const at = (s: number, d: number) =>
      [x + ((X - x) * s + (Z - z) * d) / len, z + ((Z - z) * s - (X - x) * d) / len] as const
    const sixth = row.name === 'W 6TH ST'
    assert.equal(direction(r), sixth ? 1 : 0)
    assert.equal(row.lanes, sixth ? 4 : 2)
    assert.equal(row.bike, row.id === 482 ? 2 : 0)
    for (const side of [-1, 1])
      for (let s = 6; s < len - 6; s += 0.45) {
        const p = at(s, fit.offset(s, side * 1.58))
        assert.ok(!city.blocked(...p, 0.3) && !city.wet(...p), [row.id, side, s].join())
      }
    for (const [side, lo, hi] of row.entries) {
      const s = (hi + lo) * 0.5
      const p = at(s, fit.offset(s, side * (r.w * 0.5 + 0.52)))
      assert.ok(!inLane(display, ...p) && !city.blocked(...p, 0.22), [row.id, s, side].join())
      cuts++
    }
    lampSites(display, r, 1, (s, d, side) => {
      const p = at(s, d)
      assert.ok(!inLane(display, ...p) && !city.blocked(...p, 0.22), [row.id, s, side].join())
      assert.ok(!row.entries.some(([dir, a, b]) => dir === side && s > a - 1 && s < b + 1))
      lamps++
    })
  }
  assert.equal(lamps, 69)
  assert.equal(cuts, 23)
  for (const [id, start, end] of [
    [483, true, true],
    [871, false, true],
    [802, true, false],
  ] as const) {
    const a = approaches(display, display.roads[id], 1)
    assert.equal(!!a.start, start)
    assert.equal(!!a.end, end)
  }
})

test('San Antonio terminates on the low side of the Seventh bank and Sixth rises to Guadalupe', () => {
  const center = source.roads[330].p[1]
  const p = city.road(...center, 'SAN ANTONIO')
  const [u, v] = inAvenue(p.x, p.z)
  assert.ok(Math.abs(u + 494.79) < 0.03 && Math.abs(v - 677.58) < 0.03)
  assert.ok(inLane(display, p.x, p.z))
  const h = (x: number, z: number) => city.ground(...avenue(x, z))
  assert.ok(h(-472, 664) - h(-472, 678) > 4.4)
  for (const [x, z, y] of [
    [-712, 452, 21.66],
    [-713, 668, 16.53],
    [-714, 779, 14.46],
    [-605, 779, 14.89],
    [-496, 780, 16.21],
    [-386, 781, 20.24],
  ]) {
    assert.ok(Math.abs(h(x, z) - y) < 0.03, [x, z].join())
  }
})

test('Seven Eighth Street islands have closed rims and five walk sheets clear their hosts', () => {
  const owners = Object.keys(panels)
  assert.equal(owners.length, 5)
  for (const id of owners) assert.ok(display.buildings.some((b) => b.id === id))
  const island = panels[506563].find((p) => p.kind === 3)!
  const boundary = new Map<number, number>()
  for (let i = 0; i < island.rim.length; i += 2) boundary.set(island.rim[i], island.rim[i + 1])
  let loops = 0
  while (boundary.size) {
    const start = boundary.keys().next().value!
    let at = start
    do {
      const next = boundary.get(at)
      assert.ok(next != null)
      boundary.delete(at)
      at = next
    } while (at !== start)
    loops++
  }
  assert.equal(loops, 7)
  for (const [u, v] of towerWells) {
    const [x, z] = avenue(u, v)
    assert.ok(display.trees!.some(([a, b]) => Math.hypot(x - a, z - b) < 0.012))
    assert.ok(!inLane(display, x, z) && !city.blocked(x, z, 0.18))
  }
})

test('Dense downtown terrain bands keep indices above 65535 when visibility changes', () => {
  const terrain = new T.Group()
  for (let i = 0; i < 2; i++) {
    const g = new T.PlaneGeometry(100, 100, 184, 184)
    g.translate(i * 120, 0, 0)
    g.computeBoundingSphere()
    const m = new T.Mesh(g)
    m.userData.coarse = g.index
    terrain.add(m)
  }
  const bands = new TerrainBands(terrain, new T.MeshBasicMaterial())
  const g = (bands.children[0] as T.Mesh).geometry
  assert.ok(g.index!.array instanceof Uint32Array)
  for (const near of [0, 22, 0]) {
    bands.update(0, 0, near, 1000)
    const active = g.index!.array.subarray(0, g.drawRange.count)
    assert.equal(
      active.reduce((n, k) => Math.max(n, k), 0),
      185 * 185 * 2 - 1
    )
  }
})

test('Seven has separate lowered garage mouths and the Posada front stair is clear', () => {
  for (const [id, side, u, v] of [
    [419, 1, -653, 673.65],
    [474, -1, -707.51, 709],
  ]) {
    const [[x, z], [X, Z]] = display.roads[id].p
    const [a, b] = avenue(u, v)
    const s = ((a - x) * (X - x) + (b - z) * (Z - z)) / Math.hypot(X - x, Z - z)
    const cuts = roads.find((r) => r.id === id)!.entries
    assert.ok(cuts.some(([dir, lo, hi]) => dir === side && lo < s - 4.3 && hi > s + 4.3))
  }
  const fixtures = sideSites.filter(([, u, v]) => u < -670 && v > 670 && v < 720)
  assert.equal(fixtures.filter(([k]) => k === 'rack').length, 4)
  assert.equal(fixtures.filter(([k]) => k === 'bin').length, 2)
  assert.equal(sevenWells.length, 8)
  for (const [u, v] of sevenWells) {
    assert.ok(!inLane(display, ...avenue(u, v)))
    for (const [, x, z] of fixtures) assert.ok(Math.hypot(u - x, v - z) > 1)
  }
  for (const p of display.trees!) {
    const [u, v] = inAvenue(...p)
    assert.ok(Math.abs(u + 538.13) > 2.35 || v < 679.9 || v > 682.39, [u, v].join())
  }
})
