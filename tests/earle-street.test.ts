import assert from 'node:assert/strict'
import { test } from 'node:test'
import { avenue, inAvenue } from '../src/avenuePlan'
import { clearRoads, inLane } from '../src/clearance'
import { earlePosts, earlePanels, earleStreet } from '../src/earleStreet'
import { eleventhCafe } from '../src/eleventhCafe'
import { registerPedestrians } from '../src/junction'
import { Batch } from '../src/mesh'
import { signsFor } from '../src/streetSigns'
import { profileStreets } from '../src/streetProfiles'
import { streetTrees } from '../src/trees'
import { city } from './lavacaChecks'

const world = profileStreets(clearRoads(city.world), city.world)
test('Twelfth splits around the median and both lanes clear the church sidewalk', () => {
  for (const [id, mid, half] of [
    [58, 108.65, 4.275],
    [933, 95.84, 4.185],
  ]) {
    const road = world.roads[id]
    assert.equal(road.w / 2, half)
    const start = inAvenue(...road.p[1]),
      end = inAvenue(...road.p[2])
    assert.ok(Math.abs((start[1] + end[1]) / 2 - mid) < 0.01)
    assert.deepEqual(road.p[0], city.world.roads[id].p[0])
    assert.deepEqual(road.p.at(-1), city.world.roads[id].p.at(-1))
  }
  for (const u of [-467, -456, -445, -424, -408]) {
    assert.ok(inLane(world, ...avenue(u, 96)) && inLane(world, ...avenue(u, 109)))
    assert.ok(!inLane(world, ...avenue(u, 102)) && !inLane(world, ...avenue(u, 114.4)))
  }
  for (const [id, start, end] of [
    [55, 31.09, 31.44],
    [57, 35.92, 37.97],
    [58, 37.97, 31.44],
    [933, 37.97, 31.44],
    [946, 35.92, 31.09],
  ]) {
    const path = world.roads[id].p
    assert.ok(Math.abs(city.ground(...path[0]) - start) < 0.035)
    assert.ok(Math.abs(city.ground(...path.at(-1)!) - end) < 0.035)
  }
  // Exclude the historical 22 m pit from the public lobby apron.
  for (let u = -480; u <= -440; u++)
    for (let v = 177; v <= 229; v++) assert.ok(city.ground(...avenue(u, v)) > 31.3)
})

test('Route and payment signs use clear stations or existing Twelfth posts', () => {
  const trees = streetTrees(world, city),
    occupied = trees.slice()
  registerPedestrians(world, trees, occupied)
  const signs = signsFor(world, city, occupied)
  for (const [x, z] of earlePosts) {
    assert.ok(!city.blocked(x, z, 0.4) && !inLane(world, x, z))
    assert.ok(
      [...signs, ...occupied, ...(world.trees ?? [])].every(([a, b]) => Math.hypot(x - a, z - b) > 0.78)
    )
  }
  for (const [x, z] of earlePanels) assert.equal(signs.filter(([a, b]) => a === x && b === z).length, 1)
  const g = new Batch()
  earleStreet(g, city.ground)
  assert.ok(g.pos.every(Number.isFinite) && g.idx.length > 500)
})

test('Diner seating stays between doors and clear of the through walk', () => {
  const g = new Batch()
  eleventhCafe(g, city.ground)
  assert.ok(g.pos.length > 300 && g.pos.every(Number.isFinite))
  for (let i = 0; i < g.pos.length; i += 3) {
    const [x, y, z] = g.pos.slice(i, i + 3),
      [u, v] = inAvenue(x, z)
    assert.ok(u > -431.3 && u < -429.4 && v > 225.4 && v < 226.2)
    assert.ok(y >= city.ground(x, z) + 0.042)
  }
})
