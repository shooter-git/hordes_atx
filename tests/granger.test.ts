import assert from 'node:assert/strict'
import { annex, houghton, nedGranger, isGranger, grangerPlates } from '../src/grangerPlan'
import { granger } from '../src/granger'
import { checkBlocks } from './lavacaChecks'

checkBlocks(
  {
    [houghton]: [
      [-370.5, 167.5, 40.6],
      [-365.4, 166, 45.13],
      [-364, 164.4, 45.13],
    ],
    [annex]: [
      [-355, 162.5, 48.6],
      [-352.85, 163.7, 49.79],
      [-347.5, 165, 48.81],
    ],
    [nedGranger]: [
      [-349, 196, 53.56],
      [-352, 180, 57.8],
      [-340, 185, 57.6],
      [-348, 218, 58.03],
      [-314, 195, 44.54],
      [-328, 200, 47.4],
      [-320, 223, 47.28],
    ],
  },
  {
    [houghton]: [720, 2100, 0],
    [annex]: [180, 580, 0],
    [nedGranger]: [1290, 3950, 0],
  },
  isGranger,
  grangerPlates,
  granger,
  () => {},
  (id, hit) => {
    if (id === houghton) {
      const apex = hit(-362.98, 166.12)
      assert.ok(Math.abs(apex - 47.72) < 0.005)
      const slope = hit(-358.36, 166.1)
      assert.ok(slope > 43 && slope < 44.5)
    }
    if (id === annex) assert.equal(hit(-357.35, 166), undefined)
    if (id === nedGranger) {
      assert.equal(hit(-327, 181), undefined)
      assert.ok(hit(-350.8, 215.7) > 59)
    }
  }
)
