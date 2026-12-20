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
  rioSignPosts,
  rioStreet,
  rioStreetPosts,
  rackCenters,
  rioStripes,
} from '../src/rioEleventhStreet'
import { nuecesPosts } from '../src/nuecesStreet'
import panels from '../src/data/rioEleventhPaving.json'
import type { Point } from '../src/world'

const world = profileStreets(clearRoads(city.world), city.world)
test('Rio Grande to Nueces retains its surveyed climb and split around the Twelfth median', () => {
  for (const [id, start, end] of [
    [992, 22.595, 26.738],
    [1053, 26.738, 27.628],
    [931, 25.344, 27.628],
    [213, 25.344, 27.628],
    [1054, 22.6, 25.34],
  ]) {
    const p = world.roads[id].p
    assert.deepEqual(p[0], city.world.roads[id].p[0])
    assert.deepEqual(p.at(-1), city.world.roads[id].p.at(-1))
    assert.ok(Math.abs(city.ground(...p[0]) - start) < 0.035)
    assert.ok(Math.abs(city.ground(...p.at(-1)!) - end) < 0.035)
  }
  assert.equal(world.roads[931].w, 8.04)
  assert.equal(world.roads[213].w, 8.28)
  for (let u = -695; u <= -615; u += 5) {
    assert.ok(inLane(world, ...a(u, 95)) && inLane(world, ...a(u, 107)))
    assert.ok(!inLane(world, ...a(u, 100)))
  }
  const { p, i } = panels['552344'].find((item) => item.kind === 3)!
  let area = 0
  for (let k = 0; k < i.length; k += 3) {
    const [b, c, d] = i.slice(k, k + 3).map((j) => j * 2)
    area +=
      Math.abs((p[c] - p[b]) * (p[d + 1] - p[b + 1]) - (p[d] - p[b]) * (p[c + 1] - p[b + 1])) / 20000
  }
  assert.ok(area > 315 && area < 318, String(area))
})

test('Rio Grande and Eleventh lights, curb hardware and stands clear both paths and driveways', () => {
  const trees = streetTrees(world, city),
    occupied = trees.slice()
  registerPedestrians(world, trees, occupied)
  const signs = signsFor(world, city, occupied)
  const lamps: Point[] = []
  for (const id of [992, 1053, 1054]) {
    const road = world.roads[id],
      [[x, z], [X, Z]] = road.p
    const entries = sideRoads.find((r) => r.id === id)!.entries
    const len = Math.hypot(X - x, Z - z)
    lampSites(world, road, 1, (s, t, side) => {
      assert.ok(!entries.some(([dir, l, r]) => side === dir && s > l - 0.9 && s < r + 0.9))
      lamps.push([x + ((X - x) * s + (Z - z) * t) / len, z + ((Z - z) * s - (X - x) * t) / len])
    })
  }
  assert.equal(lamps.length, 22)
  assert.equal(rioSignPosts.length, 11)
  const racks = rackCenters.map(([u, v]) => a(u, v))
  const fixtures = [...lamps, ...rioSignPosts, ...racks, ...nuecesPosts]
  for (const q of fixtures) {
    const [x, z] = q
    assert.ok(!city.blocked(x, z, 0.22) && !inLane(world, x, z), String(inAvenue(x, z)))
    for (const other of [...signs, ...(world.trees ?? []), ...fixtures])
      if (other !== q)
        assert.ok(
          Math.hypot(other[0] - x, other[1] - z) > 0.78,
          String([inAvenue(x, z), inAvenue(other[0], other[1])])
        )
  }
  assert.equal(rioStreetPosts().length, 35)
  for (const [x, z] of racks) assert.ok(rioStreetPosts().some((p) => p.x === x && p.z === z))
  assert.ok(
    signs.some(
      ([x, z, i, , , , stop]) =>
        Math.hypot(x - a(-697.96, 227.5)[0], z - a(-697.96, 227.5)[1]) < 0.01 && i === 73 && stop === 0
    )
  )
})
test('Street paint and all panels have finite vertices, no duplicate trunks remain', () => {
  const g = new Batch()
  rioStreet(g, city.ground)
  rioStripes(g, city.ground)
  assert.ok(g.idx.length > 2000 && g.pos.every(Number.isFinite))
  for (const [x, z] of [
    [-710, -84.7],
    [-714.2, -69.3],
  ])
    assert.equal(world.trees?.filter(([X, Z]) => Math.hypot(X - x, Z - z) < 0.35).length, 1)
})
