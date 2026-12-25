import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { City, within } from '../src/city'
import { inLane } from '../src/clearance'
import { bedCut, stream } from '../src/creekBeds'
import { byViaduct, creekStreetBarrier, creekStreets, girth, hangs, passesUnder } from '../src/creekStreets'
import { createSim } from '../src/sim'
import { lampStreets } from '../src/streetWidths'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const deck = creekStreets.find((c) => c.row.piers)!
const below = world.roads.filter((r) => !r.foot && passesUnder(r))

test('West Fifteenth runs high over Parkway, the creek, the trail and North Lamar', () => {
  assert.equal(deck.name, 'W 15TH ST')
  assert.deepEqual([...new Set(below.map((r) => r.name))].sort(), ['N LAMAR BLVD', 'PARKWAY'])
  for (let s = deck.start(0) + 14; s < deck.stop(0) - 14; s += 2)
    for (const d of [-7, 0, 7]) {
      const [x, z] = deck.at(s, d),
        gap = city.ground(x, z) - city.ground(x, z, 0)
      assert.ok(gap > 4.8 && gap < 12, `${s}, ${d}: ${gap.toFixed(2)} m`)
    }
})
test('Its banks carry the street up without a step, and are gentle enough to climb', () => {
  for (const d of [-6, 0, 6]) {
    let last = city.ground(...deck.at(-170, d))
    for (let s = -170; s <= 185; s += 0.5) {
      const y = city.ground(...deck.at(s, d))
      assert.ok(Math.abs(y - last) < 0.16, `${s}, ${d}: from ${last.toFixed(2)} to ${y.toFixed(2)}`)
      last = y
    }
  }
  assert.ok(bedCut(...deck.at(95, 0)) > 0.3)
})
test('The street lies on its deck, and what runs below keeps its lanes and kerbs', () => {
  const measured = lampStreets(world),
    street = measured.roads[deck.row.road]
  for (const [x, z] of street.p) if (deck.near(x, z) && deck.over(deck.along(x, z), 0)) assert.ok(Math.abs(deck.across(x, z)) < 0.3)
  assert.ok(street.w / 2 <= deck.right)
  const lamar = below.find((r) => r.name === 'N LAMAR BLVD')!
  const [x, z] = deck.at(0, 0)
  assert.ok(inLane(world, x, z) && !inLane(world, x, z, lamar) && byViaduct(x, z))
  assert.ok(!hangs([deck.at(0, 7), deck.at(0, 10), deck.at(2, 10)]))
})
test('Columns stand clear of lanes and water, and stop whoever is below', () => {
  const lanes = { ...lampStreets(world), roads: lampStreets(world).roads.filter((r) => r.name !== deck.name) }
  assert.equal(deck.columns.length, 28)
  for (const [s, d] of deck.columns) {
    const [x, z] = deck.at(s, d),
      y = city.ground(x, z, 0)
    assert.ok(!inLane(lanes, x, z), `a column in a lane at ${s}, ${d}`)
    assert.equal(stream(x, z, girth), undefined, `a column in the creek at ${s}, ${d}`)
    assert.ok(creekStreetBarrier(...deck.at(s + 0.6, d), y, 0.32))
    assert.ok(!creekStreetBarrier(...deck.at(s + 1, d), y, 0.32))
    assert.ok(!creekStreetBarrier(...deck.at(s, d), deck.height(s, d), 0.32) || Math.abs(d) > 8)
  }
})
test('A car drives up over North Lamar and along it below', async () => {
  const sim = await createSim(world, ['p'], 'runner')
  Object.assign(sim.state, { zombies: [], infiltration: false })
  // The edge of play runs down the creek under the deck: only the east half is walked.
  assert.ok(within(...deck.at(26, 0), city.boundary) && !within(...deck.at(20, 0), city.boundary))
  const v = sim.state.vehicles.find((a) => !a.wing && !a.air && !a.bag)!,
    p = sim.state.players.p
  sim.state.vehicles = [v]
  const drive = (from: number[], to: number[], high: boolean) => {
    const [x, z] = from,
      yaw = Math.atan2(to[0] - x, z - to[1])
    Object.assign(v, { x, z, y: city.ground(x, z, high ? 99 : 0), yaw, speed: 0, hp: 100, driver: 'p' })
    Object.assign(p, { x, z, y: v.y, vehicle: v.id, hp: 100 })
    const ys: number[] = []
    for (let i = 0; i < 900 && Math.hypot(v.x - to[0], v.z - to[1]) > 5; i++) {
      const want = Math.atan2(to[0] - v.x, v.z - to[1]),
        off = Math.atan2(Math.sin(want - v.yaw), Math.cos(want - v.yaw))
      sim.step({ p: { forward: v.speed > 11 ? 0 : 1, right: Math.max(-1, Math.min(1, off * 4)) } })
      if (byViaduct(v.x, v.z)) ys.push(v.y)
    }
    assert.ok(Math.hypot(v.x - to[0], v.z - to[1]) < 6, `stopped at ${v.x.toFixed(1)}, ${v.z.toFixed(1)}`)
    return ys
  }
  const over = drive(deck.at(140, 3), deck.at(30, 3), true)
  assert.ok(Math.min(...over) > 20.5, `down to ${Math.min(...over)}`)
  const under = drive([-1003.5, -600], [-1010, -569], false)
  assert.ok(under.length > 5 && Math.max(...under) < 17, `up to ${Math.max(...under)}`)
})
test('What an earlier save left on North Lamar stays below, and on the hill goes up', async () => {
  const sim = await createSim(world, ['p'], 'runner'),
    [a, b] = sim.state.vehicles.filter((v) => !v.wing && !v.air && !v.bag),
    [x, z] = deck.at(58, 0),
    [X, Z] = deck.at(-73, 3)
  Object.assign(a, { x, z, y: 15.2 })
  Object.assign(b, { x: X, z: Z, y: 20.4 })
  const saved = JSON.parse(sim.save())
  saved.bedRevision = 1
  const later = await createSim(world, ['p'], 'runner')
  later.load(JSON.stringify(saved))
  const y = (id: string) => later.state.vehicles.find((v) => v.id === id)!.y
  assert.ok(Math.abs(y(a.id) - city.ground(x, z, 0)) < 0.05, `${y(a.id)}`)
  assert.ok(Math.abs(y(b.id) - deck.height(-73, 3)) < 0.05, `${y(b.id)}`)
})
