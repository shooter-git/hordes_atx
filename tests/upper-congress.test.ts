import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { bayMouths, bays, clearOfBays, inBay } from '../src/avenueBays'
import { avenue, inAvenue } from '../src/avenuePlan'
import { City } from '../src/city'
import { clearRoads, inLane } from '../src/clearance'
import { curbLine } from '../src/curbs'
import { avenueCrossing, avenuePaving, congressBlock } from '../src/congressStreet'
import bayCars from '../src/data/bayCars.json'
import upper from '../src/data/upperCongress.json'
import { placeFurniture, type Fixture } from '../src/furniture'
import { Batch } from '../src/mesh'
import { paving } from '../src/pavedEdges'
import { createSim, hullGap, hulls } from '../src/sim'
import { mappedCrowns } from '../src/mappedCrowns'
import { markStreets, paintStreet, streetPaint } from '../src/streetPaint'
import { profileStreets } from '../src/streetProfiles'
import { measuredStreets, measureStreets } from '../src/streetWidths'
import type { Point, World } from '../src/world'

const raw: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
markStreets(raw)
measureStreets(raw)
const city = new City(raw)
const drawn = measuredStreets(profileStreets(clearRoads(raw), raw), raw)
const blocks = drawn.roads.filter((r) => congressBlock(r) >= 600)
// The yellow line of the City's aerial of 2025, at two places on each block.
const yellow: Record<number, [number, number][]> = {
  600: [
    [692, -35.75],
    [764, -36.05],
  ],
  700: [
    [588, -34.95],
    [652, -35.35],
  ],
  800: [
    [476, -34.45],
    [548, -34.75],
  ],
  900: [
    [372, -33.75],
    [436, -34.15],
  ],
  1000: [
    [260, -33.05],
    [332, -33.45],
  ],
}

test('Upper Congress has the kerbs and the middle the City measured', () => {
  assert.equal(blocks.length, 5)
  for (const r of blocks) {
    const n = congressBlock(r) as 600,
      fit = paving(r)
    assert.ok(fit, String(n))
    const [x, z] = r.p[0],
      [X, Z] = r.p[1],
      len = Math.hypot(X - x, Z - z),
      a = (X - x) / len,
      b = (Z - z) / len,
      u = (s: number, d: number) => {
        const o = fit.offset(s, d)
        return inAvenue(x + a * s + b * o, z + b * s - a * o)
      }
    for (const [v, west, east] of upper.kerbs[n]) {
      const s = inAvenue(x, z)[1] - v
      // Past this the corners round off.
      if (s < fit.first + 5 || s > fit.last - 5) continue
      assert.ok(Math.abs(u(s, 10)[0] - west) < 0.12, `${n} west at ${v}: ${u(s, 10)[0]}, ${west}`)
      assert.ok(Math.abs(u(s, -10)[0] - east) < 0.12, `${n} east at ${v}`)
    }
    for (const [v, at] of yellow[n])
      assert.ok(Math.abs(u(inAvenue(x, z)[1] - v, 0)[0] - at) < 0.12, `${n} ${v}`)
  }
})

test('Two lanes each way, bicycles behind white lines, and no posts', () => {
  for (const r of drawn.roads.filter((r) => congressBlock(r) >= 300)) {
    const n = congressBlock(r),
      part = streetPaint(r, 1)
    assert.ok(part, String(n))
    const { section } = part.runs[0]
    assert.equal(section.lanes.length, n === 500 ? 5 : 4)
    const edges = section.lines.filter((l) => l.kind === 'edge').map((l) => Math.abs(l.b))
    // One line below Seventh and two above, 6 m from the yellow one.
    assert.equal(edges.length, n >= 700 ? 4 : 2)
    assert.ok(Math.abs(Math.min(...edges) - (n === 500 ? 7.55 : 6.04)) < 0.02)
    if (n >= 700) assert.ok(Math.abs(Math.max(...edges) - 6.72) < 0.02)
    let arrows = 0
    const len = Math.hypot(r.p[1][0] - r.p[0][0], r.p[1][1] - r.p[0][1])
    const height = (h: number) => assert.ok(h < 0.05)
    paintStreet(
      part,
      len,
      { from: 9, to: len - 9 },
      (a, a1, b, b1, color, h) => height(h),
      (_, color, h) => {
        height(h)
        arrows++
      }
    )
    assert.ok(arrows > 12, [n, arrows].join())
    // Three green marks for each direction over the crossing to the north.
    const g = new Batch()
    avenueCrossing(r, g, city.ground)
    assert.equal(g.pos.length / 3, n === 1000 ? 0 : 6 * 12, String(n))
    for (let i = 0; i < g.pos.length; i += 3)
      height(g.pos[i + 1] - city.ground(g.pos[i], g.pos[i + 2]) - 0.073)
  }
})

test('The bays are open to the street, and nothing stands in them', () => {
  assert.equal(bays.length, upper.bays.length)
  for (const { mouth, box } of bays) {
    assert.ok(mouth[1] - mouth[0] > 1.5 && box[2] - box[0] < 6.6, box.join())
  }
  for (const r of blocks) {
    const [south, north] = r.p.map((p) => inAvenue(...p)[1])
    for (const west of [true, false])
      bayMouths(south, north, west).reduce((last, [a, b]) => {
        assert.ok(a > last && b < south - north)
        return b
      }, 0)
  }
  const placed: Fixture[] = []
  const trees: Point[] = []
  placeFurniture(raw, () => ({ fixtures: placed, trees: trees as never[] }))
  const crowd: string[] = []
  // A tree stands where it is drawn, and its grate may touch a kerb but not lie over it.
  const fit = mappedCrowns(raw.trees)
  for (const [x, z] of [...(raw.trees ?? []).map(fit), ...trees])
    if (inBay(...inAvenue(x, z), 0.6)) crowd.push('tree ' + inAvenue(x, z).map(Math.round))
  for (const { kind, row } of placed)
    if (inBay(...inAvenue(row[0], row[1])))
      crowd.push(kind + ' ' + inAvenue(row[0], row[1]).map(Math.round))
  for (const { ring } of bays)
    for (const [u, v] of ring) if (city.blocked(...avenue(u, v), 0.1)) crowd.push('wall ' + [u, v])
  assert.deepEqual(crowd, [])
})

test('A walk is cut to the edge of a bay and no further', () => {
  const whole = [
    [-50, 260],
    [-41, 260],
    [-41, 330],
    [-50, 330],
  ]
  const area = (p: number[][]) =>
    Math.abs(
      p.reduce((n, [a, b], i) => n + a * p[(i + 1) % p.length][1] - b * p[(i + 1) % p.length][0], 0)
    ) / 2
  const pieces = clearOfBays(whole),
    left = pieces.reduce((n, p) => n + area(p), 0)
  const taken = bays.filter((b) => b.west && b.box[3] < 330).reduce((n, b) => n + area(b.hull), 0)
  assert.ok(Math.abs(area(whole) - left - taken) < 0.5)
  for (const r of blocks) {
    const g = new Batch(),
      lines = new Batch()
    avenuePaving(r, g, city.ground, drawn, g, lines)
    // The lines between the cars, face up inside the bays.
    assert.ok(lines.pos.length >= 2 * 12, String(lines.pos.length / 12))
    for (let i = 0; i < lines.idx.length; i += 3) {
      const [a, b, c] = lines.idx.slice(i, i + 3).map((k) => [lines.pos[k * 3], lines.pos[k * 3 + 2]])
      assert.ok((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0)
      assert.ok(inBay(...inAvenue(a[0], a[1])))
    }
    // Rims, floors and bricks lie face up, or stand.
    for (let i = 0; i < g.idx.length; i += 3) {
      const [a, b, c] = g.idx.slice(i, i + 3).map((k) => [g.pos[k * 3], g.pos[k * 3 + 2]])
      assert.ok((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 1e-4)
    }
    // The kerb and the strip behind it leave the bays open.
    const rim = new Batch()
    curbLine(rim, r, drawn, city.ground)
    for (let i = 0; i < rim.pos.length; i += 3)
      assert.ok(!inBay(...inAvenue(rim.pos[i], rim.pos[i + 2]), -0.35), 'kerb across a bay')
    let floor = 0
    for (let i = 0; i < g.idx.length; i += 3) {
      const p = g.idx.slice(i, i + 3).map((k) => [g.pos[k * 3], g.pos[k * 3 + 1], g.pos[k * 3 + 2]])
      const x = (p[0][0] + p[1][0] + p[2][0]) / 3,
        z = (p[0][2] + p[1][2] + p[2][2]) / 3
      // The floor of a bay meets the street under the lowered kerb.
      if (!inBay(...inAvenue(x, z), 0.3)) assert.ok(!inLane(drawn, x, z))
      if (!inBay(...inAvenue(x, z), -0.05)) continue
      floor++
      for (const [a, y, b] of p) assert.ok(Math.abs(y - city.ground(a, b) - 0.076) < 1e-3)
    }
    assert.ok(floor > 20)
  }
})

test('the cars in the bays stand nose in, clear of the traffic lanes and of each other', async () => {
  const sim = await createSim(JSON.parse(readFileSync('public/data/world.json', 'utf8')), ['one'])
  const corners = (name: string, x: number, z: number, yaw: number) => {
    const [w, front, rear] = hulls[name]
    return [
      [-w, front],
      [w, front],
      [w, -rear],
      [-w, -rear],
    ].map(([s, a]) => [
      x + Math.cos(yaw) * s + Math.sin(yaw) * a,
      z + Math.sin(yaw) * s - Math.cos(yaw) * a,
    ])
  }
  assert.ok(bayCars.length >= 12)
  for (const [id, name, x, z, yaw] of bayCars as [string, string, number, number, number][]) {
    const v = sim.state.vehicles.find((a) => a.id === id)!
    assert.ok(v, id + ' was left out')
    const at = corners(name, x, z, yaw).map(([p, q]) => inAvenue(p, q))
    // Both front corners are past the kerb, in the bay.
    for (const [u, w] of at.slice(0, 2)) assert.ok(inBay(u, w, 0), id + ' nose')
    // The tail is out of the lanes: the bike lane and its buffer are 2.4 m wide.
    const bay = bays.find(
      (b) =>
        inBay(at[0][0], at[0][1], 0) &&
        at[0][0] >= b.box[0] - 1 &&
        at[0][0] <= b.box[2] + 1 &&
        at[0][1] >= b.box[1] - 1 &&
        at[0][1] <= b.box[3] + 1
    )!
    const kerb = bay.west ? bay.box[2] : bay.box[0]
    for (const [u] of at) assert.ok((bay.west ? u - kerb : kerb - u) < 0.4, id + ' tail')
    for (const o of sim.state.vehicles)
      if (o !== v)
        assert.ok(
          corners(name, x, z, yaw).every(([p, q]) => hullGap(o, p, q) > 0.6),
          id + ' beside ' + o.id
        )
  }
})
