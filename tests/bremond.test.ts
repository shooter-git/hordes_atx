import assert from 'node:assert/strict'
import test from 'node:test'
import { bremondDisplays, bremondExterior } from '../src/bremond'
import { isBremond, bremondPlates } from '../src/bremondPlan'
import { avenue } from '../src/avenuePlan'
import roads from '../src/data/westRoads.json'
import { checkBlocks, city } from './lavacaChecks'

checkBlocks(
  {
    '463982': [[-521, 610, 35.98]],
    '484179': [
      [-449, 634, 38.6],
      [-446, 624, 37.02],
    ],
    '502652': [
      [-440, 486, 42.12],
      [-441, 490, 44.38],
      [-458, 480, 40.66],
    ],
    '503402': [
      [-530, 586, 31.87],
      [-523, 579, 40.67],
      [-518, 585, 40.55],
      [-540, 578, 36.25],
      [-534, 594, 33.84],
      [-514, 577, 44.79],
    ],
    '506710': [[-480, 602, 41.98]],
    '570361': [
      [-422, 590, 39.28],
      [-434, 585, 38.93],
    ],
    '570544': [[-531, 608, 27.1]],
    '571499': [[-475, 633, 35.14]],
    '590321': [
      [-552, 636, 22.79],
      [-551, 618, 23.96],
    ],
    '591340': [[-515, 653, 34.94]],
    '594417': [
      [-477, 579, 42.72],
      [-479, 586, 42.53],
    ],
    '612248': [[-519, 641, 35.39]],
    '677592': [
      [-420, 632, 40.97],
      [-423, 640, 41.04],
      [-412, 628, 41.08],
    ],
    '697151': [[-450, 578, 36.41]],
    '697943': [
      [-440, 532, 52.32],
      [-455, 524, 56.505],
      [-453, 524, 55.64],
    ],
    '718789': [[-586, 577, 21.73]],
    '732956': [[-538, 637, 24.17]],
  },
  {
    '463982': [900, 2000, 0],
    '484179': [1500, 5500, 0],
    '502652': [2000, 5800, 0],
    '503402': [2500, 7200, 0],
    '506710': [700, 2700, 0],
    '570361': [300, 700, 0],
    '570544': [200, 300, 0],
    '571499': [1200, 4600, 0],
    '590321': [300, 900, 0],
    '591340': [1600, 4900, 0],
    '594417': [1400, 2300, 0],
    '612248': [500, 2200, 0],
    '677592': [3900, 7900, 0],
    '697151': [100, 200, 0],
    '697943': [5700, 6300, 0],
    '718789': [100, 200, 0],
    '732956': [200, 800, 0],
  },
  isBremond,
  bremondPlates,
  bremondExterior,
  bremondDisplays,
  () => {}
)

test('The bank stops at the low curb without tipping the West Seventh pavement', () => {
  const curbs = roads.find((r) => r.id === 1213)!.curbs
  for (let u = -492; u < -425; u += 0.25) {
    const j = curbs.findIndex((q) => q[0] > u)
    const [a, b] = curbs[j - 1],
      [A, B] = curbs[j]
    const v = b + ((B - b) * (u - a)) / (A - a)
    const z = (offset: number) => city.ground(...avenue(u, v + offset))
    assert.ok(Math.abs(z(0) - z(0.43)) < 0.06, [u, v, z(0), z(0.43)].join())
  }
  const height = (v: number) => city.ground(...avenue(-482, v))
  assert.ok(height(665) - height(678) > 5.5)
})
