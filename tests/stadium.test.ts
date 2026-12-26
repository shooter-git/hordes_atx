import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { congressWalls } from '../src/congressWalls'
import { Batch } from '../src/mesh'
import { StreetVisibility } from '../src/streetVisibility'
import { createSim } from '../src/sim'
import { areas, groundsPosts } from '../src/groundsPlan'
import { shoalBarrier } from '../src/shoalSpans'
import { inside } from '../src/siteFrame'
import { links, nodes, stadiumWay } from '../src/stadiumRoute'
import { footing, reaches } from '../src/stepNet'
import { bowl, field, goals, high, low, mid, onField, rounds, southEnd, stacks, west, yard } from '../src/stadiumPlan'
import { ammo, crowd, finds } from '../src/stadiumCrowd'
import type { World } from '../src/world'

const world = JSON.parse(readFileSync(new URL('../public/data/world.json', import.meta.url), 'utf8')) as World,
  sim = await createSim(world, ['p'], 'runner')
// Lamps, flagpoles and bronzes, which the city's view plants in play.
sim.plant(groundsPosts())

let toured: ReturnType<typeof walk> | undefined
/** The walk from San Jacinto, which several tests ask about. */
const tour = () => (toured ??= walk(580, -980))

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
  const { has, falls } = tour()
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

test('one can walk all over every plaza from San Jacinto', () => {
  const { has } = tour()
  for (const [i, { kind, p }] of areas.entries()) {
    let [free, reached] = [0, 0]
    const [xs, zs] = [p.map((a) => a[0]), p.map((a) => a[1])]
    for (let x = Math.min(...xs); x < Math.max(...xs); x++)
      for (let z = Math.min(...zs); z < Math.max(...zs); z++) {
        const y = sim.ground(x, z, 20)
        // Closed masses under the stairs and ramps, and the drums, are no part of a plaza.
        if (x < 571 || x > 869 || z < -1174 || z > -816 || !inside(x, z, p) || sim.blocked(x, z, 0.5) || shoalBarrier(x, z, y, 0.5) || yard.decks(x, z).length || rounds.some((r) => Math.hypot(x - r.at[0], z - r.at[1]) < r.r)) continue
        free++
        if (has(x, z, y)) reached++
      }
    assert.ok(!free || reached / free > 0.97, `${i} ${kind}: ${reached} of ${free}`)
  }
})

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

test('nobody who walks down the west stands is caught by the wall beneath them', async () => {
  const s = await createSim(world, ['p'], 'runner'), p = s.state.players.p
  Object.assign(s.state, { infiltration: false, vehicles: [], zombies: [] })
  // From row to row, slantwise too, over the whole length of that wall.
  for (const [x, z, X, Z] of [[629.1, -937.8, 667.6, -982.8], [640, -962, 664, -985], [634, -958, 660, -975], [638, -985, 668, -1000]]) {
    const at = { x, z, y: s.ground(x, z, 48) }, goal = { x: X, z: Z, y: s.ground(X, Z, 40) }
    assert.ok(at.y > 44 && goal.y < 39, [at.y, goal.y].join())
    Object.assign(p, at, { vehicle: '', roof: '', inside: '', vy: 0 })
    for (let i = 0; i < 60 * 20 && Math.hypot(p.x - X, p.z - Z) > 1; i++) {
      p.hp = 100
      s.step({ p: { yaw: Math.atan2(X - p.x, p.z - Z), forward: 1 } })
    }
    assert.ok(Math.hypot(p.x - X, p.z - Z) <= 1, `on foot from ${x}, ${z}: stopped at ${[p.x, p.z, p.y].map((v) => v.toFixed(1)).join()}`)
    const after = (['shambler', 'runner', 'heavy', 'runner'] as const).map((kind, i) => Object.assign(s.spawn(at, '', kind), { hp: 1e6, x: x + i * 0.4 }))
    // The slowest needs over a minute for it.
    for (let i = 0; i < 60 * 120 && after.some((m) => Math.hypot(m.x - X, m.z - Z) >= 4); i++) {
      Object.assign(p, goal, { hp: 100, vehicle: '', roof: '', inside: '' })
      for (const m of after) Object.assign(m, { alert: 60, tx: X, tz: Z })
      s.step({ p: {} })
    }
    for (const m of after) assert.ok(Math.hypot(m.x - X, m.z - Z) < 4, `${m.kind} from ${x}, ${z}: stopped at ${[m.x, m.z, m.y].map((v) => v.toFixed(1)).join()}`)
    s.state.zombies = []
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

test('the last crowd and the finds stand on floors one can walk to, in new games and in older saves', async () => {
  const { has } = tour()
  for (const [x, z, y] of [...crowd, ...[...finds, ...ammo].map((f) => f.slice(-3) as [number, number, number])]) {
    assert.ok(!sim.blocked(x, z, 0.4) && Math.abs(sim.ground(x, z, y + 0.3) - y) < 0.2, [x, z, y, sim.ground(x, z, y + 0.3)].join())
    assert.ok(has(x, z, y), [x, z, y].join())
  }
  const inside = sim.state.zombies.filter((m) => crowd.some(([x, z]) => m.x === x && m.z === z))
  assert.equal(inside.length, crowd.length)
  const saved = JSON.parse(sim.save())
  saved.bedRevision = saved.roofRevision = 4
  const ours = (a: { id: string }) => a.id.startsWith('dkr:')
  for (const k of ['pickups', 'caches', 'vehicles']) saved.state[k] = saved.state[k].filter((a: { id: string }) => !ours(a))
  const next = await createSim(world, ['p'], 'runner')
  next.load(JSON.stringify(saved))
  for (const s of [sim.state, next.state]) assert.deepEqual([s.pickups, s.caches, s.vehicles].map((l) => l.filter(ours).length), [finds.length, ammo.length, 1])
  // A second load brings nothing twice.
  next.load(next.save())
  assert.equal(next.state.pickups.filter(ours).length, finds.length)
})

test('any car can be driven from the street round the bronze, down the tunnel to the grass and out again', async () => {
  const drive = await createSim(world, ['p'], 'runner'),
    s = drive.state,
    p = s.players.p,
    [v] = s.vehicles
  s.vehicles = [v]
  s.infiltration = false
  drive.plant(groundsPosts())
  const down = [[731.4, -1136], [730.2, -1125], [728, -1105], [727, -1064], [729, -1046], [720, -1020], [714, -950]],
    east = [[748, -1168], [741, -1156], [735.5, -1146], ...down],
    west = [[712, -1168], [719, -1156], [726.3, -1146], ...down]
  for (const name of ['Sedan', 'City bus', 'Fire truck'])
    for (const [y, line] of [[31, east], [field, [...west].reverse()]] as const) {
      const [[x, z], ...path] = line
      Object.assign(v, { name, x, z, y: drive.ground(x, z, y), yaw: Math.atan2(path[0][0] - x, z - path[0][1]), hp: 100, speed: 0 })
      Object.assign(p, { x, z, y: v.y, vehicle: v.id, hp: 100 })
      let k = 0
      for (let t = 0; t < 3300 && k < path.length; t++) {
        const [a, b] = [path[k][0] - v.x, v.z - path[k][1]]
        if (Math.hypot(a, b) < 3.5) k++
        const turn = ((Math.atan2(a, b) - v.yaw + 9 * Math.PI) % (2 * Math.PI)) - Math.PI
        s.zombies = []
        drive.step({ p: { forward: v.speed > 7 ? 0 : 1, right: Math.max(-1, Math.min(1, turn * 3)) } })
      }
      assert.equal(k, path.length, [name, v.x, v.z, v.y].join())
    }
})

test('the decks hide nothing of the stadium from one another, and its towers still hide the street', () => {
  const g = new Batch()
  for (const id of [bowl, southEnd]) congressWalls(sim.world.buildings.find((b) => b.id === id)!, g)
  const walls = new T.Mesh(new T.BufferGeometry())
  walls.geometry.setAttribute('position', new T.Float32BufferAttribute(g.pos, 3))
  const eye = new T.PerspectiveCamera(90, 1.8, 0.1, 2000),
    view = new StreetVisibility()
  const sees = (from: [number, number, number], to: [number, number, number], r: number) => {
    eye.position.set(...from)
    eye.lookAt(...to)
    eye.updateMatrixWorld()
    view.begin(eye, [walls])
    return view.open(new T.Box3().setFromCenterAndSize(new T.Vector3(...to), new T.Vector3(r, 4, r)))
  }
  const seats: [number, number, number][] = [[612, 75.4, -1000], [716, 32, -944], [716, 32, -1040], [800, 60, -960], [725, 70, -1117], [640, 47, -1080], [712, 37, -912]]
  const parts: [number, number, number][] = [[700, 31, -950], [740, 31, -940], [735, 31, -1040], [790, 40, -930], [650, 40, -960], [720, 48, -1090], [815, 72, -1000], [610, 75, -1010], [712, 38, -915]]
  for (const from of seats) for (const to of parts) if (Math.hypot(from[0] - to[0], from[2] - to[2]) > 20) assert.ok(sees(from, to, 8), `${from} to ${to}`)
  // From the street in the north the brick tower stands before a car's length of the seats.
  assert.ok(!sees([706, 33, -1165], [707.5, 40, -1100], 3))
})
