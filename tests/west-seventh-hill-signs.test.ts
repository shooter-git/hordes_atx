import { test } from 'node:test'
import assert from 'node:assert/strict'
import { avenue, inAvenue } from '../src/avenuePlan'
import { clearRoads, inLane } from '../src/clearance'
import { registerPedestrians } from '../src/junction'
import { lampSites } from '../src/lampSites'
import { Batch } from '../src/mesh'
import { westSeventhHillSignPosts, westSeventhHillSigns } from '../src/westSeventhHillSigns'
import { westEighthSignPosts } from '../src/westEighthSigns'
import { westNinthSignPosts } from '../src/westNinthSigns'
import { nuecesNinthSignPosts } from '../src/nuecesNinthSigns'
import { nuecesTenthSignPosts } from '../src/nuecesTenthSigns'
import { westTenthSignPosts } from '../src/westTenthSigns'
import { rioSignPosts } from '../src/rioEleventhStreet'
import { profileStreets } from '../src/streetProfiles'
import { signsFor } from '../src/streetSigns'
import { streetTrees } from '../src/trees'
import { city } from './lavacaChecks'

test('West Seventh signs clear fitted lanes, other signs, signal hardware, trees and lamps', () => {
  const world = profileStreets(clearRoads(city.world), city.world)
  const occupied = streetTrees(world, city).slice()
  const trees = occupied.slice()
  registerPedestrians(world, trees.slice(), occupied)
  const signs = signsFor(world, city, occupied)
  const [a0, b0] = avenue(-808.69, 661.36)
  const corner = signs.find(([x, z]) => x === a0 && z === b0)
  assert.deepEqual(
    corner?.filter((_, i) => i >= 2 && i % 2 === 0),
    [108, 118, 0]
  )
  const fixtures = [
    ...westEighthSignPosts().map(({ x, z }) => [x, z]),
    ...westNinthSignPosts().map(({ x, z }) => [x, z]),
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
  for (const id of [699, 974]) {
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
  const posts = westSeventhHillSignPosts().filter((p) => p.r < 0.1)
  assert.equal(posts.length, 14)
  const [x8, z8] = avenue(-738.04, 567.77)
  assert.ok(posts.some(({ x, z }) => x === x8 && z === z8))
  for (const { x, z, r } of posts) {
    assert.ok(!inLane(world, x, z) && !city.blocked(x, z, r), String(inAvenue(x, z)))
    for (const [a, b] of fixtures)
      assert.ok(Math.hypot(x - a, z - b) > 0.78, String([inAvenue(x, z), inAvenue(a, b)]))
    fixtures.push([x, z])
  }
})
test('Each West sign has a supported pole and elevated face at its interaction point', () => {
  const g = new Batch()
  westSeventhHillSigns(g, city.ground)
  assert.ok(g.pos.every(Number.isFinite) && g.idx.every((i) => i >= 0 && 3 * i < g.pos.length))
  for (const { x, z } of westSeventhHillSignPosts().filter((p) => p.r < 0.1)) {
    const h = city.ground(x, z)
    let foot = false,
      face = false
    for (let i = 0; i < g.pos.length; i += 3) {
      const d = Math.hypot(g.pos[i] - x, g.pos[i + 2] - z),
        y = g.pos[i + 1] - h
      if (d < 0.08 && y < -0.27) foot = true
      if (d > 0.16 && d < 0.55 && y > 1.48) face = true
    }
    assert.ok(foot && face, String(inAvenue(x, z)))
  }
})
