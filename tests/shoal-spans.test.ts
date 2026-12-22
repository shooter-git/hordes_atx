import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { City } from '../src/city'
import { createSim } from '../src/sim'
import { decks, mendGround, shoalBarrier, shoalDeck } from '../src/shoalSpans'
import { shoalCrossings } from '../src/shoalBridges'
import { avenue } from '../src/avenuePlan'
import type { Mesh } from 'three'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)

test('Every street crosses level, without a step where the deck meets the bank', () => {
  assert.equal(decks.length, 5)
  for (const deck of decks)
    for (const lane of [-3, 0, 3]) {
      let last: number | undefined
      for (let s = -12; s <= deck.length + 12; s += 0.5) {
        const y = city.ground(...deck.at(s, lane))
        if (last !== undefined)
          assert.ok(Math.abs(y - last) < 0.32, [deck.span.id, s, lane, y, last].join())
        last = y
      }
    }
})
test('The creek trail keeps its own level and headroom under each deck', () => {
  for (const deck of decks) {
    const [a, b] = deck.span.open
    const s = (a + b) / 2,
      [x, z] = deck.at(s, 0),
      y = deck.height(s)
    assert.ok(Math.abs(city.ground(x, z) - y) < 1e-9)
    const bed = city.ground(x, z, y - 3)
    assert.ok(y - bed > 2.9, [deck.span.id, y, bed].join())
    assert.equal(shoalDeck(x, z, y), y)
    assert.equal(shoalDeck(x, z, bed), undefined)
  }
})
test('Rails hold the open edges and abutments stop anyone below', () => {
  for (const deck of decks) {
    const [a, b] = deck.span.open
    const s = (a + b) / 2,
      y = deck.height(s),
      edge = deck.walkway(s)[1] - 0.1
    for (const side of [-1, 1]) {
      assert.ok(shoalBarrier(...deck.at(s, side * edge), y, 0.32), deck.span.id)
      assert.ok(!shoalBarrier(...deck.at(s, side * (deck.span.road - 1.6)), y, 0.32))
      assert.ok(!shoalBarrier(...deck.at(s, side * edge), y - 5, 0.32))
    }
    assert.ok(shoalBarrier(...deck.at(a, 0), y - 3, 0.32))
    assert.ok(shoalBarrier(...deck.at(b, 0), y - 3, 0.32))
    assert.ok(!shoalBarrier(...deck.at(a, 0), y, 0.32))
  }
})
test('The hotel excavation is filled to street level without touching the source map', () => {
  const [x, z] = avenue(-640, 1170)
  assert.ok(city.ground(x, z) > 11 && city.ground(x, z) < 12.2)
  const raw = world.terrain.heights
  const row = (930 - world.terrain.z) / 10,
    col = (-970 - world.terrain.x) / 10
  assert.ok(raw[row * world.terrain.cols + col] < 1)
  assert.equal(mendGround(city.world), city.world)
  assert.equal(mendGround(world), mendGround(world))
})
test('Bridge meshes are closed, bounded and light enough for a phone', () => {
  let triangles = 0
  for (const [k, group] of shoalCrossings().entries()) {
    for (const child of group.children) {
      const g = (child as Mesh).geometry
      triangles += g.index!.count / 3
      g.computeBoundingBox()
      const box = g.boundingBox!
      const [left, top, right, bottom] = decks[k].bounds
      assert.ok(box.min.x > left - 4 && box.max.x < right + 4)
      assert.ok(box.min.z > top - 4 && box.max.z < bottom + 4)
      assert.ok(box.max.y < 22 && box.min.y > -6)
    }
  }
  assert.ok(triangles < 42000, String(triangles))
})

test('A save from the old excavation comes up to the street, and the creek trail stays below', async () => {
  const sim = await createSim(world, ['p'], 'runner')
  sim.state.zombies = []
  const pit = avenue(-606, 1199),
    [car] = sim.state.vehicles
  Object.assign(car, { x: pit[0], y: 0.3, z: pit[1] })
  const creek = decks[0].at((decks[0].span.open[0] + decks[0].span.open[1]) / 2, 0)
  const item = sim.state.pickups.find((a) => !a.inside)!
  Object.assign(item, { x: creek[0], y: city.ground(...creek, 2), z: creek[1] })
  const later = await createSim(world, ['p'], 'runner')
  later.load(sim.save())
  const moved = later.state.vehicles.find((v) => v.id === car.id)!
  assert.ok(Math.abs(moved.y - later.ground(moved.x, moved.z)) < 0.05 && moved.y > 10, String(moved.y))
  assert.ok(later.state.pickups.find((a) => a.id === item.id)!.y < 4)
})
test('A walker crosses each bridge along its footway and cannot step off', async () => {
  const sim = await createSim(world, ['p'], 'runner')
  sim.state.zombies = []
  sim.state.infiltration = false
  const p = sim.state.players.p
  for (const deck of decks) {
    sim.state.vehicles = sim.state.vehicles.filter((v) => !deck.near(v.x, v.z))
    const [a, b] = deck.span.open
    const [x, z] = deck.at(a - 4, 0)
    Object.assign(p, { x, z, y: sim.ground(x, z) })
    const along = Math.atan2(deck.dx, -deck.dz)
    for (let i = 0; i < 1500 && deck.local(p.x, p.z)[0] < b + 3; i++)
      sim.step({ p: { forward: 1, yaw: along } })
    assert.ok(deck.local(p.x, p.z)[0] >= b + 3, deck.span.id + ' ' + deck.local(p.x, p.z))
    const [X, Z] = deck.at((a + b) / 2, 0)
    for (const turn of [-1, 1]) {
      Object.assign(p, { x: X, z: Z, y: deck.height((a + b) / 2) })
      for (let i = 0; i < 400; i++) sim.step({ p: { forward: 1, yaw: along + (turn * Math.PI) / 2 } })
      assert.ok(p.y > deck.height((a + b) / 2) - 0.3, [deck.span.id, turn, p.y].join())
    }
  }
})
