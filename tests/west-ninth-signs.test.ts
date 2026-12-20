import { test } from 'node:test'
import assert from 'node:assert/strict'
import { avenue, inAvenue } from '../src/avenuePlan'
import { clearRoads, inLane } from '../src/clearance'
import { registerPedestrians } from '../src/junction'
import { lampSites } from '../src/lampSites'
import { Batch } from '../src/mesh'
import { westNinthSignPosts, westNinthSigns } from '../src/westNinthSigns'
import { nuecesNinthSignPosts } from '../src/nuecesNinthSigns'
import { nuecesTenthSignPosts } from '../src/nuecesTenthSigns'
import { westTenthSignPosts } from '../src/westTenthSigns'
import { rioSignPosts } from '../src/rioEleventhStreet'
import { profileStreets } from '../src/streetProfiles'
import { signsFor } from '../src/streetSigns'
import { streetTrees } from '../src/trees'
import { city } from './lavacaChecks'

test('West Ninth signs clear fitted lanes, other signs, signal hardware, trees and lamps', () => {
  const world = profileStreets(clearRoads(city.world), city.world)
  const occupied = streetTrees(world, city).slice()
  const trees = occupied.slice()
  registerPedestrians(world, trees.slice(), occupied)
  const signs = signsFor(world, city, occupied)
  const corner = signs.find(([x, z]) => x === -907.4 && z === 179.9)
  assert.deepEqual(
    corner?.filter((_, i) => i >= 2 && i % 2 === 0),
    [110, 118, 0]
  )
  const fixtures = [
    ...nuecesNinthSignPosts().map(({ x, z }) => [x, z]),
    ...nuecesTenthSignPosts().map(({ x, z }) => [x, z]),
    ...occupied,
    ...signs,
    ...rioSignPosts,
    ...westTenthSignPosts().map(({ x, z }) => [x, z]),
    ...(world.trees ?? []),
    avenue(-711.22, 343.33),
  ]
  // registerPedestrians includes the lamps. Check these six separately
  // against vegetation and street blades without counting a pole twice.
  for (const id of [163, 466]) {
    const r = world.roads[id],
      [[x, z], [X, Z]] = r.p
    const len = Math.hypot(X - x, Z - z)
    let lamps = 0
    lampSites(world, r, 1, (s, t) => {
      const a = x + ((X - x) * s + (Z - z) * t) / len,
        b = z + ((Z - z) * s - (X - x) * t) / len
      assert.ok(!inLane(world, a, b) && !city.blocked(a, b, 0.18))
      for (const [u, v] of [...trees, ...signs, ...(world.trees ?? [])])
        assert.ok(Math.hypot(a - u, b - v) > 0.78, String([inAvenue(a, b), inAvenue(u, v)]))
      lamps++
    })
    assert.equal(lamps, 6)
  }
  const posts = westNinthSignPosts().filter((p) => p.r < 0.1)
  assert.equal(posts.length, 12)
  for (const { x, z, r } of posts) {
    assert.ok(!inLane(world, x, z) && !city.blocked(x, z, r), String(inAvenue(x, z)))
    for (const [a, b] of fixtures)
      assert.ok(Math.hypot(x - a, z - b) > 0.78, String([inAvenue(x, z), inAvenue(a, b)]))
    fixtures.push([x, z])
  }
})
test('Each West sign has a supported pole and elevated face at its interaction point', () => {
  const g = new Batch()
  westNinthSigns(g, city.ground)
  assert.ok(g.pos.every(Number.isFinite) && g.idx.every((i) => i >= 0 && 3 * i < g.pos.length))
  for (const { x, z } of westNinthSignPosts().filter((p) => p.r < 0.1)) {
    const h = city.ground(x, z)
    let foot = false,
      face = false
    for (let i = 0; i < g.pos.length; i += 3) {
      const d = Math.hypot(g.pos[i] - x, g.pos[i + 2] - z),
        y = g.pos[i + 1] - h
      if (d < 0.08 && y < 0.25) foot = true
      if (d > 0.16 && d < 0.55 && y > 2) face = true
    }
    assert.ok(foot && face, String(inAvenue(x, z)))
  }
})
test('West bank and rear retaining faces leave the public walk, alley and lower patio accessible', () => {
  const walls = westNinthSignPosts().filter(({ r }) => r > 0.1)
  function gap(u: number, v: number) {
    const [x, z] = avenue(u, v)
    return Math.min(...walls.map((p) => Math.hypot(x - p.x, z - p.z) - p.r))
  }
  for (let v = 354.6; v < 387.1; v += 0.2) {
    assert.ok(gap(-810.62, v) < 0.09)
    assert.ok(gap(-813, v) > 0.75)
  }
  for (let u = -814; u < -807.3; u += 0.22) assert.ok(gap(u, 390.43) > 0.75)
  for (let u = -814; u < -784; u += 0.22) assert.ok(gap(u, 396.4) > 0.75)
})
