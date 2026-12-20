import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { avenue, inAvenue } from '../src/avenuePlan'
import { City } from '../src/city'
import { clearRoads, inLane } from '../src/clearance'
import roads from '../src/data/westRoads.json'
import panels from '../src/data/westPaving.json'
import { lampSites } from '../src/lampSites'
import { direction } from '../src/northStreets'
import { paving } from '../src/pavedEdges'
import { countyPaint } from '../src/sideStreets'
import { profileStreets } from '../src/streetProfiles'
import { signsFor } from '../src/streetSigns'
import type { World } from '../src/world'

const source: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const raw = JSON.stringify(source.roads)
const display = profileStreets(clearRoads(source), source)
const city = new City(source)

test('West Seventh turns beneath the upper road without flattening its two eastbound lanes', () => {
  assert.equal(JSON.stringify(source.roads), raw)
  for (const i of [352, 1213, 1214]) {
    const r = display.roads[i]
    assert.ok(source.roads[i].p.length > 2)
    assert.deepEqual(r.p, [source.roads[i].p[0], source.roads[i].p.at(-1)])
    assert.equal(direction(r), -1)
  }
  // Two paved strips remain separate until the measured island ends.
  for (const [u, upper, between, lower] of [
    [-484, 664.5, 671.0, 677.6],
    [-464, 665.0, 671, 677.2],
    [-440, 665.6, 671, 677.1],
    [-425, 666.3, 671, 676.8],
  ]) {
    assert.ok(inLane(display, ...avenue(u, upper)))
    assert.ok(!inLane(display, ...avenue(u, between)))
    assert.ok(inLane(display, ...avenue(u, lower)))
  }
  for (let v = 664; v < 680; v += 0.25) assert.ok(inLane(display, ...avenue(-412, v)))
})

test('West Seventh through Ninth preserve the measured entrances, lamps and both traffic approaches', () => {
  let cuts = 0,
    lamps = 0,
    lines = 0
  assert.equal(roads.length, 9)
  assert.equal(
    roads.reduce((total, r) => total + r.curbs.length, 0),
    222
  )
  for (const row of roads) {
    const { id, entries } = row
    const r = display.roads[id],
      fit = paving(r)!
    const [[x, z], [a, b]] = r.p
    const n = Math.hypot(a - x, b - z)
    function point(s: number, d: number) {
      return [x + ((a - x) * s + (b - z) * d) / n, z + ((b - z) * s - (a - x) * d) / n] as const
    }
    for (const sign of [-1, 1]) {
      for (let t = 3; t < n - 3; t += 0.5) {
        const s = sign > 0 ? t : n - t
        const p = point(s, fit.offset(s, sign * (row.lanes > 1 ? 1.35 : 0.62)))
        assert.ok(!city.blocked(...p, 0.34) && !city.wet(...p), [id, s, sign].join())
      }
    }
    lampSites(display, r, 1, (s, d, side) => {
      const p = point(s, d)
      assert.ok(!city.blocked(...p, 0.22) && !inLane(display, ...p), [id, s, side].join())
      assert.ok(!entries.some(([dir, lo, hi]) => side === dir && s >= lo - 1 && s <= hi + 1))
      lamps++
    })
    for (const [side, lo, hi] of entries) {
      const s = (lo + hi) * 0.5
      const p = point(s, fit.offset(s, side * (r.w / 2 + 0.6)))
      assert.ok(!inLane(display, ...p) && !city.blocked(...p, 0.21), [id, s, side].join())
      cuts++
    }
    const paired = new Set<number>()
    countyPaint(
      row,
      (s, a, t, b, w) => {
        assert.equal(s, t)
        assert.ok(Math.abs(a - b) <= 0.681)
        if (w === 0.15) paired.add(s)
      },
      6,
      n - 6
    )
    assert.equal(paired.size % 2, 0)
    lines += paired.size
  }
  assert.equal(cuts, 15)
  assert.equal(lamps, 45)
  assert.equal(lines, 22)
})

test('The four block surfaces have upward-facing triangles on a shared centimetre grid', () => {
  let area = 0
  for (const group of Object.values(panels)) {
    assert.deepEqual(
      group.map((g) => g.kind),
      [0, 1]
    )
    for (const { p, i } of group) {
      for (let n = 0; n < i.length; n += 3) {
        const a = 2 * i[n],
          b = 2 * i[n + 1],
          c = 2 * i[n + 2]
        const twice = (p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a])
        assert.ok(twice < 0)
        area -= twice / 20000
      }
    }
  }
  // Sum of the four surveyed patches after clipping roads, walls and curb bands.
  assert.ok(Math.abs(area - 11736.67) < 1, String(area))
})

test('The recovered blades and tree wells clear the road and adjoining walls', () => {
  const signs = signsFor(display, city)
  for (const [u, v, code] of [
    [-611.62, 658.5, 0],
    [-591.4, 663.48, 63],
    [-613.24, 569.42, 0],
    [-591.82, 555.48, 63],
    [-489.38, 610.26, 2],
    [-483.72, 554.4, 79],
    [-487.95, 464.82, 0],
    [-435.03, 570.34, 3],
  ]) {
    const [a, b] = avenue(u, v)
    assert.ok(
      signs.some(([x, z, k]) => k === code && Math.hypot(x - a, z - b) < 0.002),
      [u, v].join()
    )
  }
  for (const p of display.trees!) {
    const [u, v] = inAvenue(...p)
    if (u > -603 && u < -390 && v > 456 && v < 679) {
      assert.ok(!city.blocked(...p, 0.24) && !inLane(display, ...p), [u, v].join())
    }
  }
})
