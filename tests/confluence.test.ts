import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { City, within } from '../src/city'
import { createSim } from '../src/sim'
import { canopy, confluenceBarrier, confluenceDeck, confluencePosts, onConfluence, replacesTrail, strips } from '../src/confluencePlan'
import { links, nodes, reaches } from '../src/confluenceRoute'
import { freewayRoutes } from '../src/freewayRoute'
import { shoalBarrier } from '../src/shoalSpans'
import { latticeRail } from '../src/lattice'
import { creekStreet } from '../src/creekStreets'
import { bedCut, courses } from '../src/creekBeds'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const strip = (id: string) => strips.find((s) => s.id === id)!
const on = (id: string, s: number, d = 0) => {
  const [x, z] = strip(id).at(s, d)
  return { x, z, y: strip(id).height(s) }
}

test('Every walk is as long as the City says, inside the map and gentle enough for a wheelchair or nearly', () => {
  // The City's boardwalk is 800 feet long.
  assert.ok(Math.abs(strip('boardwalk').length - 244) < 12, String(strip('boardwalk').length))
  for (const s of strips)
    for (let t = 0; t + 1 <= s.length; t++) {
      assert.ok(within(...s.at(t), city.boundary), `${s.id} ${t}`)
      assert.ok(Math.abs(s.height(t + 1) - s.height(t)) < 0.17, `${s.id} ${t} ${s.height(t + 1) - s.height(t)}`)
    }
})

test('The walks can be walked from end to end, on both sides of the middle', async () => {
  const sim = await createSim(world, ['p'], 'runner')
  sim.plant(confluencePosts())
  for (const s of strips)
    for (const d of [0, 0.5 - s.w, s.w - 0.5]) {
      let y = s.height(0.5)
      for (let t = 0.5; t < s.length - 0.5; t += 0.2) {
        const [x, z] = s.at(t, d),
          g = sim.ground(x, z, y)
        assert.ok(Math.abs(g - s.height(t)) < 0.25, `${s.id} ${t.toFixed(1)} ${d} at ${g} not ${s.height(t)}`)
        assert.ok(!shoalBarrier(x, z, g, 0.32) && !latticeRail(x, z, g, 0.32) && !sim.blocked(x, z, 0.32) && sim.snag(x, z, 0.32, g) <= 0, `${s.id} ${t.toFixed(1)} ${d}`)
        y = g
      }
    }
})

test('Nobody walks off the boardwalk through its rails, nor up through its planks', () => {
  const s = strip('boardwalk')
  for (let t = 24; t < 240; t += 3)
    for (const e of [-1, 1]) {
      const [x, z] = s.at(t, e * (s.w - 0.1)),
        y = s.height(t)
      if (!latticeRail(x, z, y, 0.32)) assert.ok(confluenceBarrier(x, z, y, 0.32), `${t} ${e}`)
      const [a, b] = s.at(t, 0),
        low = city.ground(a, b, y - 1.95)
      assert.ok(low < y - 1.9 && !confluenceBarrier(a, b, low, 0.32), `${t} ${low} ${y}`)
      assert.equal(confluenceDeck(a, b, low), undefined)
      assert.ok(Math.abs(confluenceDeck(a, b, y)! - y) < 0.01)
    }
})

test('Red River and Cesar Chavez pass over the boardwalk', () => {
  const s = strip('boardwalk')
  const streets = new Set<string>()
  for (let t = 0; t < s.length; t += 0.5) {
    const [x, z] = s.at(t),
      over = creekStreet(x, z)
    if (over === undefined) continue
    streets.add(x > 100 ? 'red' : 'chavez')
    assert.ok(over - s.height(t) > 2.5, `${t} ${over}`)
    assert.ok(Math.abs(city.ground(x, z, over) - over) < 0.05 && Math.abs(city.ground(x, z, s.height(t)) - s.height(t)) < 0.05, String(t))
  }
  assert.deepEqual([...streets].sort(), ['chavez', 'red'])
})

test('The Corgan crossing passes over the lower path, with room to walk', () => {
  const s = strip('lower')
  let under = 0
  for (let t = 5; t < 95; t += 0.25) {
    const [x, z] = s.at(t),
      top = city.ground(x, z)
    if (top - s.height(t) < 1) continue
    under++
    assert.ok(top - s.height(t) > 2.5, `${t} ${top}`)
    assert.ok(Math.abs(city.ground(x, z, s.height(t)) - s.height(t)) < 0.05, String(t))
  }
  assert.ok(under > 6, String(under))
})

test('The creek keeps its fall where it was moved, and its bed lies below the walks', () => {
  for (const course of courses)
    for (let i = 1; i < course.length; i++) {
      const [a, b] = [course[i - 1], course[i]]
      if (b.x < -100 || b.x > 340 || b.z < 1150 || b.z > 1620) continue
      assert.ok(b.y <= a.y + 0.02, `${b.x}, ${b.z}`)
      assert.ok(Math.hypot(b.x - a.x, b.z - a.z) < 14, `${b.x}, ${b.z}`)
      if (b.x < 327 && b.z > 1190) assert.ok(city.ground(b.x, b.z, 0) < b.y, `dry at ${b.x}, ${b.z}`)
      const deck = confluenceDeck(b.x, b.z)
      if (deck !== undefined) assert.ok(deck - b.y > 1.9, `${b.x}, ${b.z} ${deck} ${b.y}`)
    }
  assert.ok(Math.abs(bedCut(-400, 1500)) < 1e-9)
})

test('The old trail makes way, and nothing grows through the walks', () => {
  const trails = world.roads.filter((r) => replacesTrail(r))
  assert.ok(trails.length > 0 && trails.length < 40, String(trails.length))
  for (const s of strips) assert.ok(onConfluence(...s.at(s.length / 2), 0.6))
  assert.ok(!onConfluence(-400, 1500, 0.6))
  for (const { x, z, r } of confluencePosts()) {
    assert.ok(r > 0 && within(x, z, city.boundary) && !onConfluence(x, z, r + 0.35), `${x}, ${z}`)
    assert.equal(creekStreet(x, z), undefined)
  }
  assert.ok(canopy.every(Number.isFinite))
})

test('A player who walks the boardwalk under two streets comes out at the lake end', async () => {
  const sim = await createSim(world, ['p'], 'runner')
  sim.state.zombies = []
  sim.state.vehicles = []
  sim.state.infiltration = false
  sim.plant(confluencePosts())
  const p = sim.state.players.p,
    way = [strip('boardwalk'), strip('bend')].flatMap((s) => Array.from({ length: Math.floor(s.length / 4) }, (_, i) => s.at(2 + i * 4)))
  Object.assign(p, on('boardwalk', 2), { hp: 100 })
  let next = 1
  for (let i = 0; i < 9000 && next < way.length; i++) {
    const [x, z] = way[next]
    if (Math.hypot(p.x - x, p.z - z) < 1) next++
    sim.step({ p: { forward: 1, yaw: Math.atan2(x - p.x, p.z - z) } })
  }
  assert.equal(next, way.length, `stopped at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}, ${p.y.toFixed(1)}`)
})

test('Every step of the net can be walked, both ways', async () => {
  const sim = await createSim(world, ['p'], 'runner')
  let steps = 0
  const shut: string[] = []
  nodes.forEach((a, i) => {
    for (const j of links[i]) {
      steps++
      if (!reaches(a, nodes[j], sim)) shut.push(`${a.x},${a.z} to ${nodes[j].x},${nodes[j].z}`)
    }
  })
  assert.ok(steps > 6000, String(steps))
  assert.deepEqual(shut.slice(0, 5), [])
})

test('The infected reach somebody on, under and beyond the walks', async () => {
  const sim = await createSim(world, ['p'], 'runner'),
    way = freewayRoutes(sim),
    places = {
      boardwalk: on('boardwalk', 120),
      north: on('boardwalk', 235),
      upper: on('upper', 25),
      trailhead: on('trailhead', 20),
      pond: on('pond', 30),
      lower: on('lower', 50),
      under: { x: 66, z: 1404, y: city.ground(66, 1404, 0) },
      bank: { x: 72, z: 1386, y: city.ground(72, 1386) },
      above: { x: 60, z: 1416, y: city.ground(60, 1416) },
    },
    failed: string[] = []
  for (const [from, a] of Object.entries(places))
    for (const [to, t] of Object.entries(places)) {
      if (from === to) continue
      const m = { ...a }
      let there = false,
        [X, Z] = [t.x, t.z]
      for (let i = 0; i < 7000 && !there; i++) {
        there = Math.hypot(m.x - t.x, m.z - t.z) < 1.3 && Math.abs(m.y - t.y) < 1.5
        // As in the game, the way is asked for now and then.
        if (i % 6 === 0) [X, Z] = way(m, t) ?? [t.x, t.z]
        const l = Math.hypot(X - m.x, Z - m.z) || 1,
          x = m.x + ((X - m.x) / l) * Math.min(l, 0.15),
          z = m.z + ((Z - m.z) / l) * Math.min(l, 0.15),
          shut = (p: number, q: number) => shoalBarrier(p, q, m.y, 0.32) || latticeRail(p, q, m.y, 0.32) || sim.blocked(p, q, 0.32)
        if (!shut(x, z)) Object.assign(m, { x, z })
        else if (!shut(x, m.z)) m.x = x
        else if (!shut(m.x, z)) m.z = z
        m.y = sim.ground(m.x, m.z, m.y)
      }
      if (!there) failed.push(`${from} to ${to}, now ${m.x.toFixed(1)}, ${m.z.toFixed(1)}, ${m.y.toFixed(1)}`)
    }
  assert.deepEqual(failed, [])
})

test('Whoever an older save left in the creek or the ground stands on something', async () => {
  const sim = await createSim(world, ['p'], 'runner'),
    [x, z] = strip('bend').at(40),
    v = sim.state.vehicles.find((a) => !a.wing && !a.air && !a.bag)!
  Object.assign(sim.state.players.p, { x, z, y: 3 })
  Object.assign(v, { x, z, y: 3 })
  const saved = sim.save(),
    later = await createSim(world, ['p'], 'runner')
  later.load(saved)
  for (let i = 0; i < 30; i++) later.step({ p: {} })
  for (const a of [later.state.players.p, later.state.vehicles.find((q) => q.id === v.id)!]) assert.ok(a.y > strip('bend').height(40) - 0.3, String(a.y))
})
