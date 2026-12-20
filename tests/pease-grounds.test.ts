import { test } from 'node:test'
import assert from 'node:assert/strict'
import { avenue as a, inAvenue } from '../src/avenuePlan'
import { clearRoads, inLane } from '../src/clearance'
import { Batch } from '../src/mesh'
import { runs, terraces } from '../src/peaseBarriers'
import { peaseGrounds, yardPosts } from '../src/peaseGrounds'
import { peaseCrown } from '../src/peaseTrees'
import { profileStreets } from '../src/streetProfiles'
import { Planting } from '../src/trees'
import { city } from './lavacaChecks'

test('Perimeter walls and wire runs block movement without sealing the steps or the Eleventh sidewalk', () => {
  for (const [x, z, X, Z] of [...runs, ...terraces])
    for (let j = 0; j <= 10; j++)
      assert.ok(city.blocked(...a(x + ((X - x) * j) / 10, z + ((Z - z) * j) / 10), 0.08))
  for (const [u, v] of [
    [-735.45, 154.61],
    [-789.13, 170.12],
    [-726.27, 169.36],
    [-777.95, 148.05],
    [-773.88, 222.2],
  ])
    assert.equal(city.blocked(...a(u, v), 0.35), false, String([u, v]))
  for (let u = -807; u < -739; u += 0.16)
    assert.equal(city.blocked(...a(u, 223.33), 0.35), false, String(u))
})
test('Swing seats, slide and main entrance fixtures have physical contact at walking height', () => {
  const posts = yardPosts()
  const solid = (u: number, v: number) => {
    const [x, z] = a(u, v)
    return posts.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + 0.34)
  }
  for (const u of [-763.15, -760.05, -756.95]) assert.ok(solid(u, 203.685))
  for (let v = 146; v < 150.17; v += 0.1) assert.ok(solid(-731.7, v))
  for (let u = -723.7; u <= -722.8; u += 0.15) assert.equal(solid(u, 169.36), false)
  assert.ok(solid(-723.4, 171.42))
  const g = new Batch()
  peaseGrounds(g, (x, z) => city.ground(x, z), new Planting())
  assert.ok(g.pos.length && g.pos.every(Number.isFinite))
  console.log('Pease grounds triangles', g.idx.length / 3)
})
test('Pease canopy follows the well positions, avoiding the bank and both Twelfth lanes', () => {
  const w = profileStreets(clearRoads(city.world), city.world)
  let median = 0,
    mature = 0
  for (const p of w.trees ?? []) {
    const [u, v] = inAvenue(...p)
    if (u < -814 || u > -722 || v < 96 || v > 222) continue
    if (v < 100 && u > -780 && u < -750) {
      assert.equal(inLane(w, ...p), false)
      median++
    }
    if (peaseCrown(p)) mature++
    if (u < -809 && v > 120 && v < 220) assert.ok(!city.blocked(...p, 0.18))
  }
  assert.equal(median, 2)
  assert.equal(mature, 11)
})
