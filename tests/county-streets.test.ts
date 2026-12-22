import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { FrontSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { avenue } from '../src/avenuePlan'
import { City } from '../src/city'
import { clearRoads, inLane } from '../src/clearance'
import roads from '../src/data/countyRoads.json'
import { lampSites } from '../src/lampSites'
import { Batch } from '../src/mesh'
import { middlePaving } from '../src/middlePaving'
import { paving } from '../src/pavedEdges'
import { countyPaint } from '../src/sideStreets'
import { profileStreets } from '../src/streetProfiles'
import { signsFor } from '../src/streetSigns'
import { squareTrees } from '../src/wooldridge'
import type { World } from '../src/world'

const raw: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const display = profileStreets(clearRoads(raw), raw)
const city = new City(raw)

test('The nine county approaches preserve both through lanes and each measured driveway', () => {
  assert.deepEqual(
    roads.map((r) => r.id).sort((a, b) => a - b),
    [49, 100, 109, 165, 262, 463, 734, 946, 972]
  )
  let cuts = 0,
    lamps = 0
  for (const { id, entries } of roads) {
    const r = display.roads[id],
      fit = paving(r)!
    assert.deepEqual(r.p, raw.roads[id].p)
    const [[x, z], [X, Z]] = r.p,
      n = Math.hypot(X - x, Z - z)
    const point = (s: number, d: number) =>
      [x + ((X - x) * s + (Z - z) * d) / n, z + ((Z - z) * s - (X - x) * d) / n] as const
    for (const side of [-1, 1]) {
      for (let i = 0; i <= Math.floor(n); i++) {
        const s = side > 0 ? i : n - i
        const [a, b] = point(s, fit.offset(s, side * 1.5))
        assert.ok(!city.blocked(a, b, 0.34) && !city.wet(a, b), [id, side, s].join())
      }
    }
    for (const [side, a, b] of entries) {
      const s = (a + b) * 0.5
      const [u, v] = point(s, fit.offset(s, side * (r.w / 2 + 0.66)))
      assert.ok(!inLane(display, u, v) && !city.blocked(u, v, 0.25), [id, s, side].join())
      cuts++
    }
    lampSites(display, r, 1, (s, d, side) => {
      const [u, v] = point(s, d)
      assert.ok(!inLane(display, u, v) && !city.blocked(u, v, 0.25), [id, s, side].join())
      assert.ok(!entries.some(([dir, a, b]) => side === dir && s > a - 1 && s < b + 1))
      lamps++
    })
  }
  assert.equal(cuts, 26)
  // One light gave way to the planted bed beside the county garage.
  assert.equal(lamps, 54)
})

test('Stop-controlled crossings trim separators and preserve the eastbound West Tenth approach', () => {
  let count = 0
  for (const row of roads) {
    const bars = new Set<number>(),
      lines = new Set<number>(),
      worn = new Map<number, number[]>()
    const length = Math.hypot(row.start[0] - row.end[0], row.start[1] - row.end[1])
    const range = countyPaint(
      row,
      (a, d, b, e, width) => {
        if (width === 0.56) {
          // Bars along the lanes, at the garage corner only.
          assert.equal(d, e)
          assert.ok(Math.abs(a - b) <= 0.81)
          worn.set(d, [...(worn.get(d) ?? []), a, b])
          return
        }
        assert.equal(a, b)
        assert.ok(Math.abs(d - e) <= 0.681)
        if (width === 0.34) bars.add(a)
        else lines.add(a)
      },
      6,
      length - 6
    )!
    assert.ok(range.last - range.first > 60)
    assert.ok([...lines, ...bars].every((s) => s < range.first || s > range.last))
    const crossings = lines.size / 2 + (worn.size ? 1 : 0)
    assert.equal(worn.size > 0, [165, 262, 972].includes(row.id))
    for (const [d, along] of worn) {
      assert.ok(Math.abs(d) < row.width)
      assert.ok(Math.abs(Math.max(...along) - Math.min(...along) - 2.4) < 0.01)
      assert.ok(along.every((s) => s < range.first || s > range.last))
    }
    if (row.id === 972) assert.ok(bars.size === 1 && [...bars][0] < 14)
    else assert.equal(bars.size, crossings)
    count += crossings
  }
  assert.equal(count, 15)
  const signs = signsFor(display, city)
  for (const [u, v] of [
    [-591.72, 228.77],
    [-483.24, 447.78],
    [-479.35, 229.25],
  ]) {
    const [x, z] = avenue(u, v)
    assert.ok(signs.some(([X, Z, kind]) => kind === 0 && Math.hypot(x - X, z - Z) < 0.02))
  }
  for (const [x, z] of squareTrees) assert.ok(!inLane(display, x, z))
})

test('Woodmansee Plaza and the public alley retain continuous top-facing surfaces', () => {
  const walk = new Batch(),
    parking = new Batch()
  middlePaving(raw.buildings, walk, parking, city.ground)
  const surfaces = [walk, parking].map((g) => new MeshBVH(g.geo()))
  const check = (u: number, v: number) => {
    const [x, z] = avenue(u, v),
      h = city.ground(x, z)
    const ray = new Ray(new Vector3(x, h + 2, z), new Vector3(0, -1, 0))
    const rise = Math.max(...surfaces.map((q) => q.raycastFirst(ray, FrontSide)?.point.y ?? -Infinity)) - h
    assert.ok(rise > -0.08 && rise < 0.18, [u, v, rise].join())
  }
  for (let v = 248; v < 334; v += 0.5) {
    const u = -500.203 + (v - 244.943) * 0.00495
    // The block edging of the bank takes the east side of the walk here.
    const bank = v > 275 && v < 287.6
    for (const d of bank ? [-3, -2, -0.9] : [-1, 0, 1]) check(u + d, v)
  }
  // The Nueces sidewalk owns the first six metres of the service crossing.
  for (let u = -589.9; u < -507; u += 0.5) check(u, 398.43 + 0.01 * (u + 604))
})
