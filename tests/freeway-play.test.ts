import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { freewayDecks, freewayFloor, freewayKind, groundKinds, structures } from '../src/freeway'
import { columns, fences, freewayAt, freewayStation, medianAt } from '../src/freewayPlan'
import { freewayCrosses, freewayFits, freewayStops } from '../src/freewayWalk'
import { freewayRoutes } from '../src/freewayRoute'
import { seatFreeway } from '../src/freewaySeats'
import { createSim, type Simulation } from '../src/sim'
import type { World } from '../src/world'

const world = JSON.parse(readFileSync('public/data/world.json', 'utf8')) as World
type Place = { x: number; y: number; z: number }
async function visit() {
  const sim = await createSim(world, ['visitor'])
  sim.state.zombies = []
  sim.state.vehicles = []
  sim.state.infiltration = false
  return sim
}
const me = (sim: Simulation) => sim.state.players.visitor
function put(sim: Simulation, x: number, z: number, level: number) {
  Object.assign(me(sim), { x, z, y: sim.ground(x, z, level), vy: 0, roof: '', inside: '', health: 100 })
}
/** Walk towards a point; false when it cannot be reached. */
function walk(sim: Simulation, x: number, z: number, look = (_: Place) => {}, sprint = false) {
  const p = me(sim)
  for (let i = 0; i < 6000; i++) {
    const d = Math.hypot(x - p.x, z - p.z)
    if (d < 0.6) return true
    const before = d
    sim.step({ visitor: { forward: 1, yaw: Math.atan2(x - p.x, p.z - z), sprint } })
    look(p)
    if (i > 30 && Math.abs(before - Math.hypot(x - p.x, z - p.z)) < 0.002) return false
  }
  return false
}
const station = (s: number, d: number) => freewayAt(s, d)

test('streets stay streets below the viaduct and lanes stay lanes on it', async () => {
  const sim = await visit()
  const a = station(2500, -8),
    b = station(2500, 26)
  const deck = freewayDecks(a.x, a.z)[0]
  // Across, underneath, along Seventh Street.
  put(sim, a.x, a.z, freewayFloor(a.x, a.z)!)
  let worst = -Infinity
  walk(sim, b.x, b.z, (p) => (worst = Math.max(worst, p.y - (freewayFloor(p.x, p.z) ?? p.y))))
  assert.ok(worst < 0.4, `lifted ${worst} off the street`)
  assert.ok(me(sim).y < deck.y - 4)
  // Along, on the deck above, over the same place, down to the lanes beyond.
  put(sim, a.x, a.z, deck.y)
  assert.ok(Math.abs(me(sim).y - deck.y) < 0.05)
  let last = me(sim).y,
    jump = 0
  for (const s of [2420, 2350, 2300]) {
    const p = station(s, -8)
    assert.ok(
      walk(sim, p.x, p.z, (q) => {
        jump = Math.max(jump, Math.abs(q.y - last))
        last = q.y
      }),
      `stopped before station ${s}`
    )
  }
  assert.ok(jump < 0.3, `a step of ${jump}`)
  assert.equal(freewayDecks(me(sim).x, me(sim).z).length, 0)
})

test('every bridge can be driven on and off without a jolt', () => {
  for (const deck of structures) {
    const c = deck.cols >> 1
    for (const [r, q] of [
      [0, 1],
      [deck.rows - 1, deck.rows - 2],
    ]) {
      const i = r * deck.cols + c,
        j = q * deck.cols + c
      const mid = [0, 1].map((k) => {
        const l = [deck.x, deck.z][k]
        return deck.cols % 2 ? [l[i], l[j]] : [(l[i] + l[i - 1]) / 2, (l[j] + l[j - 1]) / 2]
      })
      const l = Math.hypot(mid[0][0] - mid[0][1], mid[1][0] - mid[1][1])
      const u = (mid[0][0] - mid[0][1]) / l,
        v = (mid[1][0] - mid[1][1]) / l
      let y = deck.top(mid[0][0] - u * 0.5, mid[1][0] - v * 0.5)!
      for (let t = -0.4; t < 3; t += 0.2) {
        const x = mid[0][0] + u * t,
          z = mid[1][0] + v * t
        const next = freewayDecks(x, z).find((d) => d.y < y + 0.6)?.y ?? freewayFloor(x, z)
        if (next === undefined) break
        assert.ok(Math.abs(next - y) < 0.35, `${deck.id}: ${y} to ${next} at ${t}`)
        y = next
      }
    }
  }
})

test('retaining walls, parapets and columns hold on their own level only', async () => {
  const sim = await visit()
  // Every column stops a body beside it, at every height it stands.
  for (const c of columns.filter((_, i) => i % 9 === 0)) {
    const floor = freewayFloor(c.x, c.z)
    if (floor === undefined) continue
    assert.ok(!freewayFits(c.x, c.z, floor, 0.32), `${c.deck}: a column to stand in`)
    const top = freewayDecks(c.x, c.z).find((d) => d.deck.id === c.deck)!
    const { s, d } = freewayStation(c.x, c.z)!
    if (Math.abs(d - (medianAt(s) ?? 99)) < 1) continue // the median stands over it
    assert.ok(
      !freewayStops({ x: c.x - 1.2, z: c.z, y: top.y }, c.x, c.z, 0.32),
      `${c.deck}: its column reaches through the deck`
    )
  }
  // A walk straight at a wall, from below and from above, ends at it.
  let tried = 0
  for (const f of fences.filter((f) => f.kind === 'barrier' && f.line.length > 6)) {
    const [a, b] = [f.line[2], f.line[3]],
      l = Math.hypot(b[0] - a[0], b[2] - a[2]),
      nx = -(b[2] - a[2]) / l,
      nz = (b[0] - a[0]) / l
    for (const k of [-1, 1]) {
      const low = freewayFloor(a[0] + nx * k * 3, a[2] + nz * k * 3)
      if (low === undefined || a[1] - low < 2) continue
      if (freewayDecks(a[0], a[2]).length || sim.blocked(a[0] + nx * k * 3, a[2] + nz * k * 3, 0.4))
        continue
      tried++
      put(sim, a[0] + nx * k * 3, a[2] + nz * k * 3, low)
      for (let i = 0; i < 150; i++)
        sim.step({
          visitor: { forward: 1, yaw: Math.atan2(-nx * k, nz * k), sprint: true, jump: i % 40 === 0 },
        })
      assert.ok(me(sim).y < a[1] - 0.8, `climbed a wall at ${a[0].toFixed()}, ${a[2].toFixed()}`)
    }
    if (tried > 14) break
  }
  assert.ok(tried > 5, `${tried} walls`)
})

test('a jump beneath a deck ends at its underside', async () => {
  const sim = await visit()
  const a = station(2500, 6)
  const floor = freewayFloor(a.x, a.z)!
  put(sim, a.x, a.z, floor)
  for (let i = 0; i < 120; i++) {
    sim.step({ visitor: { jump: true } })
    assert.ok(me(sim).y < floor + 2)
  }
})

test('bullets stop at a deck and pass beneath it', () => {
  const a = station(2470, 5),
    b = station(2478, 5)
  const floor = freewayFloor(a.x, a.z)!,
    deck = freewayDecks(a.x, a.z)[0].y
  const at = (p: { x: number; z: number }, y: number) => ({ x: p.x, z: p.z, y })
  assert.ok(freewayCrosses(at(a, floor + 1.5), at(b, deck + 1)))
  assert.ok(freewayCrosses(at(a, deck + 1.5), at(b, floor + 1)))
  assert.ok(!freewayCrosses(at(a, deck + 1.5), at(b, deck + 1.4)))
  const c = station(2455, 3),
    d = station(2464, 3)
  assert.ok(!freewayCrosses(at(c, floor + 1.5), at(d, floor + 1.4)))
})

test('the infected come up by the ramps to a player on the deck', async () => {
  const sim = await visit()
  const up = station(2500, -8)
  const target = { x: up.x, z: up.z, y: freewayDecks(up.x, up.z)[0].y }
  const low = station(2470, 24)
  let at: Place = { x: low.x, z: low.z, y: freewayFloor(low.x, low.z)! }
  const pursue = freewayRoutes(sim)
  // Nothing under the deck: the way is out from beneath it, not straight at it.
  const first = pursue(at, target)
  const again = freewayRoutes(sim)(at, target)
  assert.deepEqual(first, again, 'the same places give the same way')
  const near = station(2380, -8)
  const top = { x: near.x, z: near.z, y: freewayDecks(near.x, near.z)[0].y }
  const start = station(2340, -30)
  at = { x: start.x, z: start.z, y: sim.ground(start.x, start.z) }
  let steps = 0
  for (; steps < 900 && Math.hypot(at.x - top.x, at.z - top.z) > 2; steps++) {
    const way = pursue(at, top) ?? [top.x, top.z]
    const l = Math.hypot(way[0] - at.x, way[1] - at.z) || 1
    const x = at.x + ((way[0] - at.x) / l) * 0.3,
      z = at.z + ((way[1] - at.z) / l) * 0.3
    if (freewayStops(at, x, z, 0.32)) break
    at = { x, z, y: sim.ground(x, z, at.y) }
  }
  assert.ok(Math.abs(at.y - top.y) < 0.5, `ended ${top.y - at.y} below after ${steps}`)
})

test('an old save finds everyone on the level they were nearest', async () => {
  const sim = await visit()
  const lake = station(4300, 3)
  put(sim, lake.x, lake.z, 20)
  // Before the survey the lake bridge stood ten metres up everywhere.
  me(sim).y = 10
  const saved = JSON.parse(sim.save())
  delete saved.freewayRevision
  sim.load(JSON.stringify(saved))
  const deck = freewayDecks(lake.x, lake.z)[0]
  assert.ok(Math.abs(me(sim).y - deck.y) < 0.3, `${me(sim).y} on a deck at ${deck.y}`)
  const again = sim.save()
  sim.load(again)
  assert.equal(sim.save(), again)
})

test('a new world seats cars in the street and the infected on both levels', () => {
  const clear = () => true
  const a = station(2500, 2),
    floor = freewayFloor(a.x, a.z)!,
    deck = freewayDecks(a.x, a.z)[0].y
  const place = { x: a.x, z: a.z, y: deck }
  const car = seatFreeway(place, 0, 'vehicle', 1.9, true, clear)!
  assert.ok(Math.abs(car.y - floor) < 1.5)
  const bodies = [0, 1, 2, 3].map((i) => seatFreeway(place, i, 'body', 0.3, true, clear)!.y > floor + 3)
  assert.ok(bodies.includes(true) && bodies.includes(false))
  // Never in a wall or a column.
  for (let i = 0; i < freewaySamples.length; i++) {
    const [x, z] = freewaySamples[i]
    const spot = seatFreeway({ x, z, y: 60 }, i, 'body', 0.3, true, clear)
    if (spot) assert.ok(freewayFits(spot.x, spot.z, spot.y, 0.3), `${x}, ${z}`)
  }
})
const freewaySamples = Array.from({ length: 400 }, (_, i) => {
  const p = freewayAt(180 + i * 11, ((i * 37) % 90) - 45)
  return [p.x, p.z] as const
}).filter(([x, z]) => freewayKind(x, z) === groundKinds.wall || freewayDecks(x, z).length > 0)

test('a car crosses the viaduct above and the street below', async () => {
  const sim = await visit()
  const drive = (from: Place, to: { x: number; z: number }) => {
    const yaw = Math.atan2(to.x - from.x, from.z - to.z)
    const v = {
      id: 'car',
      name: 'Sedan',
      ...from,
      yaw,
      speed: 0,
      health: 100,
      fuel: 60,
      driver: 'visitor',
    }
    sim.state.vehicles = [Object.assign(JSON.parse(JSON.stringify(sedan)), v)]
    Object.assign(me(sim), { ...from, vehicle: 'car', vy: 0 })
    for (let i = 0; i < 500; i++) {
      const c = sim.state.vehicles[0]
      if (Math.hypot(c.x - to.x, c.z - to.z) < 6) return c
      sim.step({ visitor: { forward: 1, yaw: Math.atan2(to.x - c.x, c.z - to.z), right: 0 } })
    }
    return sim.state.vehicles[0]
  }
  const sedan = (await createSim(world, ['visitor'])).state.vehicles.find((v) => v.name === 'Sedan')!
  const a = station(2330, 10),
    b = station(2520, 10)
  const top = drive({ x: a.x, z: a.z, y: freewayFloor(a.x, a.z)! }, b)
  assert.ok(Math.hypot(top.x - b.x, top.z - b.z) < 7, 'stopped on the way')
  assert.ok(Math.abs(top.y - freewayDecks(top.x, top.z)[0].y) < 0.3)
})
