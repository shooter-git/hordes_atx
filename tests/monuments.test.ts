import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Batch } from '../src/mesh'
import { City, within } from '../src/city'
import { crowns } from '../src/canopy'
import { buildMonument, monumentIds, monuments } from '../src/monuments'
import { basins, brickWalks, laidAnew, level, monumentSolids, sites, spot, stances, toRings, type SiteId } from '../src/monumentPlan'
import garden from '../src/data/gardens.json'
import square from '../src/data/square.json'
import type { World } from '../src/world'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(w)
const ground = (x: number, z: number) => city.ground(x, z)

test('the official list of twenty-two monuments stands on the Capitol grounds, with the two bronzes at the State Library', () => {
  assert.equal(monumentIds.length, 24)
  // The four of the first survey have not moved.
  const [rangers, alamo, confederate, firemen] = square.monuments
  for (const [id, [x, z]] of [['rangers', rangers], ['alamo', alamo], ['confederate', confederate], ['firemen', firemen]] as const) assert.deepEqual([sites[id].x, sites[id].z], [x, z])
})
test('each monument rests on its ground, and no figure floats above its stone or sinks into it', () => {
  for (const id of monumentIds) {
    const g = new Batch(),
      s = sites[id],
      base = level(s, ground)
    buildMonument(g, ground, id)
    assert.ok(g.pos.every(Number.isFinite), id)
    // Every stone goes into the ground wherever it slopes under it.
    let low = Infinity
    for (let i = 1; i < g.pos.length; i += 3) low = Math.min(low, g.pos[i])
    assert.ok(low < base, id)
    for (const [name, u, y, d] of stances[id] ?? []) {
      const [x, z] = spot(s, u, d)
      let top = -Infinity
      for (let i = 0; i < g.idx.length; i += 3) {
        const t = [0, 1, 2].map((k) => g.idx[i + k] * 3)
        const [a, b, c] = t.map((k) => [g.pos[k], g.pos[k + 2]])
        const n = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if (Math.abs(n) < 1e-6) continue
        const p = ((x - a[0]) * (c[1] - a[1]) - (z - a[1]) * (c[0] - a[0])) / n,
          q = ((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])) / n
        if (p < 0 || q < 0 || p + q > 1) continue
        top = Math.max(top, g.pos[t[0] + 1] + p * (g.pos[t[1] + 1] - g.pos[t[0] + 1]) + q * (g.pos[t[2] + 1] - g.pos[t[0] + 1]))
      }
      assert.ok(Math.abs(top - base - y) < 0.13, `${id} ${name} ${(top - base).toFixed(2)} for ${y}`)
    }
  }
})
test('nobody walks through the stones, and the Alamo monument stays open to walk under', () => {
  const stopped = (id: SiteId, u: number, d: number) => city.blocked(...spot(sites[id], u, d), 0.3)
  for (const id of ['firemen', 'confederate', 'rangers', 'cowboy', 'hiker', 'guard', 'tablet', 'pioneer', 'liberty', 'pearl', 'greatWar', 'korea', 'disabled', 'hood', 'tejano', 'vietnam', 'freedom', 'jones', 'houston'] as const) assert.ok(stopped(id, 0, 0), id)
  assert.ok(!stopped('alamo', 0, 0))
  assert.ok(stopped('alamo', 1.5, 1.5))
  // The way round the Peace Officers' table is clear, and so is the gap in its wall.
  for (const a of [0, 45, 90, 135, 180, 225, 270, 315]) assert.ok(!stopped('officers', 6 * Math.sin((a * Math.PI) / 180), 6 * Math.cos((a * Math.PI) / 180)), String(a))
  assert.ok(stopped('officers', 5.6, -5.6))
})
test('no mapped tree grows out of a monument, and no mapped walk runs into one', () => {
  for (const b of monumentSolids) for (const [x, z] of crowns) assert.ok(!within(x, z, b.p, 0.3), `${b.id} ${x} ${z}`)
  const ids = new Set(garden.paths.map((p) => p.id))
  assert.equal(garden.paths.filter(laidAnew).length, 8)
  for (const id of brickWalks) assert.ok(ids.has(id), String(id))
  for (const path of garden.paths) {
    if (laidAnew(path)) continue
    for (let i = 1; i < path.p.length; i++) {
      const [a, b] = [path.p[i - 1], path.p[i]],
        n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5)
      for (let k = 0; k <= n; k++) {
        const x = a[0] + ((b[0] - a[0]) * k) / n,
          z = a[1] + ((b[1] - a[1]) * k) / n
        // The walks to the wall of African American history and to the Vietnam monument end under them.
        if ([508705282, 1131088136].includes(path.id) && Math.hypot(x - path.p.at(-1)![0], z - path.p.at(-1)![1]) < 2.5) continue
        for (const s of monumentSolids) assert.ok(!within(x, z, s.p), `${s.id} on walk ${path.id} at ${x.toFixed(1)}, ${z.toFixed(1)}`)
      }
    }
  }
})
test('the stones of the whole square stay within their share of triangles', () => {
  const g = new Batch()
  monuments(g, ground)
  assert.ok(g.idx.length / 3 < 23000, String(g.idx.length / 3))
})
test('every walk that comes off the ones round the two fountains is of the same brick', () => {
  const short = garden.paths.filter((p) => p.w < 3 && p.p.some(([a, b]) => basins.some(([x, z]) => Math.hypot(a - x, b - z) < 10)))
  assert.equal(short.length, 7)
  for (const path of short) assert.ok(brickWalks.has(path.id) || laidAnew(path), String(path.id))
})
test('the brick walks reach the rings they lead to, and stop short of what stands in them', () => {
  const near = (x: number, z: number) => [sites.firemen, sites.confederate, sites.alamo, sites.rangers, ...basins.map(([x, z]) => ({ x, z }))].find((s) => Math.hypot(s.x - x, s.z - z) < 7.5)
  let ends = 0
  for (const path of garden.paths) {
    if (!brickWalks.has(path.id) || laidAnew(path)) continue
    const p = toRings(path.p as [number, number][])
    for (const [x, z] of [p[0], p.at(-1)!]) {
      const s = near(x, z)
      if (!s) continue
      ends++
      assert.ok(Math.hypot(s.x - x, s.z - z) < 5.6, `${path.id} ${Math.hypot(s.x - x, s.z - z).toFixed(1)}`)
      assert.ok(!monumentSolids.some((b) => within(x, z, b.p)), String(path.id))
    }
  }
  assert.equal(ends, 12)
})
