import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { avenue, inAvenue } from '../src/avenuePlan'
import { City } from '../src/city'
import { clearRoads, inLane } from '../src/clearance'
import { westSeventhLane } from '../src/sideStreets'
import { profileStreets } from '../src/streetProfiles'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const raw = JSON.stringify(world.roads)
const city = new City(world)
const display = profileStreets(clearRoads(world), world)

test('Seventh selects the eastbound curb midpoints on either side of the bank', () => {
  for (const [query, centre] of [
    [673, 677.516],
    [662, 664.8],
  ]) {
    for (const name of ['', 'w 7th']) {
      const anchor = city.road(...avenue(-478, query), name)
      const [u, v] = inAvenue(anchor.x, anchor.z)
      assert.ok(Math.abs(u + 478) < 0.08 && Math.abs(v - centre) < 0.01)
      const [east] = inAvenue(Math.sin(anchor.yaw), -Math.cos(anchor.yaw))
      assert.ok(east > 0.999)
      assert.equal(anchor.y, city.ground(anchor.x, anchor.z))
    }
  }
})

test('The split leaves space for a pickup even at the upstream turn', () => {
  for (const [start, level] of [
    [-493, 659],
    [-495, 678],
    [-478, 663],
    [-478, 673],
  ]) {
    const { x, z, yaw } = city.road(...avenue(start, level), 'W 7TH ST')
    const [u, v] = inAvenue(x, z)
    if (start === -493) assert.ok(Math.abs(u + 486.75) < 0.01 && Math.abs(v - 663.58) < 0.01)
    for (const s of [-2.7, 2.7])
      for (const d of [-1.1, 1.1]) {
        const a = x + s * Math.sin(yaw) + d * Math.cos(yaw),
          b = z - s * Math.cos(yaw) + d * Math.sin(yaw)
        assert.ok(inLane(display, a, b) && !city.blocked(a, b, 0.2), [start, level, s, d].join())
      }
  }
})

test('No changes to City data or adjoining roads’ projected positions and headings', () => {
  assert.deepEqual(
    world.roads.flatMap((road, id) => (westSeventhLane(road) ? [id] : [])),
    [1213, 1214]
  )
  for (const i of [330, 352, 353, 390, 473, 479, 647]) {
    const r = world.roads[i]
    const [[a, b], [c, d]] = r.p.slice(-2)
    const x = (a + c) / 2,
      z = (b + d) / 2,
      dir = d > b ? -1 : 1
    const anchor = city.road(x, z)
    assert.ok(Math.hypot(anchor.x - x, anchor.z - z) < 1e-6)
    assert.equal(anchor.yaw, Math.atan2((c - a) * dir, (b - d) * dir))
  }
  assert.equal(JSON.stringify(world.roads), raw)
})
