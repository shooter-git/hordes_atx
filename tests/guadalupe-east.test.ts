import assert from 'node:assert/strict'
import { test } from 'node:test'
import { avenue } from '../src/avenuePlan'
import {
  block21,
  hall,
  stairRails,
  civicWalk,
  civicFixtures,
  civicCanopy,
  guadalupeEastPlates,
  isGuadalupeEast,
} from '../src/guadalupeEastPlan'
import { guadalupeEastExterior, guadalupeEastDisplays } from '../src/guadalupeEast'
import { checkBlocks, city as site } from './lavacaChecks'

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
      [-307.95, 1198.703, 19.55],
      [-312.4, 1200.73, 16.3],
      [-305.9, 1200.73, 13.97],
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
    if (city) {
      for (const u of [-328.2, -325.9, -323, -320.46])
        for (const v of [1308.19, 1309.56, 1311, 1313.15]) {
          const top = hit(u, v)
          assert.ok(Math.abs(top - civicWalk(...avenue(u, v), 0)) < 0.002, [u, v, top].join())
        }
      // No apron peaks beside the stair or either end of the stage.
      for (const [u, v] of [
        [-329.8, 1280.44],
        [-318.6, 1283.1],
        [-324, 1307.63],
        [-324, 1313.62],
      ]) {
        const top = hit(u, v, 15)
        assert.ok(Math.abs(top - (site.ground(...avenue(u, v)) + 0.079)) < 0.065, [u, v, top].join())
      }
    }
    const start = city ? 1274 : -323.64,
      end = city ? 1295.76 : -303.21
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
  assert.equal(civicFixtures(block21).length, 5)
  assert.equal(civicWalk(...avenue(-308, 1212), 12.11), 12.11)
})

test('Block 21 raised apron and three stair runs meet the surveyed heights and leave a clear path', () => {
  for (const [u, v, y] of [
    [-307.95, 1198.703, 19.47],
    [-321.8, 1199.05, 19.55],
    [-321.8, 1200.6, 19.55],
    [-316.8, 1200.6, 17.925],
    [-312.5, 1200.6, 16.3],
    [-309.25, 1200.6, 15.135],
    [-305.9, 1200.6, 13.97],
    [-304.15, 1200.6, 13.46],
    [-303.21, 1200.6, 12.95],
    [-302.95, 1200.6, 12.84],
    [-305.95, 1198.24, 12.84],
  ]) {
    assert.ok(Math.abs(civicWalk(...avenue(u, v), 12.84) - y) < 0.09, [u, v, y].join())
  }
  function clear(u: number, v: number) {
    for (const [x, z, X, Z] of stairRails)
      assert.ok(Math.hypot(Math.max(x - u, u - X, 0), Math.max(z - v, v - Z, 0)) > 0.45, [u, v].join())
  }
  for (let v = 1196; v <= 1201; v += 0.1) clear(-321.8, v)
  for (let u = -321.8; u <= -302.5; u += 0.1) clear(u, 1200.6)
})
