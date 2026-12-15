import assert from 'node:assert/strict'
import { avenue } from '../src/avenuePlan'
import {
  administration,
  brown,
  travis,
  probate,
  isLavacaEighth,
  lavacaEighthPlates,
  eighthWalk,
} from '../src/lavacaEighthPlan'
import { lavacaEighthExterior, lavacaEighthDisplays } from '../src/lavacaEighth'
import { city, checkBlocks } from './lavacaChecks'

checkBlocks(
  {
    [administration]: [
      [-235, 646, 108.22],
      [-220, 641, 107.44],
      [-258, 635, 104.61],
      [-211, 653, 101.41],
    ],
    [brown]: [
      [-250, 600, 38.52],
      [-258, 586, 40.25],
      [-199, 587, 65.36],
      [-201, 596, 34.56],
      [-194, 596, 69.91],
      [-190.01, 611.82, 70.42],
    ],
    [travis]: [
      [-247, 475, 42.79],
      [-248, 483, 45.27],
      [-216, 473, 65.03],
      [-211, 491, 58.98],
      [-196, 490, 58.98],
    ],
    [probate]: [
      [-237, 543, 48.88],
      [-224, 540, 54.04],
      [-217.47, 545.25, 53.22],
      [-218, 522, 44.93],
      [-220, 517, 36.09],
      [-240, 517, 48.72],
    ],
  },
  {
    [administration]: [1700, 4470, 36],
    [brown]: [1590, 3450, 0],
    [travis]: [950, 2200, 28],
    [probate]: [1750, 2490, 0],
  },
  isLavacaEighth,
  lavacaEighthPlates,
  lavacaEighthExterior,
  lavacaEighthDisplays,
  (id, hit) => {
    for (let u = -263; u < -181; u += 2.15)
      assert.equal(hit(u, id === brown || id === administration ? 619.18 : 510.1), undefined)
    if (id === probate) {
      for (let v = 547.72; v <= 550.4; v += 0.113) {
        const x = avenue(-224, v),
          y = eighthWalk(...x, city.ground(...x) + 0.09)
        const h = hit(-224, v, 33.51)
        assert.ok(Math.abs(y - h) < 0.226, [v, h, y].join())
      }
      for (const u of [-254, -190])
        assert.ok(Math.abs(hit(u, 537) - (city.ground(...avenue(u, 537)) + 0.082)) < 0.14)
    }
  }
)
