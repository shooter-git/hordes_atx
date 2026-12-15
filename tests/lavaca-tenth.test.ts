import assert from 'node:assert/strict'
import { avenue } from '../src/avenuePlan'
import { bankers, thompson, ninthGarage, isLavacaTenth, lavacaTenthPlates } from '../src/lavacaTenthPlan'
import { lavacaTenthExterior, lavacaTenthDisplays } from '../src/lavacaTenth'
import { city, checkBlocks } from './lavacaChecks'

checkBlocks(
  {
    [bankers]: [
      [-250, 380, 66.52],
      [-247, 381, 70.02],
      [-211, 391, 72.32],
      [-230, 369, 66.52],
      [-246, 362, 66.52],
    ],
    [thompson]: [
      [-195, 371, 80.14],
      [-193, 372, 78.42],
      [-184, 374, 71.79],
      [-184, 381, 68.54],
      [-192, 384, 72.78],
      [-183, 395, 42.39],
      [-190, 392, 36.08],
    ],
    [ninthGarage]: [
      [-261, 437, 53.795],
      [-237, 442, 60.11],
      [-224, 406, 58.24],
      [-229, 434, 52.32892],
      [-229, 414, 55.31344],
    ],
  },
  {
    [bankers]: [785, 2580, 24, 176.36],
    [thompson]: [1950, 3290, 8],
    [ninthGarage]: [495, 1510, 0],
  },
  isLavacaTenth,
  lavacaTenthPlates,
  lavacaTenthExterior,
  lavacaTenthDisplays,
  (id, hit) => {
    for (let u = -263; u < -181; u += 1.15) assert.equal(hit(u, 401.6), undefined)
    if (id === bankers) {
      for (let u = -255; u <= -215; u += 0.51) {
        const y = hit(u, 362.19, 39.65)
        assert.ok(Math.abs(y - city.ground(...avenue(u, 362.19)) - 0.13) < 0.17, [u, y].join())
      }
    }
    if (id === ninthGarage) {
      for (const u of [-212.8, -189.4])
        for (let v = 406; v < 442; v += 1.237)
          assert.ok(Math.abs(hit(u, v) - city.ground(...avenue(u, v)) - 0.079) < 0.213)
    }
  }
)
