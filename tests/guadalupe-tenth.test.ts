import assert from 'node:assert/strict'
import { avenue } from '../src/avenuePlan'
import {
  office,
  holt,
  rusk,
  ninth,
  corner,
  low,
  isGuadalupeTenth,
  guadalupeTenthPlates,
} from '../src/guadalupeTenthPlan'
import { guadalupeTenthExterior, guadalupeTenthDisplays } from '../src/guadalupeTenth'
import { city, checkBlocks } from './lavacaChecks'
checkBlocks(
  {
    [office]: [
      [-302, 256, 49.91],
      [-293, 262, 54.41],
      [-320, 276, 44.16],
      [-307, 276, 41.93],
      [-334, 270, 43.71],
      [-355, 267, 39.28],
      [-307, 286, 41.04],
    ],
    [holt]: [
      [-355, 316, 39.61],
      [-364, 329, 41.29],
    ],
    [rusk]: [
      [-314, 366, 46.09],
      [-295, 382, 46.02],
      [-299, 370, 42.18],
      [-312.005, 375, 44.28],
      [-304, 382.1, 44.29],
    ],
    [ninth]: [[-341, 430, 38.91]],
    [corner]: [
      [-292, 413, 40.04],
      [-294, 422, 40.04],
    ],
    [low]: [[-330, 405, 37.1]],
  },
  {
    [office]: [1470, 2900, 12],
    [holt]: [450, 2060, 0],
    [rusk]: [1300, 2940, 2],
    [ninth]: [176, 789, 0],
    [corner]: [272, 959, 0],
    [low]: [58, 58, 0],
  },
  isGuadalupeTenth,
  guadalupeTenthPlates,
  guadalupeTenthExterior,
  guadalupeTenthDisplays,
  (id, hit) => {
    const v = id === office || id === holt ? 292.21 : 401.27
    for (let u = -376; u < -291; u += 1.31) assert.equal(hit(u, v), undefined)
    if (id === rusk)
      for (const u of [-362.78, -341.86, -320.43])
        for (let v = 360; v <= 398; v += 1.148)
          assert.ok(Math.abs(hit(u, v) - city.ground(...avenue(u, v)) - 0.079) < 0.185)
  }
)
