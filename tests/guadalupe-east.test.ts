import assert from 'node:assert/strict'
import { test } from 'node:test'
import { avenue } from '../src/avenuePlan'
import {
  block21,
  hall,
  civicWalk,
  civicFixtures,
  civicCanopy,
  guadalupeEastPlates,
  isGuadalupeEast,
} from '../src/guadalupeEastPlan'
import { guadalupeEastExterior, guadalupeEastDisplays } from '../src/guadalupeEast'
import { checkBlocks } from './lavacaChecks'

checkBlocks(
  {
    [hall]: [
      [-352, 1246, 32.412],
      [-323, 1311, 11.315],
      [-334, 1275, 16.83],
      [-357, 1284, 17.72],
    ],
    [block21]: [
      [-342, 1141, 152.24],
      [-327, 1130, 157.28],
      [-360, 1134, 154.53],
      [-305, 1145, 31.64],
      [-351, 1175, 37.91],
      [-332, 1196, 39.08],
      [-310, 1194, 19.55],
    ],
  },
  {
    [hall]: [2380, 5190, 6, 455.06],
    [block21]: [4390, 9650, 62, 375.278],
  },
  isGuadalupeEast,
  guadalupeEastPlates,
  guadalupeEastExterior,
  guadalupeEastDisplays,
  (id, hit) => {
    const city = id === hall
    const start = city ? 1274 : -323.64,
      end = city ? 1295.76 : -308.01
    for (let t = start; t <= end; t += 0.113) {
      const u = city ? -324 : t,
        v = city ? t : 1200.39
      const h = hit(u, v, city ? (t > 1278.16 ? 19.73 - (t - 1278.16) * 0.29 : 18.04) : 21)
      const y = civicWalk(...avenue(u, v), 0)
      assert.ok(Math.abs(h - y) < 0.125, [u, v, h, y].join())
    }
    for (let u = -372; u <= -291; u += 1.52) assert.equal(hit(u, 1213, 19.12), undefined)
  }
)
test('City Hall canopy and retaining edges are independent of the stair run', () => {
  assert.equal(civicFixtures(hall).length, 19)
  assert.equal(civicCanopy.length, 15)
  assert.equal(civicFixtures(block21).length, 3)
  assert.equal(civicWalk(...avenue(-308, 1212), 12.11), 12.11)
})
