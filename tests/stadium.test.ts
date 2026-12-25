import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createSim } from '../src/sim'
import { shoalBarrier } from '../src/shoalSpans'
import { links, nodes, stadiumWay } from '../src/stadiumRoute'
import { footing, reaches } from '../src/stepNet'
import { bowl, field, goals, high, low, mid, onField, southEnd, stacks, west, yard } from '../src/stadiumPlan'
import type { World } from '../src/world'

const world = JSON.parse(readFileSync(new URL('../public/data/world.json', import.meta.url), 'utf8')) as World,
  sim = await createSim(world, ['p'], 'runner')

/** Every place a walker comes to from here in half-metre steps, and where one could fall. */
function walk(x: number, z: number, y?: number) {
  const step = 0.5,
    [x0, x1, z0, z1] = [570, 870, -1175, -815],
    wide = (x1 - x0) / step,
    seen = new Map<number, number[]>(),
    line: [number, number, number][] = [],
    falls: string[] = []
  const at = (i: number, j: number) => [x0 + (i + 0.5) * step, z0 + (j + 0.5) * step] as const
  const add = (i: number, j: number, h: number) => {
    const k = j * wide + i,
      s = seen.get(k) ?? []
    if (s.some((v) => Math.abs(v - h) < 0.5)) return
    s.push(h)
    seen.set(k, s)
    line.push([i, j, h])
  }
  const i = Math.floor((x - x0) / step),
    j = Math.floor((z - z0) / step)
  add(i, j, sim.ground(...at(i, j), y))
  for (const [a, b, h] of line)
    for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const [X, Z] = at(a + u, b + v)
      if (X < x0 || X > x1 || Z < z0 || Z > z1 || shoalBarrier(X, Z, h, 0.32) || sim.blocked(X, Z, 0.32)) continue
      const H = sim.ground(X, Z, h)
      if (H > h + 0.85) continue
      if (H < h - 0.85) {
        if (h - H > 4.5) falls.push([X, Z, h, H].map((n) => n.toFixed(1)).join())
      } else add(a + u, b + v, H)
    }
  return { has: (X: number, Z: number, h: number) => (seen.get(Math.floor((Z - z0) / step) * wide + Math.floor((X - x0) / step)) ?? []).some((v) => Math.abs(v - h) < 0.6), falls }
}
const middle = (p: readonly (readonly number[])[], k: number) => p.reduce((s, q) => s + q[k], 0) / p.length

test('one walks from San Jacinto to the grass, every ramp and the highest row, and falls from nowhere', () => {
  const { has, falls } = walk(580, -980)
  assert.ok(has(716, -990, field), 'the grass')
  for (const s of stacks) for (let k = 0; k < s.turns; k++) assert.ok(has(...at(s, k), s.top - s.fall * (k + 0.5)), `${s.id} ${k}`)
  const kinds = new Map<string, [number, number]>()
  for (const s of yard.slabs) {
    const [x, z] = [middle(s.p, 0), middle(s.p, 1)],
      n = kinds.get(s.look) ?? [0, 0]
    n[has(Math.floor(x * 2) / 2 + 0.25, Math.floor(z * 2) / 2 + 0.25, s.a + s.b * x + s.c * z) ? 0 : 1]++
    kinds.set(s.look, n)
  }
  // A few slivers beside the tunnels are narrower than the walker.
  for (const [look, [yes, no]] of kinds) assert.ok(no <= yes * 0.06, `${look}: ${no} of ${yes + no}`)
  assert.deepEqual(falls, [])
})
const at = (s: (typeof stacks)[number], _: number) => [s.at[0] + s.u[0] * (s.half + s.tower / 2), s.at[1] + s.u[1] * (s.half + s.tower / 2)] as const

test('the field is as long and wide as a field, level, with a goal at each end', () => {
  for (let u = -54; u <= 54; u += 6) for (const v of [-24, 0, 24]) assert.ok(Math.abs(sim.ground(...onField(u, v)) - field) < 0.05, [u, v].join())
  assert.ok(Math.abs(Math.hypot(goals[0][0] - goals[1][0], goals[0][1] - goals[1][1]) - 114) < 0.1)
  for (const [x, z] of goals) assert.ok(shoalBarrier(x, z, field, 0.3))
})

test('every step of the infected through the stadium can be walked both ways', () => {
  const shut: string[] = []
  nodes.forEach((a, i) => {
    for (const j of links[i]) if (i < j && !(reaches(a, nodes[j], sim) && reaches(nodes[j], a, sim))) shut.push(`${a.x},${a.z},${a.y} to ${nodes[j].x},${nodes[j].z},${nodes[j].y}`)
  })
  assert.deepEqual(shut, [])
  assert.ok(nodes.length > 3000)
})

test('one hunted on any floor is found from the street', () => {
  const start = { x: 590, z: -1000, y: sim.ground(590, -1000) }
  for (const y of [field, low, mid, west, high]) {
    const goal = nodes.filter((n) => Math.abs(n.y - y) < 0.2)[40]
    const way: string[] = []
    let m = start,
      n = 0
    for (; n < 400; n++) {
      const next = stadiumWay(m, goal, sim)
      if (!next) break
      way.push(next.map((v) => v.toFixed(0)).join())
      const y = footing(m, next[0], next[1], sim)
      if (y === undefined) break
      m = { x: next[0], z: next[1], y }
    }
    assert.ok(Math.hypot(m.x - goal.x, m.z - goal.z) < 14 && Math.abs(m.y - goal.y) < 2.5, `${y}: at ${m.x},${m.z},${m.y} after ${n} for ${goal.x},${goal.z},${goal.y} by ${way.join(' ')}`)
  }
})

test('a game saved when the stadium was closed puts nobody in a wall, and no car in the seats', async () => {
  const old = await createSim(world, ['p'], 'runner'),
    next = await createSim(world, ['p'], 'runner')
  const car = Object.values(old.state.vehicles).find((v) => !v.air && !v.wing && !v.bag)!
  for (const [x, z] of [[570, -1000], [655, -1138], [692.5, -924], [838, -1040], [612, -900], [718, -1000]]) {
    const saved = JSON.parse(old.save())
    Object.assign(saved, { bedRevision: 4, roofRevision: 4 })
    Object.assign(saved.state.players.p, { x, z, y: 49, roof: '', inside: '', vehicle: '' })
    const v = saved.state.vehicles.find((q: { id: string }) => q.id === car.id)
    Object.assign(v, { x: x + 3, z, y: 49 })
    next.load(JSON.stringify(saved))
    const p = next.state.players.p,
      w = next.state.vehicles.find((q) => q.id === car.id)!
    assert.ok(!next.blocked(p.x, p.z, 0.3) && !shoalBarrier(p.x, p.z, p.y, 0.3), [x, z, 'player', p.x, p.y, p.z].join())
    assert.ok(p.y > next.ground(p.x, p.z, p.y) - 0.05 && (!yard.decks(p.x, p.z).length || p.y < next.ground(p.x, p.z, p.y) + 0.05), [x, z, p.y].join())
    assert.ok(!next.blocked(w.x, w.z, 0.9) && (next.ground(w.x, w.z) < field + 0.2 || !yard.decks(w.x, w.z).length), [x, z, 'car', w.x, w.y, w.z].join())
  }
})

test('the stadium stands in the city as its own floors and masses, not as the old closed blocks', () => {
  assert.ok(!sim.world.buildings.every((b) => b.id !== bowl) && !sim.world.buildings.every((b) => b.id !== southEnd))
  assert.ok(!sim.blocked(718, -1000, 2) && !sim.blocked(700, -950, 0.4))
  // One sees and shoots over the grass, not through the west side.
  assert.ok(sim.visible({ x: 700, y: field + 1.6, z: -960 }, { x: 735, y: field + 1.6, z: -1030 }))
  assert.ok(!sim.visible({ x: 585, y: 30, z: -1000 }, { x: 700, y: field + 1.6, z: -1000 }))
})
