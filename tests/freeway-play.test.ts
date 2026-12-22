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
  Object.assign(me(sim), { x, z, y: sim.ground(x, z, level), vy: 0, roof: '', inside: '', hp: 100 })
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

test('the infected come round by the ramps to a player on the deck', async () => {
  const sim = await visit()
  const near = station(2380, -8)
  put(sim, near.x, near.z, 60)
  const deck = freewayDecks(near.x, near.z)[0].y
  // One in the street below, thirty metres off, that has heard the player.
  const start = station(2368, -34)
  sim.spawn({ x: start.x, z: start.z, y: sim.ground(start.x, start.z) })
  const [hunter] = sim.state.zombies
  Object.assign(hunter, { kind: 'runner', alert: 99, x: start.x, z: start.z })
  let ticks = 0
  for (; ticks < 3600 && Math.hypot(hunter.x - me(sim).x, hunter.z - me(sim).z) > 2; ticks++) {
    me(sim).hp = 100
    hunter.alert = 99
    sim.step()
    const below = freewayDecks(hunter.x, hunter.z)[0]
    if (below && hunter.y < below.y - 1)
      assert.ok(hunter.y < below.y - 3 || !below.deck.freeway, 'halfway through a deck')
  }
  assert.ok(Math.abs(hunter.y - deck) < 0.6, `ended ${deck - hunter.y} below after ${ticks}`)
  // The same two places always give the same way.
  const a = { x: start.x, z: start.z, y: sim.ground(start.x, start.z) }
  assert.deepEqual(freewayRoutes(sim)(a, me(sim)), freewayRoutes(sim)(a, me(sim)))
})

for (const kind of ['gorger', 'howler', 'spire'] as const)
  test(`the ${kind} finds its way up to a player on the deck`, async () => {
    const sim = await visit()
    const near = station(2380, -8)
    put(sim, near.x, near.z, 60)
    const deck = freewayDecks(near.x, near.z)[0].y
    const start = station(2368, -34)
    const hunter = sim.spawn({ x: start.x, z: start.z, y: sim.ground(start.x, start.z) }, '', kind)
    Object.assign(hunter, { alert: 99, x: start.x, z: start.z })
    sim.step()
    // It has seen the player go up there.
    if (kind === 'howler') Object.assign(hunter.beast!.mind, { saw: 20, lx: near.x, ly: deck, lz: near.z })
    let ticks = 0
    // The Howler hunts from a distance: it climbs until it has the player in sight.
    const there = () => Math.abs(hunter.y - deck) <= 0.8 || (kind === 'howler' && !!hunter.beast!.mind.sees)
    for (; ticks < 5400 && !there(); ticks++) {
      me(sim).hp = 100
      Object.assign(me(sim), { x: near.x, z: near.z, y: deck, vy: 0 })
      hunter.alert = 99
      sim.step()
    }
    assert.ok(there(), `ended ${deck - hunter.y} below after ${ticks}`)
    // By the ramp, not by staying where it was.
    assert.ok(hunter.y > sim.ground(start.x, start.z) + 3, `only reached ${hunter.y}`)
  })

test('the stored steps match the walls, barriers and bridges', async () => {
  // Fails when the surfaces changed without pipeline/freeway-routes.mjs.
  const sim = await visit()
  const pursue = freewayRoutes(sim)
  for (const [a, b] of [
    [station(3100, 20), station(3100, -15)],
    [station(1940, 0), station(1900, 40)],
    [station(1540, -10), station(1540, 8)],
  ]) {
    let at: Place = { x: a.x, z: a.z, y: sim.ground(a.x, a.z) }
    const goal = { x: b.x, z: b.z, y: sim.ground(b.x, b.z) }
    let k = 0
    for (; k < 1500 && Math.hypot(at.x - goal.x, at.z - goal.z) > 1.3; k++) {
      const way = pursue(at, goal) ?? [goal.x, goal.z]
      const l = Math.hypot(way[0] - at.x, way[1] - at.z) || 1,
        q = Math.min(l, 0.3)
      const x = at.x + ((way[0] - at.x) / l) * q,
        z = at.z + ((way[1] - at.z) / l) * q
      assert.ok(!freewayStops(at, x, z, 0.32), `stuck at ${at.x.toFixed()}, ${at.z.toFixed()}`)
      at = { x, z, y: sim.ground(x, z, at.y) }
    }
    assert.ok(Math.abs(at.y - goal.y) < 0.6 && k < 1500, `${k} steps, ${goal.y - at.y} off`)
  }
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

test('the lake boardwalk runs on beneath the bridges and round the abutment', async () => {
  const sim = await visit()
  const a = station(4408, -23)
  put(sim, a.x, a.z, 2)
  assert.equal(me(sim).y, 2)
  let high = 0
  for (const [s, d] of [
    [4421, 5],
    [4439, 18],
    [4464, 26],
    [4471, 29],
    [4480, 36],
    [4481, 37.8], // The edge of play lies just beyond.
  ]) {
    const p = station(s, d)
    assert.ok(
      walk(sim, p.x, p.z, (q) => (high = Math.max(high, q.y))),
      `stopped before ${s}/${d}`
    )
  }
  assert.ok(high < 3.6, `climbed to ${high}`)
  assert.ok(me(sim).y < 2.2)
})
