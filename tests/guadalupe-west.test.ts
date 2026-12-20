import assert from 'node:assert/strict'
import {
  office408,
  lowHouse,
  apartments1100,
  outbuilding,
  centralChristian,
  isGuadalupeWest,
  guadalupeWestPlates,
} from '../src/guadalupeWestPlan'
import { guadalupeWest } from '../src/guadalupeWest'
import { checkBlocks } from './lavacaChecks'

checkBlocks(
  {
    [office408]: [
      [-427, 211, 55.85],
      [-430.5, 204, 57.89],
      [-431, 211.8, 57.6],
      [-437, 218, 58.54],
      [-434.2, 222, 58.54],
    ],
    [centralChristian]: [[-424, 140, 51.81]],
    [apartments1100]: [[-414, 211, 43.08]],
    [lowHouse]: [],
    [outbuilding]: [],
  },
  {
    [office408]: [640, 1800, 0],
    [centralChristian]: [2260, 5300, 0],
    [apartments1100]: [340, 850, 0],
    [lowHouse]: [250, 590, 0],
    [outbuilding]: [100, 195, 0],
  },
  isGuadalupeWest,
  guadalupeWestPlates,
  guadalupeWest,
  () => {},
  (id, hit) => {
    if (id === centralChristian) {
      assert.equal(hit(-413, 149), undefined)
      assert.ok(hit(-407, 131.72) > 53.9)
      assert.ok(hit(-407, 127.5) < 52.1)
      assert.ok(hit(-425, 162.5) > 51)
      assert.ok(hit(-424, 150) > 46.8)
      assert.ok(hit(-413, 139.2) > 44.5)
    }
    if (id === apartments1100) assert.ok(hit(-406, 210) > 46.45)
    if (id === lowHouse) assert.ok(hit(-418.59, 211) > 41.2)
    if (id === outbuilding) assert.ok(hit(-446.5, 163) > 40.3)
  }
)
