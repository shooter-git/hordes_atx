import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { avenue, inAvenue, sideTree } from '../src/avenuePlan'
import { City } from '../src/city'
import { clearRoads, inLane } from '../src/clearance'
import { paving } from '../src/pavedEdges'
import { lampSites } from '../src/lampSites'
import { profileStreets } from '../src/streetProfiles'
import { placeFurniture, type Fixture } from '../src/furniture'
import { Batch } from '../src/mesh'
import { serviceLanes } from '../src/serviceLanes'
import type { World, Point } from '../src/world'

import { fifthWalk, fifthSites } from '../src/fifthWalk'
import { signsFor, roadside } from '../src/streetSigns'
import { registerPedestrians } from '../src/junction'
import { streetTrees } from '../src/trees'
import { avenuePaint, congressBlock } from '../src/congressStreet'
import { direction, crossSection, crossStreet, crossPaint } from '../src/northStreets'

const source: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const w = profileStreets(clearRoads(source), source)
const city = new City(source)
const roads = [667, 668, 683, 849, 1272]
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

test('Fifth approaches keep both pavement edges through loading bays and the Brazos alley', () => {
  for (const [id, station, lo, hi] of [
    [667, 815.9, 91.19, 104.85],
    [667, 839, 91.04, 107.21],
    [668, 19.1, 885.97, 901.4],
    [668, 60, 886.28, 902.02],
    [683, 826.67, -177.24, -163.92],
    [683, 862.25, -177.35, -163.7],
    [849, 815.48, -45.21, -27.25],
    [849, 880, -45.61, -27.35],
    [1272, -150, 884.54, 897.55],
    [1272, -100, 883.02, 901.77],
    [1272, -55, 885.93, 899.04],
  ]) {
    const { r, fit, x, z, a, b } = frame(id)
    assert.strictEqual(r, source.roads[id])
    for (const edge of [lo, hi]) {
      const [u, v] = id === 1272 || id === 668 ? avenue(station, edge) : avenue(edge, station)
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

test('Congress gains opposing turn pockets, Fifth runs east and both side streets carry two-way traffic', () => {
  const r = w.roads[849],
    g = new Batch()
  assert.equal(congressBlock(r), 500)
  avenuePaint(r, g, city.ground, 13, 96)
  assert.ok(g.pos.length > 1500 && g.pos.every(Number.isFinite))
  for (const [id, lanes, dir] of [
    [1272, 4, -1],
    [668, 3, 1],
    [667, 3, 0],
    [683, 2, 0],
  ]) {
    const r = w.roads[id]
    assert.equal(direction(r), dir)
    assert.equal(crossSection(crossStreet(r), r).lanes, lanes)
  }
  for (const [id, start, end] of [
    [849, 17.86, 19.73],
    [683, 19.31, 20.91],
    [667, 17.28, 18.25],
    [668, 17.86, 17.28],
    [1272, 17.86, 19.31],
  ]) {
    const { r } = frame(id)
    assert.ok(Math.abs(city.ground(...r.p[0]) - start) < 0.105)
    assert.ok(Math.abs(city.ground(...r.p[1]) - end) < 0.105)
  }
})

test('Both service lanes run between buildings, blending into the asphalt', () => {
  for (const [id, u] of [
    ['569132', -106],
    ['503010', 34],
  ] as const) {
    const g = new Batch()
    serviceLanes(id, g, new Batch(), new Batch(), city.ground)
    assert.ok(g.pos.length > 500)
    for (let j = 0; j < g.pos.length; j += 3) {
      const [x, y, z] = g.pos.slice(j, j + 3)
      if (inLane(w, x, z)) assert.ok(y - city.ground(x, z) < 0.03, [id, inAvenue(x, z)].join())
    }
    for (let v = 796; v < 881; v++) assert.ok(!city.blocked(...avenue(u, v), 0.55))
  }
})

test('Seating, twelve bicycle stands and bins clear the curb at both feet', () => {
  const fixes: Fixture[] = []
  placeFurniture(w, () => ({ fixtures: fixes, trees: [] as Point[] }))
  assert.equal(fifthSites.filter(([kind]) => kind === 'rack').length, 12)
  for (const [kind, u, v, a] of fifthSites) {
    const [x, z] = avenue(u, v)
    assert.equal(fixes.filter((p) => p.kind === kind && p.row[0] === x && p.row[1] === z).length, 1)
    for (const side of [-1, 0, 1]) {
      const t = side * (kind === 'bench' ? 0.99 : 0.37)
      const p: Point = [x + t * Math.cos(a), z + t * Math.sin(a)]
      assert.ok(!inLane(w, ...p) && !city.blocked(...p, 0.27), [u, v].join())
    }
  }
  for (const id of [9574, 9598, 9757]) {
    const raw = source.trees![id]
    const p = sideTree(raw) ?? raw
    assert.ok(w.trees!.some(([x,z])=>x===p[0]&&z===p[1]))
    assert.ok(Math.hypot(p[0]-raw[0],p[1]-raw[1])<1.8 && !inLane(w,...p))
  }
  const g = new Batch(),
    lights = new Batch()
  for (const id of ['505100', '569132']) fifthWalk(id, g, lights, city.ground)
  assert.ok(g.pos.every(Number.isFinite) && lights.pos.length > 0)
  const beds = streetTrees(w, city),
    occupied = beds.slice()
  registerPedestrians(w, beds, occupied)
  const posts = signsFor(w, city, occupied)
  const corner = posts.find(([x, z]) => x === -159.1 && z === 782.4)!
  assert.equal(corner.length, 6)
  const panels = new Batch()
  roadside(corner, g, panels, city.ground)
  assert.equal(panels.idx.length, 24)
  assert.ok(panels.uv.every((t) => t >= 0 && t <= 1))
})

test('The eastbound combined arrow joins the shaft without crossing the through head', () => {
  const paint = new Batch()
  crossPaint(w.roads[668], paint, city.ground, 14, 119)
  // The last lane has a fourteen-point contour. Check the rendered fill
  // as well as its triangulation, including the small inside shoulders.
  const first = paint.pos.length / 3 - 14
  const triangles = paint.idx.filter((i) => i >= first)
  assert.equal(triangles.length, 36)
  let area = 0
  for (let k = 0; k < triangles.length; k += 3) {
    const [a, b, c] = triangles.slice(k, k + 3).map((i) => i * 3)
    const p = paint.pos
    area += Math.abs((p[b] - p[a]) * (p[c + 2] - p[a + 2]) - (p[c] - p[a]) * (p[b + 2] - p[a + 2])) / 2
  }
  assert.ok(Math.abs(area - 1.91285) < 0.002, String(area))
})
