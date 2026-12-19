import assert from 'node:assert/strict'
import { avenue } from '../src/avenuePlan'
import { plaza, hotel, hobby, isGuadalupeMid, guadalupeMidPlates } from '../src/guadalupeMidPlan'
import { guadalupeMidExterior, guadalupeMidDisplays } from '../src/guadalupeMid'
import { city, checkBlocks } from './lavacaChecks'

checkBlocks(
  {
    [hotel]: [
      [-370, 977, 101.98],
      [-353, 960, 105.32],
      [-333, 959, 108.14],
      [-332, 980, 39.882],
      [-339, 984, 39.72],
    ],
    [plaza]: [
      [-374, 930, 59.21],
      [-353, 928, 67.64],
      [-343, 924, 23.94],
      [-339, 933, 26.85],
      [-315, 922, 174.12],
      [-293.39, 922, 168.05],
    ],
    [hobby]: [
      [-371, 1079, 33.53],
      [-362, 1071, 38.17],
      [-314, 1077, 66.89],
      [-333, 1077, 62.18],
      [-314, 1029, 52.77],
      [-332, 1017, 48.12],
      [-302, 1015, 40.32],
    ],
  },
  {
    [hotel]: [2180, 6350, 40],
    [plaza]: [2490, 10800, 44],
    [hobby]: [1750, 4310, 0],
  },
  isGuadalupeMid,
  guadalupeMidPlates,
  guadalupeMidExterior,
  guadalupeMidDisplays,
  (id, hit) => {
    for (let u = -377; u < -291; u += 1.141)
      assert.equal(hit(u, id === hobby ? 999.12 : 945.1), undefined)
    if (id === hobby)
      for (let u = -372; u < -353; u += 1.8)
        assert.ok(Math.abs(hit(u, 1025) - city.ground(...avenue(u, 1025)) - 0.079) < 0.106)
    if (id === hotel) for (const v of [988.1, 989.91, 990.7]) assert.equal(hit(-302.31, v), undefined)
  }
)
