import assert from 'node:assert/strict'
import {
  atx,
  lodge,
  vault,
  ironworks,
  isGuadalupeSixth,
  guadalupeSixthPlates,
} from '../src/guadalupeSixthPlan'
import { guadalupeSixthExterior, guadalupeSixthDisplays } from '../src/guadalupeSixth'
import { checkBlocks } from './lavacaChecks'
checkBlocks(
  {
    [atx]: [
      [-363, 806, 225.88],
      [-333, 803, 221.33],
      [-329.23, 814, 96.447],
      [-374, 820, 96.24],
    ],
    [lodge]: [
      [-316, 690, 41.77],
      [-307, 691, 39.02],
      [-297, 701, 37.16],
    ],
    [ironworks]: [
      [-294, 799, 26.19],
      [-303, 805, 29.38],
      [-314, 811, 24.97],
      [-298, 826, 26.56],
    ],
    [vault]: [
      [-344, 711, 46.27],
      [-374, 688, 49.66],
      [-326, 691, 49.29],
      [-368, 742, 109.86],
      [-359, 734.99, 114.75],
    ],
  },
  {
    [atx]: [1990, 6900, 20],
    [lodge]: [895, 1640, 16],
    [ironworks]: [587, 769, 24],
    [vault]: [1970, 5800, 40],
  },
  isGuadalupeSixth,
  guadalupeSixthPlates,
  guadalupeSixthExterior,
  guadalupeSixthDisplays,
  (id, hit) => {
    for (let u = -376; u < -291; u += 1.141)
      assert.equal(hit(u, id === atx || id === ironworks ? 834.78 : 781.19), undefined)
    if (id === vault) {
      const y = hit(-331, 749.22)
      assert.ok(Math.abs(y - 121.79) < 0.06)
      assert.ok(hit(-331, 737.24) < 116.9)
    }
  }
)
