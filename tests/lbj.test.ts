import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { City, within } from '../src/city'
import { beds, body, bodyWalls, byTerrace, fountain, front, library, local, onTerrace, overhang, parapets, place, plinth, polePosts, ramp, terraceVolumes, terraceWay, top, west } from '../src/lbjPlan'
import { Batch } from '../src/mesh'
import { createSim } from '../src/sim'
import { playing } from '../src/sports'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const spots = {
  lawn: [0, -50],
  west: [-22, 20],
  court: [50, -34],
  plaza: [20, -12],
  beds: [54, 25],
  northwest: [-8, 60],
  behind: [10, 80],
  northeast: [52, 78],
  under: [15, -31],
  doors: [18.8, 7.4],
  plinth: [62.4, -60],
} as const

test('the terrace stands level above the lawn, with the court below it and the ramp between', () => {
  for (const [d, t] of [[-10, -20], [-10, 60], [20, -12], [54, 20], [40, 65], [62, -40]]) assert.equal(city.ground(...place(d, t)), top, [d, t].join())
  for (const [d, t] of [[0, -40], [20, -34], [45, -26], [-18, -10]]) {
    const y = city.ground(...place(d, t))
    assert.ok(y > 41 && y < 45, [d, t, y].join())
  }
  // Down the ramp in even steps, whatever level the walker was on.
  let last = top
  for (let d = ramp[0]; d <= ramp[1]; d += 0.5) {
    const y = city.ground(...place(d, -25.5), last)
    assert.ok(last - y > -0.02 && last - y < 0.3, [d, last, y].join())
    last = y
  }
  assert.ok(last < 45)
  // At its two open ends the plaza runs out on the land.
  for (const [d, t, u, v] of [[52, 67, 52, 69], [62.4, -87, 62.4, -90]]) assert.ok(Math.abs(city.ground(...place(d, t)) - city.ground(...place(u, v))) < 0.6)
})

test('walls, library and planting beds stop a walker, and the way under the overhang is free', () => {
  for (const { a, b } of parapets) assert.ok(city.blocked(...place((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), 0.1))
  for (const [d, t] of beds) assert.ok(city.blocked(...place(d + 6, t + 6), 0.3))
  const [[d0, t0], [d1, t1]] = body
  assert.ok(city.blocked(...place((d0 + d1) / 2, (t0 + t1) / 2), 0.3))
  for (const [d, t] of [[d0 - 1.4, 30], [d1 + 1.4, 30], [18, t0 - 1.4], [18, t1 + 1.4]]) assert.ok(!city.blocked(...place(d, t), 0.35), [d, t].join())
  assert.ok(city.blocked(fountain.x, fountain.z, 0.3) && !city.blocked(fountain.x + fountain.r + 1, fountain.z, 0.35))
  assert.ok(terraceVolumes.every((v) => v.p.every(([x, z]) => within(x, z, city.boundary))) && bodyWalls.h > overhang)
})

test('the terrace draws near and far, and stays light', () => {
  const [x, z] = place(20, 20),
    seen = new Set<string>()
  for (const [u, v] of [[x, z], [fountain.x, fountain.z], place(west, front), place(plinth, -80)]) {
    const [i, j] = [Math.floor(u / 240), Math.floor(v / 240)]
    if (seen.has([i, j].join())) continue
    seen.add([i, j].join())
    const count = [true, false].map((near) => {
      const g = new Batch()
      playing(i * 240 + 1, j * 240 + 1, g, city.ground, near, city.ground)
      assert.ok(g.pos.every(Number.isFinite) && g.idx.every((k) => k < g.pos.length / 3))
      return g.idx.length / 3
    })
    assert.ok(count[0] < 40_000 && count[1] < 9_000, [i, j, ...count].join())
  }
})

test('whoever chases somebody finds the way round every wall of the terrace', () => {
  for (const [from, a] of Object.entries(spots))
    for (const [to, b] of Object.entries(spots)) {
      if (from === to) continue
      let [x, z] = place(a[0], a[1]),
        y = city.ground(x, z),
        n = 0
      const [u, v] = place(b[0], b[1])
      let way: readonly [number, number] | number[] = [u, v]
      while (Math.hypot(u - x, v - z) > 0.7 && n < 2600) {
        if (n++ % 3 === 0) way = terraceWay({ x, z }, { x: u, z: v }) ?? [u, v]
        const l = Math.max(0.12, Math.hypot(way[0] - x, way[1] - z))
        x += ((way[0] - x) / l) * 0.12
        z += ((way[1] - z) / l) * 0.12
        const h = city.ground(x, z, y),
          at = `${from} to ${to} at ${local(x, z).map((q) => q.toFixed(1))}`
        assert.ok(!city.blocked(x, z, 0.3), `${at} is blocked`)
        assert.ok(Math.abs(h - y) < 0.6, `${at} has a step of ${(h - y).toFixed(2)}`)
        y = h
      }
      assert.ok(n < 2600, `${from} never reaches ${to}`)
    }
})

test('a game saved before the terrace puts nobody in a wall or under the floor', async () => {
  const sim = await createSim(world, ['p'], 'runner')
  const next = await createSim(world, ['p'], 'runner')
  for (const [d, t] of [[-10, 20], [20, 63], [17, 30], [44, 12], [west, 10], [62, -50], [10, front]]) {
    const saved = JSON.parse(sim.save()),
      [x, z] = place(d, t)
    Object.assign(saved, { bedRevision: 3, roofRevision: 3 })
    Object.assign(saved.state.players.p, { x, z, y: 45, roof: '', inside: '', vehicle: '' })
    next.load(JSON.stringify(saved))
    const p = next.state.players.p
    assert.ok(!next.blocked(p.x, p.z, 0.35), [d, t].join())
    assert.ok(Math.abs(p.y - next.ground(p.x, p.z, p.y)) < 0.05, [d, t, p.y].join())
    assert.ok(!onTerrace(p.x, p.z) || p.y > 44, [d, t, p.y].join())
  }
})

test('the library is entered by the low front of its south end, and its roof is as high as before', async () => {
  const sim = await createSim(world, ['p'], 'runner'),
    a = sim.access.find((a) => a.id === library)!
  const [d, t] = local(a.door.x, a.door.z)
  assert.ok(Math.abs(d - 18.8) < 0.1 && t > body[0][1] && t < body[0][1] + 5 && a.door.y === top && a.roofY === 77.03, [d, t, a.door.y, a.roofY].join())
  for (const { x, z, r } of polePosts()) assert.ok(byTerrace(x, z) && r > 0.1 && !city.blocked(x, z, 0.1))
})
