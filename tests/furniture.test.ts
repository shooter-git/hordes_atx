import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { inAvenue } from '../src/avenuePlan'
import { City } from '../src/city'
import { clearRoads, inLane } from '../src/clearance'
import { profileStreets } from '../src/streetProfiles'
import { fixture, placeFurniture, type Fixture } from '../src/furniture'
import { westGreenhouse, centre } from '../src/westYardPlan'
import { Batch } from '../src/mesh'
import { pools } from '../src/pools'
import type { World, Point } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const display = profileStreets(clearRoads(world), world)
const group: { fixtures: Fixture[]; trees: (Point | [number, number, number, number, number])[] } = {
  fixtures: [],
  trees: [],
}
placeFurniture(display, () => group)

test('Mapped street furniture stays on land, clear of decks, traffic and building walls', () => {
  const ids = new Set<string>()
  const solid = new Batch(),
    light = new Batch()
  let lamps = 0
  const map = pools(display)
  const pixels = map.image.data
  assert.ok(pixels)
  for (const item of group.fixtures) {
    const [x, z] = item.row,
      key = x + ',' + z
    assert.ok(!ids.has(key))
    ids.add(key)
    assert.ok(!city.wet(x, z) && !inLane(display, x, z) && !city.blocked(x, z, 0.3), key)
    assert.equal(city.bridge(x, z), undefined)
    const start = solid.pos.length
    fixture(item, solid, light, city.ground)
    let low = Infinity
    for (let j = start + 1; j < solid.pos.length; j += 3) low = Math.min(low, solid.pos[j])
    assert.ok(low <= city.ground(x, z) - 0.4, key)
    if (item.kind === 'lamp') {
      const pixel = Math.round((x + 2100) / 2) + Math.round((z + 1500) / 2) * map.image.width
      assert.ok(pixels[pixel] > 150, key)
      lamps++
    }
  }
  assert.ok(lamps > 50 && group.fixtures.length > 300)
  assert.ok(solid.pos.every(Number.isFinite) && light.pos.every(Number.isFinite))
  console.log(
    'Fixtures, lamps and combined triangles',
    ids.size,
    lamps,
    (solid.idx.length + light.idx.length) / 3
  )
  map.dispose()
})

test('Surveyed garden crowns and mapped trees are clear of traffic and the greenhouse', () => {
  assert.ok(group.trees.length > 800)
  assert.equal(group.trees.filter((t) => t.length === 5).length, 16)
  for (const [x, z] of group.trees)
    assert.ok(!inLane(display, x, z) && !city.blocked(x, z, 0.27) && !city.wet(x, z), [x, z].join())
  assert.ok(city.blocked(...centre(westGreenhouse.p)))
  assert.ok(!world.buildings.some((b) => b.id === westGreenhouse.id))
})

test('the uncovered Eighth Street bus stop faces the road and leaves the walk clear', () => {
  const items = group.fixtures.filter((item) => item.kind === 'stop')
  assert.equal(items.length, 1)
  const [item] = items
  const [x, z] = item.row
  const [u, v] = inAvenue(x, z)
  assert.ok(Math.hypot(u + 3.767, v - 559.054) < 0.01)
  assert.ok(display.sidewalks?.length)
  const route = { ...display, roads: display.sidewalks.map((r) => ({ ...r, foot: false, w: 0.46 })) }
  assert.ok(!inLane(route, x, z))
  const g = new Batch(),
    light = new Batch()
  fixture(item, g, light, city.ground)
  assert.equal(light.idx.length, 0)
  let front = -Infinity
  for (let i = 0; i < g.pos.length; i += 3) {
    const [X, H, Z] = g.pos.slice(i, i + 3)
    assert.ok(!inLane(display, X, Z))
    if (H - city.ground(x, z) > 2.3) front = Math.max(front, inAvenue(X, Z)[1] - v)
  }
  assert.ok(front > 0.1 && front < 0.13)
  assert.ok(g.idx.length / 3 < 125)
})
