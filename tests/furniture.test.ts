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
import furniture from '../src/data/furniture.json'
import gardens from '../src/data/gardens.json'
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

/** The nearest point of a line of walks, how far off it is and which way it runs there. */
function nearest(lines: { p: number[][] }[], x: number, z: number) {
  let best = { d: Infinity, x: 0, z: 0, u: 0, v: 0 }
  for (const { p } of lines)
    for (let j = 1; j < p.length; j++) {
      const [a, b] = p[j - 1],
        u = p[j][0] - a,
        v = p[j][1] - b,
        l = Math.hypot(u, v)
      if (!l) continue
      const f = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (l * l))),
        X = a + f * u,
        Z = b + f * v,
        d = Math.hypot(X - x, Z - z)
      if (d < best.d) best = { d, x: X, z: Z, u: u / l, v: v / l }
    }
  return best
}

test('Seats beside a walk stand along it and look at it', () => {
  const great = gardens.paths.filter((p) => p.id === 25795452)
  assert.equal(great.length, 1)
  const sides = [0, 0]
  for (const [x, z, a] of furniture.bench) {
    const w = nearest(great, x, z)
    if (w.d > 4 || w.d < 1) continue
    // Whoever sits here looks along [sin a, -cos a]; the back rest is behind them.
    const ahead = Math.sin(a) * (w.x - x) - Math.cos(a) * (w.z - z)
    assert.ok(ahead / w.d > 0.97, 'Great Walk ' + [x, z])
    sides[+(w.u * (z - w.z) > w.v * (x - w.x))]++
  }
  assert.ok(sides[0] >= 6 && sides[1] >= 6, sides.join())
  // The Capitol's, the campus's and the parks' own walks are drawn apart from the streets.
  const walks = [...gardens.paths, ...display.sidewalks!, ...display.roads.filter((r) => r.foot)]
  let seen = 0
  for (const [x, z, a] of furniture.bench) {
    // Those of the Great Walk are judged above: a side path may come closer to one.
    const own = nearest(great, x, z).d
    if (own > 1 && own < 4) continue
    const w = nearest(walks, x, z)
    if (w.d > 3) continue
    seen++
    const across = Math.abs(Math.sin(a) * w.u - Math.cos(a) * w.v),
      ahead = Math.sin(a) * (w.x - x) - Math.cos(a) * (w.z - z)
    assert.ok(across < 0.1 && ahead > 0, [x, z, w.d.toFixed(2)].join())
  }
  assert.ok(seen > 33, String(seen))
})
