import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { Batch } from '../src/mesh'
import { crossed as overStreet, stationFar, stationNear, ties } from '../src/railArt'
import { carFloor, lines, onTrack, ramps, top, train } from '../src/railPlan'
import { createSim } from '../src/sim'
import { shoalBarrier } from '../src/shoalSpans'
import { ammo, beside, cart, crowd, finds } from '../src/siteCrowd'
import { links, nodes, siteWay } from '../src/siteWay'
import { bySite, convention, dug, siteDeck } from '../src/siteYard'
import { footing, reaches } from '../src/stepNet'
import { digFar, digNear } from '../src/worksArt'
import { at, deck, flights, floor, inSite, lane, trusses, way } from '../src/worksPlan'
import type { World } from '../src/world'

const world = JSON.parse(readFileSync(new URL('../public/data/world.json', import.meta.url), 'utf8')) as World,
  sim = await createSim(world, ['p'], 'runner')
type Spot = [u: number, v: number, y?: number]
const place = ([u, v, y]: Spot) => {
  const [x, z] = at(u, v)
  return { x, z, y: sim.ground(x, z, y ?? 60) }
}
const free = ({ x, z, y }: { x: number; z: number; y: number }, r = 0.35) => !sim.blocked(x, z, r) && !shoalBarrier(x, z, y, r)
const stair = (k: number): Spot[] => {
  const { u, landing, foot } = flights[k],
    m = (u[0] + u[1]) / 2
  return [[m, landing[1]], [m, foot, floor], [m, foot + 1.6, floor]]
}
const [southRamp, northRamp] = [(lane.u[0] + lane.u[1]) / 2 + 2, (way.u[0] + way.u[1]) / 2 - 2]

test('the old hall is gone: no wall, no door and no roof stand where it was', () => {
  assert.equal(beside, convention)
  assert.ok(!sim.access.some((a) => a.id === convention))
  for (const [u, v] of [[0, 0], [60, -20], [-50, 20], [20, -100]]) {
    const p = place([u, v])
    assert.ok(free(p) && p.y < floor + 3, `${u}, ${v}: ${p.y}`)
  }
})

test('wherever one gets to in the dig and at the station, one gets away again', () => {
  // Metre by metre and floor by floor, from Red River Street.
  const seen = new Map<string, { x: number; z: number; y: number }>(),
    into = new Map<string, string[]>(),
    key = (u: number, v: number, y: number) => `${u} ${v} ${Math.round(y)}`,
    start = place([112, 0]),
    line: [number, number, typeof start][] = [[112, 0, start]]
  seen.set(key(112, 0, start.y), start)
  for (const [u, v, p] of line)
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const [U, V] = [u + i, v + j]
      if (U < -108 || U > 116 || V < -166 || V > 176) continue
      const [x, z] = at(U, V),
        y = footing(p, x, z, sim)
      if (y === undefined) continue
      const k = key(U, V, y)
      into.set(k, [...(into.get(k) ?? []), key(u, v, p.y)])
      if (seen.has(k)) continue
      seen.set(k, { x, z, y })
      line.push([U, V, seen.get(k)!])
    }
  const back = new Set([key(112, 0, start.y)])
  for (const k of back) for (const from of into.get(k) ?? []) back.add(from)
  const lost = [...seen].filter(([k]) => !back.has(k)).map(([k]) => k),
    floors = [...seen.values()].filter((p) => bySite(p.x, p.z)),
    // Nobody walks into the bank or a ramp from its side: only under the stairs one can stand.
    stairs = (p: { x: number; z: number }) => flights.some(({ u, landing, foot }) => ((a) => a[0] > u[0] - 0.5 && a[0] < u[1] + 0.5 && a[1] > landing[0] - 0.5 && a[1] < foot + 0.5)(inSite(p.x, p.z))),
    under = floors.filter((p) => p.y < floor + 0.3 && !stairs(p) && sim.ground(p.x, p.z, 9) > p.y + 0.6)
  assert.deepEqual(lost, [])
  assert.deepEqual(under.map((p) => inSite(p.x, p.z).map(Math.round).join()), [])
  assert.ok(floors.filter((p) => p.y < floor + 0.3).length > 25000 && floors.filter((p) => Math.abs(p.y - deck) < 0.1).length > 3500, `${floors.length} places`)
})

test('every step of the infected at the dig and the station can be walked both ways', () => {
  const shut: string[] = []
  nodes.forEach((a, i) => {
    for (const j of links[i]) if (i < j && !(reaches(a, nodes[j], sim) && reaches(nodes[j], a, sim))) shut.push(`${a.x},${a.z},${a.y} to ${nodes[j].x},${nodes[j].z},${nodes[j].y}`)
  })
  assert.deepEqual(shut, [])
  assert.ok(nodes.length > 1500)
  // Nor is there a slit anywhere between two floors, that a small step falls through.
  const slits: string[] = []
  nodes.forEach((a, i) => {
    for (const j of links[i].filter((k) => k > i)) {
      const b = nodes[j],
        n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.04)
      for (let k = 1, y = a.y; k <= n; k++) {
        const h = sim.ground(a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n, y)
        if (y - h > 0.9) {
          slits.push(inSite(a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n).map((v) => v.toFixed(2)).join() + ` ${y.toFixed(1)}`)
          break
        }
        y = h
      }
    }
  })
  assert.deepEqual(slits, [])
})

const goals: Record<string, Spot> = {
  'the pit': [0, 0, floor], 'its south-east corner': [84, 46, floor], 'its north-west corner': [-40, -128, floor], 'under the deck': [-50, 100, floor], 'the deck': [-60, 100, deck],
  'the south ramp': [southRamp, 90, 5], 'the north ramp': [northRamp, -60, 7], 'the platform': [24, -149, 13], 'the train': [79, -145.2, 12.4], 'the north walk': [20, -161, 13],
  'the plaza': [-40, -150, 13.5], 'the red path': [60, -141.7, 12], 'Red River Street': [112, 0], 'Trinity Street': [-106, 0],
}
test('one hunted anywhere at the dig is found from the streets on both sides', () => {
  for (const from of [[114, -20], [-107, 60], [46, 176]] as Spot[])
    for (const [name, spot] of Object.entries(goals)) {
      const goal = place(spot),
        by: string[] = []
      assert.ok(free(goal), name)
      let m = place(from) as { x: number; y: number; z: number },
        n = 0
      for (; n < 200; n++) {
        const next = siteWay(m, goal, sim)
        if (!next) break
        by.push(inSite(...next).map((v) => v.toFixed(0)).join())
        const y = footing(m, next[0], next[1], sim)
        if (y === undefined) break
        m = { x: next[0], z: next[1], y }
      }
      assert.ok(Math.hypot(m.x - goal.x, m.z - goal.z) < 13 && reaches(m, goal, sim), `${name} from ${from}: at ${inSite(m.x, m.z)}, ${m.y} after ${n} by ${by.slice(-12).join(' ')}`)
    }
})

test('the last shift and what it left are in place, and a save gives them back', async () => {
  const ours = (a: { id: string }) => a.id.startsWith('site:')
  for (const [x, z, y] of [...crowd, ...finds.map((f) => f.slice(2)), ...ammo.map((f) => f.slice(1))] as [number, number, number][]) {
    const p = { x, z, y: sim.ground(x, z, y) }
    assert.ok(free(p) && Math.abs(p.y - y) < 0.9, `${inSite(x, z)}: ${p.y}, not ${y}`)
    assert.ok(nodes.some((n) => Math.hypot(n.x - x, n.z - z) < 14 && reaches(p, n, sim)), `${inSite(x, z)} is out of reach`)
  }
  assert.equal(sim.state.zombies.filter((m) => crowd.some(([x, z]) => m.x === x && m.z === z)).length, crowd.length)
  const bare = { ...world, buildings: world.buildings.map((b) => (b.id === beside ? { ...b, id: 'elsewhere' } : b)) },
    ids = (s: typeof sim) => s.state.zombies.map((m) => `${m.id} ${m.kind}`)
  assert.deepEqual(ids(sim), ids(await createSim(bare, ['p'], 'runner')))

  const next = await createSim(world, ['p'], 'runner')
  next.load(sim.save())
  assert.deepEqual(JSON.parse(next.save()).state, JSON.parse(sim.save()).state)
  // One from before gains the finds once, and what is taken stays taken.
  const saved = JSON.parse(sim.save())
  delete saved.siteRevision
  for (const k of ['pickups', 'caches', 'vehicles']) saved.state[k] = saved.state[k].filter((a: { id: string }) => !ours(a))
  next.load(JSON.stringify(saved))
  const left = () => [next.state.pickups, next.state.caches, next.state.vehicles].map((l) => l.filter(ours).length)
  assert.deepEqual(left(), [finds.length, ammo.length, cart.length])
  assert.deepEqual(ids(next), ids(sim))
  next.state.pickups = next.state.pickups.filter((a) => a.id !== 'site:deck')
  next.load(next.save())
  assert.deepEqual(left(), [finds.length - 1, ammo.length, cart.length])
})

test('a game saved before the dig puts nobody in a wall, the train or the air', async () => {
  const next = await createSim(world, ['p'], 'runner')
  // Where one could stand then: along the hall's walls, on Fourth Street, in Trinity and Red River Street.
  for (const spot of [[-97, 0], [98, -60], [60, -145.2], [24, -154], [0, -160], [70, -143.5], [46, 164.5], [-60, 166], [98, 40], [112, 0], [88.8, -150.9], [-20, -142]] as Spot[]) {
    const [x, z] = at(spot[0], spot[1]),
      saved = JSON.parse(sim.save()),
      car = saved.state.vehicles.find((v: { name: string }) => v.name === 'Sedan'),
      find = saved.state.pickups[0]
    delete saved.siteRevision
    Object.assign(saved.state.players.p, { x, z, y: 12.4, roof: '', inside: '', vehicle: '' })
    Object.assign(car, { x, z, y: 12.4, driver: '' })
    Object.assign(find, { x, z, y: 12.4, inside: '' })
    next.load(JSON.stringify(saved))
    const p = next.state.players.p,
      v = next.state.vehicles.find((q) => q.id === car.id)!,
      left = next.state.pickups.find((q) => q.id === find.id)!
    for (const q of [v, left]) assert.ok(Math.abs(q.y - next.ground(q.x, q.z, q.y)) < 0.05, [...spot, ...inSite(q.x, q.z), q.y].join())
    assert.ok(free(p, 0.3) && free(left, 0.2), spot.join())
    for (let i = 0; i < 40; i++) next.step({ p: {} })
    assert.ok(Math.abs(p.y - next.ground(p.x, p.z, p.y)) < 0.05, [...spot, p.y].join())
  }
})

/** Walks through places in turn, and tells how far one got. */
function go(s: typeof sim, by: Spot[]) {
  const p = s.state.players.p
  let next = 0
  for (let i = 0; i < by.length * 60 * 25 && next < by.length; i++) {
    const [x, z] = at(by[next][0], by[next][1])
    if (Math.hypot(p.x - x, p.z - z) < 0.6) next++
    s.state.zombies = []
    s.step({ p: { forward: 1, yaw: Math.atan2(x - p.x, p.z - z) } })
  }
  return next === by.length ? '' : `stopped at ${[...inSite(p.x, p.z), p.y].map((v) => v.toFixed(1)).join()} before ${by[next]}`
}
async function walker(from: Spot) {
  const s = await createSim(world, ['p'], 'runner')
  s.state.infiltration = false
  s.state.vehicles = []
  Object.assign(s.state.players.p, place(from), { hp: 100, roof: '', inside: '', vehicle: '' })
  return s
}
test('one goes down the stairs from Red River Street, up to the deck, out to Trinity Street and back by the ramps', async () => {
  const s = await walker([112, -33.9]),
    p = s.state.players.p,
    level = (y: number, what: string) => assert.ok(Math.abs(p.y - y) < 0.2, `${what}: ${p.y}`)
  assert.equal(go(s, [[97, -33.9], ...stair(0).slice(0, 1)]), '')
  assert.equal(go(s, stair(0).slice(1)), '')
  level(floor, 'the pit')
  // Across the floor, under the deck and up its stair.
  const up = flights.length - 1
  assert.equal(go(s, [[64, 0], [28, 60], [0, 60], [-12, 80], [-12, 104], ...stair(up).reverse(), [flights[up].u[0] + 1.4, flights[up].landing[0] + 1], [-28, 66]]), '')
  level(deck, 'the deck')
  assert.equal(go(s, [[-28, 104], [-25.6, 110], [-28, 133.6], [-76, 134], [-104, 134]]), '')
  assert.ok(p.y > 11, `Trinity Street: ${p.y}`)
  assert.equal(p.hp, 100)
  const t = await walker([-75.9, -147])
  assert.equal(go(t, [[-75.9, -132], [northRamp, -100], [northRamp, 0], [-73.5, 58], [-55, 50], [-10, 0], [southRamp, -8], [southRamp, 60], [southRamp, 160], [46, 174]]), '')
  assert.equal(t.state.players.p.hp, 100)
})
test('one walks up to the platform, through the train and out by the other door', async () => {
  const s = await walker([112, -149.5]),
    p = s.state.players.p,
    [a, b] = train.doors.map(([d, e]) => (d + e) / 2)
  assert.equal(go(s, [[100, -149.5], [90, -149], [b, -148.6], [b, -145.2]]), '')
  assert.ok(Math.abs(p.y - carFloor(b)) < 0.1, `the train: ${p.y}`)
  assert.equal(go(s, [[a, -145.2], [a, -148.2], [50, -148.2], [46.8, -149.2], [36, -150.7], [3, -150.7]]), '')
  assert.ok(Math.abs(p.y - top(3)) < 0.1, `the platform: ${p.y}`)
  assert.equal(go(s, [[-9, -150]]), '')
  assert.ok(ramps.length >= 3)
})
test('the infected come at somebody anywhere at the dig', async () => {
  const s = await createSim(world, ['p'], 'runner')
  s.state.infiltration = false
  s.state.vehicles = []
  for (const [from, goal] of [['Red River Street', 'the pit'], ['Trinity Street', 'the pit'], ['the pit', 'the deck'], ['the plaza', 'the pit'], ['the pit', 'the platform'], ['the deck', 'under the deck'], ['the platform', 'the train'], ['Trinity Street', 'the train'], ['the north ramp', 'the south ramp']]) {
    s.state.zombies = []
    const p = s.state.players.p,
      m = s.spawn(place(goals[from]), '', 'runner')
    let hurt = false
    for (let i = 0; i < 60 * 110 && !hurt; i++) {
      Object.assign(p, place(goals[goal]), { hp: 100, vehicle: '', roof: '', inside: '' })
      Object.assign(m, { alert: 60, tx: p.x, tz: p.z })
      s.step({ p: {} })
      hurt = p.hp < 100
    }
    assert.ok(hurt, `${from} to ${goal}: stopped at ${[...inSite(m.x, m.z), m.y].map((v) => v.toFixed(1)).join()}`)
  }
})
test('a car gets into the dig by its ramps and out again, but through no fence and onto no platform', async () => {
  const s = await createSim(world, ['p'], 'runner'),
    p = s.state.players.p,
    sedan = JSON.stringify(s.state.vehicles.find((v) => v.name === 'Sedan')!)
  s.state.infiltration = false
  const drive = (by: Spot[], seconds: number) => {
    const from = place(by[0]),
      start = { ...from, yaw: Math.atan2(at(by[1][0], by[1][1])[0] - from.x, from.z - at(by[1][0], by[1][1])[1]) }
    s.state.vehicles = [Object.assign(JSON.parse(sedan), start, { id: 'car', speed: 0, driver: 'p' })]
    Object.assign(p, start, { vehicle: 'car', hp: 100, vy: 0, roof: '', inside: '' })
    let next = 1
    for (let i = 0; i < seconds * 60 && next < by.length; i++) {
      const c = s.state.vehicles[0],
        [x, z] = at(by[next][0], by[next][1])
      if (Math.hypot(c.x - x, c.z - z) < 4) next++
      s.state.zombies = []
      const turn = Math.atan2(x - c.x, c.z - z) - c.yaw,
        side = Math.atan2(Math.sin(turn), Math.cos(turn))
      s.step({ p: { forward: Math.abs(c.speed) > 9 ? 0 : 1, right: Math.max(-1, Math.min(1, side * 3)), yaw: Math.atan2(x - c.x, c.z - z) } })
    }
    const c = s.state.vehicles[0],
      [u, v] = inSite(c.x, c.z)
    return { u, v, y: c.y, done: next === by.length }
  }
  const down = drive([[46, 176], [44, 150], [44, 90], [43, 20], [42, -10]], 40)
  assert.ok(down.done && down.y < floor + 0.3, `down: ${Object.values(down)}`)
  const up = drive([[-58, 30], [-66, 56], [-75, 40], [-76, 0], [-76, -100], [-75.9, -138], [-75.9, -148]], 60)
  assert.ok(up.done && up.y > 13, `up: ${Object.values(up)}`)
  for (const [from, to] of [[[114, 0], [80, 0]], [[114, -100], [80, -100]], [[-108, 0], [-60, 0]], [[-108, 90], [-60, 90]], [[0, 176], [0, 130]], [[114, -100], [70, -149]]] as [Spot, Spot][]) {
    const c = drive([from, to], 12)
    assert.ok(!dug(...at(c.u, c.v)) && (siteDeck(...at(c.u, c.v), c.y) ?? 99) !== top(c.u), `a car from ${from} at ${Object.values(c)}`)
  }
})

const drawn = (draw: (g: Batch) => Generator<void> | void) => {
  const g = new Batch(),
    steps = draw(g)
  if (steps) while (!steps.next().done);
  return g
}
test('what is drawn lies where one walks', () => {
  const meshes = [digFar, stationFar].map((f) => drawn((g) => f(g, new Batch(), (x, z) => sim.ground(x, z))).mesh()),
    ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, -1, 0)),
    off: string[] = []
  let count = 0
  for (const m of meshes) (m.material as T.Material).side = T.DoubleSide
  for (let u = -78; u < 92; u += 6.1)
    for (let v = -163; v < 160; v += 6.1) {
      const [x, z] = at(u, v),
        y = siteDeck(x, z, 14.4)
      // One can look through the timber that lies ready, but not fall through.
      if (y === undefined || trusses.some((t) => Math.abs(u - t.u) < t.long / 2 && Math.abs(v - t.v) < t.deep / 2)) continue
      // A hand's breadth over the floor, as a foot sees it.
      ray.ray.origin.set(x, y + 0.6, z)
      const hit = ray.intersectObjects(meshes)[0]
      count++
      if (!hit || Math.abs(hit.point.y - y) > 0.3) off.push(`${u.toFixed(1)},${v.toFixed(1)}: ${hit?.point.y.toFixed(2)} for ${y.toFixed(2)}`)
    }
  assert.ok(count > 900, `${count} places`)
  assert.ok(off.length < count * 0.02, `${off.length} of ${count}: ${off.slice(0, 20).join(' | ')}`)
})
test('the tracks run unbroken from the platforms under I-35, with room for a train and clear of every wall', () => {
  for (const { id, p } of lines)
    for (let i = 1; i < p.length; i++) {
      const [a, b] = [p[i - 1], p[i]],
        n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))
      for (let k = 0; k <= n; k++) {
        const [u, v] = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]
        // The game's world ends beyond the freeway.
        if (u < 100 || u > 434) continue
        assert.ok(onTrack(...at(u, v)), `${id} at ${u}, ${v}`)
        assert.ok(!shoalBarrier(...at(u, v), sim.ground(...at(u, v)), 1.4), `${id} runs into a rail at ${u.toFixed(0)}, ${v.toFixed(0)}`)
        assert.ok(!sim.blocked(...at(u, v), 1.4), `${id} runs into something at ${u.toFixed(0)}, ${v.toFixed(0)}`)
      }
    }
  assert.ok(overStreet(110) && !overStreet(160))
})
test('the dig and the station stay within what they may cost', () => {
  const { pack } = Batch.prototype
  let longest = 0
  Batch.prototype.pack = function () {
    longest = Math.max(longest, this.pos.length)
    pack.call(this)
  }
  try {
    const ground = (x: number, z: number) => sim.ground(x, z),
      parts = [digFar, stationFar, digNear, stationNear].map((f) => drawn((g) => f(g, new Batch(), ground))).concat(drawn((g) => ties(g, ground))),
      triangles = parts.map((g) => g.geo().index!.count / 3)
    // Seen from afar, and close by.
    assert.ok(triangles[0] + triangles[1] < 42000, triangles.join())
    assert.ok(triangles[2] + triangles[3] + triangles[4] < 110000, triangles.join())
  } finally {
    Batch.prototype.pack = pack
  }
  assert.ok(longest < 14000, `${longest} numbers in one list`)
})
