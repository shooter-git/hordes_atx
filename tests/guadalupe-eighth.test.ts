import assert from 'node:assert/strict'
import {
  county,
  garage,
  residence,
  cottage,
  carriage,
  shed,
  isGuadalupeEighth,
  guadalupeEighthPlates,
} from '../src/guadalupeEighthPlan'
import { guadalupeEighthExterior, guadalupeEighthDisplays } from '../src/guadalupeEighth'
import { checkBlocks } from './lavacaChecks'
checkBlocks(
  {
    [county]: [
      [-333, 618, 93.06],
      [-320, 601, 90.84],
      [-334, 630, 85.69],
      [-349, 594, 39.48],
    ],
    [garage]: [
      [-330, 547, 63.24],
      [-335, 531, 58.82],
      [-320, 540, 56.26],
      [-370, 540, 57.11],
    ],
    [residence]: [
      [-305, 473.61, 39.32],
      [-298.06, 489.03, 39.32],
    ],
    [cottage]: [
      [-334.465, 491.34, 38.92],
      [-331, 481.72, 40.54],
    ],
    [carriage]: [[-319, 502.72, 40.51]],
    [shed]: [[-330.36, 502.16, 37.826]],
  },
  {
    [county]: [1370, 2510, 8],
    [garage]: [351, 901, 0],
    [residence]: [2960, 6420, 0],
    [cottage]: [999, 2360, 0],
    [carriage]: [97, 296, 0],
    [shed]: [75, 76, 0],
  },
  isGuadalupeEighth,
  guadalupeEighthPlates,
  guadalupeEighthExterior,
  guadalupeEighthDisplays,
  (id, hit) => {
    for (let u = -376; u < -291; u += 1.141)
      assert.equal(hit(u, id === county ? 565.47 : 510.31), undefined)
    if (id === residence) {
      assert.ok(Math.abs(hit(-306.33, 482.07) - 47.22) < 0.1)
      assert.ok(Math.abs(hit(-314.94, 491.34) - 43.91) < 0.18)
    }
  }
)
