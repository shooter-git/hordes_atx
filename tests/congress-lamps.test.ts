import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { inAvenue } from '../src/avenuePlan'
import { City } from '../src/city'
import { clearRoads, inLane } from '../src/clearance'
import { inBay, onBrick } from '../src/avenueBays'
import positions from '../src/data/congressLamps.json'
import { lampSites } from '../src/lampSites'
import { surveyNode } from '../src/northStreets'
import { profileStreets } from '../src/streetProfiles'
import type { World } from '../src/world'

test('Congress from Third to Eleventh uses 54 pavement sites including 35 unique banner records', () => {
  const source: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
  const city = new City(source)
  const w = profileStreets(clearRoads(source), source)
  const inventory: Record<string, number[][]> = positions
  const records = new Set<number>()
  let count = 0
  for (const r of w.roads) {
    if (r.name !== 'CONGRESS AVE' || r.bridge != null) continue
    const sites = inventory[surveyNode(r.p[0])[1]]
    if (!sites) continue
    const [[x, z], [X, Z]] = r.p
    const len = Math.hypot(X - x, Z - z),
      a = (X - x) / len,
      b = (Z - z) / len
    let i = 0
    lampSites(w, r, 1, (s, d, side, reach) => {
      const px = x + a * s + b * d,
        pz = z + b * s - a * d
      const [u, v] = inAvenue(px, pz)
      const [listed, along, id] = sites[i++],
        // From a parking bay to the brick beside it.
        [east, south] = onBrick(listed, along, w)
      assert.ok(Math.hypot(u - east, v - south) < 0.001)
      assert.ok(
        Math.hypot(u - listed, v - along) < 3.6 && !inBay(u, v, 0.3),
        [listed, along, u, v].join()
      )
      assert.ok(!inLane(w, px, pz) && !city.blocked(px, pz, 0.2), [u, v].join())
      assert.ok(Math.abs(d - side * reach) < Math.abs(d))
      if (id) {
        assert.ok(!records.has(id))
        records.add(id)
      }
      count++
    })
    assert.equal(i, sites.length)
  }
  assert.equal(count, 54)
  assert.equal(records.size, 35)
})
