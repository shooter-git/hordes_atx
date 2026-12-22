import { gardenPaths } from '../src/mall'
import gardens from '../src/data/gardens.json'
import { boardwalkCells, pierClear } from '../src/boardwalk'
import { freewayFloor } from '../src/freeway'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { City, within } from '../src/city'
import { Batch } from '../src/mesh'
import { congressLots, countyLots, mallLots, corridor, corridorDetail } from '../src/corridor'
import type { Point, World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
function area(p: Point[]) {
  return (
    Math.abs(
      p.reduce((sum, [x, z], i) => {
        const [a, b] = p[(i + 1) % p.length]
        return sum + x * b - z * a
      }, 0)
    ) / 2
  )
}
const building = (id: string) => world.buildings.find((b) => b.id === id)!

test('Congress, county and South Mall roofs triangulate without changing the exterior area', () => {
  for (const [id, split, n] of [
    ['651841', congressLots, 5],
    ['677681', countyLots, 3],
    ['714471', mallLots, 5],
    ['732528', mallLots, 5],
  ] as const) {
    const b = building(id),
      lots = split(b.p)
    assert.equal(lots.length, n)
    assert.ok(Math.abs(area(b.p) - lots.reduce((sum, p) => sum + area(p), 0)) < 1e-6)
    for (const p of lots) {
      const g = new Batch()
      g.cap(p, 0, 0)
      let surface = 0
      for (let i = 0; i < g.idx.length; i += 3) surface += area(g.idx.slice(i, i + 3).map((k) => p[k]))
      assert.ok(Math.abs(surface - area(p)) < 1e-6, id + ' crossing seam')
    }
  }
  city.addAccess()
  const r = city.access.find((r) => r.id === '677681')!
  const center = countyLots(building(r.id).p)[1]
  for (const x of [-4.5, 4.5])
    for (const z of [-4.5, 4.5]) assert.ok(within(r.roofX + x, r.roofZ + z, center))
  assert.ok(Math.abs(r.roofY - 41.55) < 0.02)
  assert.equal(building(r.id).h, 62.78)
})

test('theatre, county and pizza fronts produce complete meshes and retain street details', () => {
  for (const id of ['651841', '677681', '484073', '507047']) {
    const b = building(id)
    const solid = new Batch(),
      lamps = new Batch(),
      extra = new Batch()
    assert.ok(corridor(b, solid, lamps, city.ground(...b.p[0]), city.ground, true))
    corridorDetail(b, extra, city.ground)
    for (const g of [solid, lamps, extra]) {
      assert.ok(g.pos.every(Number.isFinite) && g.uv.every(Number.isFinite))
      assert.equal(g.pos.length, g.rgb.length)
      assert.equal(g.pos.length * 2, g.uv.length * 3)
      assert.ok(g.idx.every((k) => k >= 0 && k * 3 < g.pos.length))
    }
    if (id === '677681') assert.ok(extra.idx.length >= 6 * 6)
    else assert.ok(extra.uv.some((n) => n < -100))
    if (id !== '677681') assert.ok(lamps.idx.length > 100)
  }
})

test('Congress centerline climbs from the lake to Monroe with a continuous south landing', () => {
  const trace = world.roads
    .filter(
      (r) =>
        ['CONGRESS AVE', 'S CONGRESS AVE'].includes(r.name ?? '') &&
        r.p.every((p) => p[1] >= 216 && p[1] <= 2969)
    )
    .map((r) => (r.p[0][1] > r.p[r.p.length - 1][1] ? [...r.p].reverse() : r.p))
    .sort((a, b) => a[0][1] - b[0][1])
  let length = 0,
    last: Point | undefined
  for (const p of trace) {
    if (last) assert.deepEqual(last, p[0])
    last = p[p.length - 1]
    for (let i = 1; i < p.length; i++) {
      const [a, b] = p[i - 1],
        [u, v] = p[i],
        l = Math.hypot(u - a, v - b),
        n = Math.ceil(l / 2)
      length += l
      let prev = city.ground(a, b)
      for (let k = 0; k <= n; k++) {
        const x = a + ((u - a) * k) / n,
          z = b + ((v - b) * k) / n,
          y = city.ground(x, z)
        assert.ok(Math.abs(y - prev) <= (0.071 * l) / n, 'grade at ' + z)
        prev = y
        for (const offset of [-5, 0, 5]) {
          const X = x + (offset * (v - b)) / l,
            Z = z - (offset * (u - a)) / l
          assert.ok(!city.blocked(X, Z, 1.5) && !city.wet(X, Z))
        }
      }
    }
  }
  assert.ok(Math.abs(length - 2890.52) < 0.1)
  for (const [x, z, h] of [
    [-107.1, 216.1, 26.96],
    [-496.8, 1442.2, 13.46],
    [-591.5, 1729.4, 9.08],
    [-662.1, 1947.8, 6.7],
    [-956.7, 2860, 32.87],
    [-988.8, 2968.5, 35.84],
  ])
    assert.ok(Math.abs(city.ground(x, z) - h) < 0.1)
})

test('full-width boardwalk clears the fine terrain mesh on both edges and along its center', () => {
  const t = world.terrain
  const refined = boardwalkCells(world)
  let length = 0
  for (const r of world.roads) {
    if (r.name !== 'Boardwalk Trail' || !r.bridge) continue
    for (let i = 1; i < r.p.length; i++) {
      const [a, b] = r.p[i - 1],
        [u, v] = r.p[i],
        l = Math.hypot(u - a, v - b),
        n = Math.ceil(l / 0.5)
      length += l
      for (let k = 0; k <= n; k++)
        for (const offset of [-r.w / 2, 0, r.w / 2]) {
          const x = (a + ((u - a) * k) / n + (offset * (v - b)) / l - t.x) / t.step,
            z = (b + ((v - b) * k) / n - (offset * (u - a)) / l - t.z) / t.step
          assert.ok(refined(3 * Math.floor(x / 3), 3 * Math.floor(z / 3)))
          const X = x * t.step + t.x,
            Z = z * t.step + t.z
          // Beside I-35 the surveyed bank rises through the mapped trail in places.
          const bank = freewayFloor(X, Z) ?? 0
          if (offset === 0) assert.equal(city.ground(X, Z, 2), Math.max(2, bank))
          const j = Math.floor(z) * t.cols + Math.floor(x)
          for (const index of [j, j + 1, j + t.cols, j + t.cols + 1])
            assert.ok(t.heights[index] < r.bridge, 'terrain above walk at ' + j)
        }
    }
  }
  assert.ok(length > 1300)
})

test('I-35 stays above the boardwalk and its columns clear the trail', () => {
  // The surveyed deck lies at 10.04.
  assert.ok(Math.abs(city.ground(453.34, 2811.53, 10) - 10) < 0.1)
  // The trail comes ashore here, on a bank surveyed at 3.9 m.
  const bank = city.ground(453.34, 2811.53, 2)
  assert.ok(bank >= 2 && bank < 4.2, `${bank}`)
  assert.equal(pierClear(world, 453.34, 2811.53, 1.4), false)
  assert.equal(pierClear(world, -496.8, 1442.2, 1.4), true)
})
test('mapped public walks cover both civic sites and clear the Littlefield basin', () => {
  const paving = new Batch(),
    lawn = new Batch()
  gardenPaths(paving, lawn, city.ground)
  assert.ok(paving.pos.every(Number.isFinite) && lawn.pos.every(Number.isFinite))
  assert.equal(gardens.basin.length, 27)
  assert.equal(new Set(gardens.paths.map((p) => p.id)).size, 320)
  assert.ok(gardens.paths.some((p) => p.p[0][1] < -1000))
  assert.ok(gardens.paths.some((p) => p.p[0][1] > 0))
  assert.ok(city.blocked(36, -1018))
  assert.ok(!city.blocked(58, -1022))
  assert.ok(city.ground(44, -1136) - city.ground(36, -1018) > 7)
})

test('South Mall ridge caps follow OSM heights at the individual entrance grades', () => {
  for (const [id, ends] of [
    ['714471', [1, 5, 9]],
    ['732528', [19, 15, 11]],
  ] as const) {
    const b = building(id),
      g = new Batch()
    assert.ok(corridor(b, g, new Batch(), 0, city.ground, true))
    const lots = mallLots(b.p)
    for (const [index, i] of ends.entries()) {
      const base = (city.ground(...b.p[i]) + city.ground(...b.p[(i + 1) % 20])) / 2
      const target = id === '732528' && index === 2 ? 16 : 20
      let peak = -Infinity
      for (let j = 0; j < g.pos.length; j += 3) {
        if (within(g.pos[j], g.pos[j + 2], lots[index * 2])) peak = Math.max(peak, g.pos[j + 1])
      }
      assert.ok(Math.abs(peak - base - target) < 0.001)
    }
  }
})
