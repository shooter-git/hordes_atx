import {civicCanopy,civicFixtures,hall} from '../src/guadalupeEastPlan'
import {lavacaFixtures,lavacaCanopy} from '../src/lavacaEastPlan'
import {sideCanopy} from '../src/sideWalk'
import { gatewayCanopy } from '../src/gatewayWalk'
import { secondCanopy } from '../src/secondWalk'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { inAvenue } from '../src/avenuePlan'
import { firstRampObstacles } from '../src/firstRampPlan'
import { City, within } from '../src/city'
import { clearRoads, inLane } from '../src/clearance'
import { profileStreets } from '../src/streetProfiles'
import bikeRacks from '../src/data/bikeRacks.json'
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
// tests/bike-racks.test.ts sees to the City's racks, which follow the measured kerbs.
const cityRacks = new Set(bikeRacks.map(([x, z]) => x + ',' + z))
group.fixtures = group.fixtures.filter(({ kind, row }) => kind !== 'rack' || !cityRacks.has(row[0] + ',' + row[1]))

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
  assert.equal(
    group.trees.filter((t) => t.length === 5).length,
    17 + civicCanopy.length + sideCanopy.length + lavacaCanopy.length + secondCanopy.length + gatewayCanopy.length
  )
  assert.equal(secondCanopy.length, 29)
  const beds = firstRampObstacles('622486').filter((b) => b.id.startsWith('first-ramp-planter-'))
  for (const tree of group.trees) {
    const [x, z] = tree
    const planted = gatewayCanopy.some((t) => t === tree) || lavacaCanopy.some(t=>t===tree) || civicCanopy.some(t=>t===tree)
    if (planted)
      assert.ok(
        [...beds,...civicFixtures(hall),...lavacaFixtures('624210')].some((b) => within(x, z, b.p)),
        [x, z].join()
      )
    assert.ok(!inLane(display, x, z) && !city.wet(x, z), [x, z].join())
    assert.equal(city.blocked(x, z, 0.27), planted, [x, z].join())
  }
  assert.ok(city.blocked(...centre(westGreenhouse.p)))
  assert.ok(!world.buildings.some((b) => b.id === westGreenhouse.id))
})

test('Capital Metro inventory fits the mapped curb and keeps both sidewalk routes open', () => {
  const sites = group.fixtures.filter((item) => item.kind === 'stop' || item.kind === 'shelter')
  assert.equal(sites.length, 50)
  assert.ok(display.sidewalks?.length)
  // The lane check includes 0.24 m on either side, giving a full 1.8 m path.
  const route = { ...display, roads: display.sidewalks.map((r) => ({ ...r, foot: false, w: 1.32 })) }
  for (const [u, v, sign, count] of [
    [-11.44, 560.6, 1, 1],
    [-482.94, 768.18, 1, 0], // West Sixth stop 1967
    [-142.46, 682.09, -1, 2],
    [82.55, 1339.06, -1, 0],
  ]) {
    const close = sites.filter(({ row: [x, z] }) => {
      const [a, b] = inAvenue(x, z)
      return Math.hypot(a - u, b - v) < 6
    })
    const shelters = close.filter(({ kind }) => kind === 'shelter')
    assert.equal(shelters.length, count)
    assert.equal(shelters.filter(({ row }) => row[4] === 1).length, Math.min(count, 1))
    assert.equal(close.length, count + 1)
    for (const item of close) {
      const [x, z] = item.row
      const [a, b] = inAvenue(x, z)
      const g = new Batch(),
        light = new Batch()
      fixture(item, g, light, city.ground)
      let front = -Infinity
      const pole = item.kind === 'stop'
      if (pole) assert.ok(Math.abs(a - u) < 0.01 && Math.abs(b - v) < 1.2)
      for (let i = 0; i < g.pos.length; i += 3) {
        const [X, H, Z] = g.pos.slice(i, i + 3)
        const [, V] = inAvenue(X, Z)
        assert.ok(!inLane(display, X, Z) && !city.blocked(X, Z, 0.16), [a, b, V].join())
        const h = H - city.ground(X, Z)
        if ((h > 0.18 && h < 2.1) || h < -0.4) assert.ok(!inLane(route, X, Z), [a, b, V].join())
        if (H - city.ground(x, z) > 2.3) front = Math.max(front, (V - b) * sign)
      }
      assert.ok(pole ? front > 0.1 && front < 0.13 : front > 0.69 && front < 0.95)
      assert.ok(g.idx.length / 3 < (pole ? 125 : 600))
      assert.equal(light.idx.length, 0)
    }
  }
})
