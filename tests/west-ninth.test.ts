import assert from 'node:assert/strict'
import { inAvenue } from '../src/avenuePlan'
import {
  corner,
  lower,
  middle,
  ninth,
  north,
  office,
  rise,
  south,
  uphill,
  isWestNinth,
  westNinthPlates,
} from '../src/westNinthPlan'
import { westNinthExterior, westNinthDisplays } from '../src/westNinth'
import { checkBlocks } from './lavacaChecks'
function sample(u: number, v: number, y: number) {
  return [...inAvenue(...ninth(u, v)), y]
}
checkBlocks(
  {
    [office]: [
      sample(28, 14, 34.74),
      sample(50, 14, 33.36),
      sample(70, 18, 61.97),
      sample(66, 29, 57.84),
      sample(83.4, 18, 54.58),
    ],
    [rise]: [
      sample(3, 52, 46.36),
      sample(12, 72, 46.426),
      sample(22, 56, 87.02),
      sample(52, 47, 87.02),
      sample(75, 48, 90.42),
      sample(31, 49, 90.34),
      sample(38, 45, 90.51),
      sample(29, 58, 88.47),
    ],
    [north]: [sample(6.08951, 4.59509, 25.87)],
    [middle]: [sample(6.94433, 18.03663, 25.02)],
    [south]: [sample(5.67, 31.915, 25.08)],
    [lower]: [sample(39.11127, 81.0051, 31.16)],
    [uphill]: [sample(51.07206, 69.36145, 36.5)],
    [corner]: [sample(73.66, 79, 40.83), sample(65, 77.73, 40.24)],
  },
  {
    [office]: [440, 1860, 8],
    [rise]: [4900, 15830, 26],
    [north]: [865, 1810, 0],
    [middle]: [746, 1640, 0],
    [south]: [840, 1750, 0],
    [lower]: [399, 714, 0],
    [uphill]: [610, 998, 0],
    [corner]: [1510, 2200, 0],
  },
  isWestNinth,
  westNinthPlates,
  westNinthExterior,
  westNinthDisplays,
  (id, hit) => {
    const roof = (u: number, v: number) => hit(...inAvenue(...ninth(u, v)))
    for (let i = 1; i < 86; i += 0.9) {
      assert.equal(roof(i, 40.8), undefined, 'east–west alley')
      assert.equal(roof(i, 91.3), undefined, 'West Eighth travel lane')
    }
    if (id === rise) assert.equal(roof(25, 49), undefined, 'north courtyard')
    if (id === middle || id === north || id === south) {
      for (let v = 1; v < 38; v++) assert.equal(roof(-4.5, v), undefined, 'Nueces walk')
    }
  }
)
