import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { clearRoads, inLane } from '../src/clearance'
import { layMedians, mediansOf } from '../src/medians'
import { Batch } from '../src/mesh'
import { crossStreet } from '../src/northStreets'
import { socoRoad } from '../src/socoPlan'
import { profileStreets } from '../src/streetProfiles'
import { lampStreets, measuredStreets, measureStreets } from '../src/streetWidths'
import type { Road, World } from '../src/world'

const world = JSON.parse(readFileSync('public/data/world.json', 'utf8')) as World
const before = JSON.stringify(world.roads)
measureStreets(world)
const profiled = profileStreets(clearRoads(world), world)
const display = measuredStreets(profiled, world)
const moved = display.roads
  .map((r, i) => [profiled.roads[i], r] as [Road, Road])
  .filter(([a, b]) => a !== b)
const length = (r: Road) =>
  r.p.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - r.p[i][0], p[1] - r.p[i][1]), 0)

test('measured streets keep their order, their names and the points where they meet', () => {
  assert.equal(display.roads.length, profiled.roads.length)
  assert.ok(moved.length > 600, `${moved.length} streets`)
  for (const [a, b] of moved) {
    assert.equal(a.name, b.name)
    // East Second stops short of Waller Creek: a hotel's drive leaves Red River further south.
    // The two halves of the boulevard at the Blanton Museum meet in its middle, not at the map's point.
    if ([414, 456].includes(profiled.roads.indexOf(a))) assert.deepEqual(b.p[0], [179.6, -659.8])
    else if (a !== profiled.roads[1285]) assert.deepEqual(b.p[0], a.p[0])
    else assert.ok(Math.hypot(b.p[0][0] - a.p[0][0], b.p[0][1] - a.p[0][1]) < 21)
    // West Fifteenth's two carriageways reach the viaduct side by side, and the
    // lane by the railway ends short of the track.
    if (![182, 428, 1065].includes(profiled.roads.indexOf(a))) assert.deepEqual(b.p.at(-1), a.p.at(-1))
    else assert.ok(Math.hypot(b.p.at(-1)![0] - a.p.at(-1)![0], b.p.at(-1)![1] - a.p.at(-1)![1]) < 4.2)
    assert.ok(b.w >= 4.5 && b.w <= 30, `${b.name} ${b.w} m`)
    assert.ok(length(b) < length(a) * 1.25 + 4, `${b.name} wanders: ${length(a)} to ${length(b)} m`)
  }
})

test('streets fitted by hand, bridges and the shared world stay as they were', () => {
  for (const [a] of moved)
    assert.ok(!crossStreet(a) && !socoRoad(a) && a.bridge == null && !a.foot && !a.meet, a.name)
  const bare = world.roads.map((r) => ({ ...r, measured: undefined }))
  assert.equal(JSON.stringify(bare), before)
})

test('no measured street runs into a standing building', () => {
  const inside = (p: [number, number][], x: number, z: number) => {
    let odd = false
    for (let i = 0, j = p.length - 1; i < p.length; j = i++)
      if (
        p[i][1] > z !== p[j][1] > z &&
        x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]
      )
        odd = !odd
    return odd
  }
  const boxes = world.buildings.map((b) => {
    const xs = b.p.map((p) => p[0]),
      zs = b.p.map((p) => p[1])
    return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]
  })
  const hits = (r: Road) => {
    let n = 0
    for (let i = 1; i < r.p.length; i++) {
      const [x, z] = r.p[i - 1],
        [X, Z] = r.p[i],
        d = Math.hypot(X - x, Z - z)
      for (let a = 1; a < d; a += 2)
        for (const side of [-1, 1]) {
          const px = x + ((X - x) * a - side * (Z - z) * (r.w / 2 - 0.6)) / d,
            pz = z + ((Z - z) * a + side * (X - x) * (r.w / 2 - 0.6)) / d
          for (const [k, b] of boxes.entries())
            if (px > b[0] && px < b[2] && pz > b[1] && pz < b[3] && inside(world.buildings[k].p, px, pz))
              n++
        }
    }
    return n
  }
  for (const [a, b] of moved) {
    const now = hits(b)
    assert.ok(now <= 1 || now <= hits(a), `${b.name} at ${b.p[0]}: ${now} samples in buildings`)
  }
})

test('median islands face up, stay out of hand-fitted streets and cost little', () => {
  const islands = mediansOf(display),
    g = new Batch()
  assert.ok(islands.length > 100, `${islands.length} islands`)
  layMedians(display, -5000, -5000, 10000, g, () => 0)
  assert.ok(g.idx.length / 3 < 25000, `${g.idx.length / 3} triangles`)
  for (let i = 0; i < g.idx.length; i += 3) {
    const [a, b, c] = g.idx.slice(i, i + 3).map((k) => g.pos.slice(3 * k, 3 * k + 3))
    const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])
    assert.ok(up > -1e-6, `triangle ${i / 3} at ${a}`)
  }
  assert.ok(Math.max(...islands.flat().map(([, z]) => Math.abs(z))) < 4000)
})

test('walks and trees the old widths had hidden are back, and none stands in a lane', () => {
  const metres = (w: World) => w.sidewalks!.reduce((s, r) => s + length(r), 0)
  const gained = metres(display) - metres(profiled),
    trees = display.trees!.length - profiled.trees!.length
  assert.ok(gained > 10000, `${Math.round(gained)} m of walk`)
  assert.ok(trees > 500, `${trees} trees`)
  const lanes = { ...display, roads: moved.map(([, b]) => b) }
  for (const p of display.trees!) assert.ok(!inLane(lanes, ...p), `tree at ${p}`)
})

test('the light of the street lamps is made along the same streets the lamps stand on', () => {
  const lit = lampStreets(world).roads
  for (const [i, r] of display.roads.entries())
    if (moved.some(([, b]) => b === r)) assert.deepEqual([lit[i].p, lit[i].w], [r.p, r.w], r.name)
})
