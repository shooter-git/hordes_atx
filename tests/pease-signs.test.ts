import { test } from 'node:test'
import assert from 'node:assert/strict'
import { avenue, inAvenue } from '../src/avenuePlan'
import { clearRoads, inLane } from '../src/clearance'
import { registerPedestrians } from '../src/junction'
import { lampSites } from '../src/lampSites'
import { Batch } from '../src/mesh'
import { peaseSignPosts, peaseSigns } from '../src/peaseSigns'
import { rioSignPosts } from '../src/rioEleventhStreet'
import { profileStreets } from '../src/streetProfiles'
import { signsFor } from '../src/streetSigns'
import { streetTrees } from '../src/trees'
import { city } from './lavacaChecks'

test('Pease poles clear fitted lanes, other signs, signal hardware, trees and lamps', () => {
  const world = profileStreets(clearRoads(city.world), city.world)
  const occupied = streetTrees(world, city).slice()
  registerPedestrians(world, occupied.slice(), occupied)
  const signs = signsFor(world, city, occupied)
  const fixtures = [
    ...occupied,
    ...signs,
    ...rioSignPosts,
    ...(world.trees ?? []),
    avenue(-776.75, 98.1),
    avenue(-754.35, 97.67),
  ]
  for (const id of [1278, 1313, 1053]) {
    const r = world.roads[id],
      [[x, z], [X, Z]] = r.p
    const len = Math.hypot(X - x, Z - z)
    lampSites(world, r, 1, (s, t) =>
      fixtures.push([x + ((X - x) * s + (Z - z) * t) / len, z + ((Z - z) * s - (X - x) * t) / len])
    )
  }
  const posts = peaseSignPosts()
  assert.equal(posts.length, 21)
  for (const { x, z, r } of posts) {
    assert.ok(!inLane(world, x, z) && !city.blocked(x, z, r), String(inAvenue(x, z)))
    for (const [a, b] of fixtures)
      assert.ok(Math.hypot(x - a, z - b) > 0.78, String([inAvenue(x, z), inAvenue(a, b)]))
    fixtures.push([x, z])
  }
})
test('Each sign has a supported pole and elevated face at its interaction point', () => {
  const g = new Batch()
  peaseSigns(g, city.ground)
  assert.ok(g.pos.every(Number.isFinite) && g.idx.every((i) => i >= 0 && 3 * i < g.pos.length))
  for (const { x, z } of peaseSignPosts()) {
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
