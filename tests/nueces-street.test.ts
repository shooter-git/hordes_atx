import assert from 'node:assert/strict'
import { test } from 'node:test'
import { avenue as a, inAvenue } from '../src/avenuePlan'
import { clearRoads, inLane } from '../src/clearance'
import { registerPedestrians } from '../src/junction'
import { Batch } from '../src/mesh'
import { signsFor } from '../src/streetSigns'
import { profileStreets } from '../src/streetProfiles'
import { streetTrees } from '../src/trees'
import { city } from './lavacaChecks'
import { lampSites } from '../src/lampSites'
import { sideRoads } from '../src/sideStreets'
import {
  bankWall,
  gardenWall,
  lotLines,
  nuecesPosts,
  nuecesSigns,
  stoneGarden,
} from '../src/nuecesStreet'
import { steps, profiles } from '../src/nuecesEastPlan'
import { courtBank } from '../src/antonioWestPlan'
import panels from '../src/data/nuecesPaving.json'
import type { Point } from '../src/world'

const world = profileStreets(clearRoads(city.world), city.world)
test('Nueces to San Antonio retains its surveyed climb and split around the Twelfth median', () => {
  for (const [id, start, end] of [
    [49, 31.09, 22.6],
    [55, 31.09, 31.44],
    [56, 31.44, 25.34],
    [67, 31.44, 25.34],
    [1054, 22.6, 25.34],
  ]) {
    const p = world.roads[id].p
    assert.deepEqual(p[0], city.world.roads[id].p[0])
    assert.deepEqual(p.at(-1), city.world.roads[id].p.at(-1))
    assert.ok(Math.abs(city.ground(...p[0]) - start) < 0.035)
    assert.ok(Math.abs(city.ground(...p.at(-1)!) - end) < 0.035)
  }
  assert.equal(world.roads[56].w, 8.28)
  assert.equal(world.roads[67].w, 8.72)
  for (let u = -585; u <= -510; u += 5) {
    assert.ok(inLane(world, ...a(u, 95)) && inLane(world, ...a(u, 107)))
    assert.ok(!inLane(world, ...a(u, 101)))
  }
  const { p, i } = panels['529730'].find((item) => item.kind === 3)!
  let area = 0
  for (let k = 0; k < i.length; k += 3) {
    const [b, c, d] = i.slice(k, k + 3).map((j) => j * 2)
    area +=
      Math.abs((p[c] - p[b]) * (p[d + 1] - p[b + 1]) - (p[d] - p[b]) * (p[c + 1] - p[b + 1])) / 20000
  }
  assert.ok(area > 310 && area < 314, String(area))
})

test('The eight lamp positions avoid driveways, sign poles and mapped trunks', () => {
  const trees = streetTrees(world, city),
    occupied = trees.slice()
  registerPedestrians(world, trees, occupied)
  const signs = signsFor(world, city, occupied)
  const lamps: Point[] = []
  const road = world.roads[1054],
    [[x, z], [X, Z]] = road.p
  const entries = sideRoads.find((r) => r.id === 1054)!.entries
  const len = Math.hypot(X - x, Z - z)
  lampSites(world, road, 1, (s, t, side) => {
    assert.ok(!entries.some(([dir, l, r]) => side === dir && s > l - 0.9 && s < r + 0.9))
    lamps.push([x + ((X - x) * s + (Z - z) * t) / len, z + ((Z - z) * s - (X - x) * t) / len])
  })
  assert.equal(lamps.length, 8)
  assert.equal(nuecesPosts.length, 11)
  const fixtures = [...lamps, ...nuecesPosts]
  for (const q of fixtures) {
    const [x, z] = q
    assert.ok(!city.blocked(x, z, 0.22) && !inLane(world, x, z))
    assert.equal(
      occupied.filter(([a, b]) => Math.hypot(x - a, z - b) < 0.78).length,
      lamps.includes(q) ? 1 : 0
    )
    for (const other of [...signs, ...(world.trees ?? []), ...fixtures])
      if (other !== q) assert.ok(Math.hypot(other[0] - x, other[1] - z) > 0.78, q.join())
  }
})
test('Garden opening, front steps and high west bank have physical support', () => {
  for (const [id, [u, v]] of Object.entries(steps)) {
    assert.ok(Math.abs(city.ground(...a(u + 0.01, v)) - profiles[id].sill) < 0.01, id)
  }
  assert.ok(
    gardenWall.every(([x, z]) => Math.hypot(x - a(-590.81, 216.24)[0], z - a(-590.81, 216.24)[1]) > 1)
  )
  for (const { p } of courtBank) {
    const [u, v] = inAvenue(...p[0])
    assert.ok(city.blocked(...a(u + 0.37, v + 0.6), 0.35))
    assert.ok(!city.blocked(...a(u - 1, v + 0.6), 0.35))
  }
  for (const f of [stoneGarden, nuecesSigns, lotLines]) {
    const g = new Batch()
    f(g, city.ground)
    assert.ok(g.pos.every(Number.isFinite) && g.idx.length > 300)
  }
  for (const near of [true, false]) {
    const g = new Batch()
    bankWall(g, near)
    assert.ok(g.pos.every(Number.isFinite) && g.idx.length >= 360)
  }
})
