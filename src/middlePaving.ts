import {westSixthHillWalks,westSixthHillStreet} from './westSixthHillStreet'
import {westSeventhHillWalks,westSeventhHillStreet} from './westSeventhHillStreet'
import {westEighthWalks,westEighthStreet} from './westEighthStreet'
import {westNinthWalks,westNinthStreet} from './westNinthStreet'
import {nuecesNinthWalks,nuecesNinthStreet} from './nuecesNinthStreet'
import {nuecesTenthWalks,nuecesTenthStreet} from './nuecesTenthStreet'
import {westTenthStreet,westTenthWalks} from './westTenthStreet'
import { peaseStreet, peaseWalks } from './peaseStreet'
import { sevenForecourt, towerBeds } from './rioWalk'
import eleventh from './data/rioEleventhPaving.json'
import nueces from './data/nuecesPaving.json'
import earle from './data/earlePaving.json'
import twelfth from './data/twelfthPaving.json'
import rio from './data/rioPaving.json'
import west from './data/westPaving.json'
import { clipWalks, pavingSheets, type PavingGrade } from './sidePaving'
import type { Batch } from './mesh'
import type { Building, Road } from './world'
import { avenue, inAvenue } from './avenuePlan'
import county from './data/countyPaving.json'
import returns from './data/middleReturns.json'
import sheets from './data/middlePaving.json'
import { westBlocks } from './westBlocksPaving'

// Surveyed curb returns at the outside corners. Keep each small patch
// with the block that owns its approach, even across a stream boundary.
const landings: Record<string, { p: number[]; i: number[] }> = returns

const westLimits = [
  [-1188, -391, 789, 1326],
  [-1188, -725, 692, 789],
  [-1160, -838, 640, 692],
  // The south walk on the Cesar Chavez bridge.
  [-746, -697, 1326, 1334],
]

// Match the two previously fitted blocks along their common boundaries.
// Through sidewalks on Guadalupe and Trinity continue beyond this strip.
export function middleWalks(walks: Road[]) {
  // Survey outlines replace the walk centrelines out to Lamar. Decks over
  // the creek keep their own spans.
  const west = walks.flatMap((r) => (r.bridge === undefined ? clipWalks([r], westLimits) : [r]))
  return clipWalks(west, [
    ...westTenthWalks,
    ...westSixthHillWalks,
    ...westSeventhHillWalks,
    ...westEighthWalks,
    ...westNinthWalks,
    ...nuecesNinthWalks,
    ...nuecesTenthWalks,
    ...peaseWalks,
    // The county panels replace only the perimeter and public plaza.
    // Keep the Wooldridge Square paths beyond the edge walk.
    [-613, -389, 226, 354],
    [-613, -485, 354, 463],
    [-485, -389, 445, 463],
    [-613, -389, 463, 683],
    [-725, -613, 443, 789],
    [-613, -389, 683, 789],
    [-708, -391, 108, 231],
    [-386, -274, 110, 237],
    [-389, -278, 237, 892],
    [-391, -281, 892, 1325],
    [208, 315, 240, 895],
    [206, 315, 895, 1328],
  ])
}
export function middlePaving(
  buildings: ReadonlyArray<Pick<Building, 'id'>>,
  walk: Batch,
  parking: Batch,
  grade: PavingGrade
) {
  if (buildings.some(b=>b.id==='1328995')) westSixthHillStreet(walk,parking,grade)
  if (buildings.some(b=>b.id==='466199')) westSeventhHillStreet(walk,parking,grade)
  if (buildings.some(b=>b.id==='485447')) westEighthStreet(walk,parking,grade)
  if (buildings.some(b=>b.id==='569514')) westNinthStreet(walk,parking,grade)
  if (buildings.some(b=>b.id==='484770')) nuecesNinthStreet(walk, parking, grade)
  if (buildings.some(b=>b.id==='502964')) nuecesTenthStreet(walk, parking, grade)
  if (buildings.some(b=>b.id==='507697')) westTenthStreet(walk, parking, grade)
  if (buildings.some((b) => b.id === '734780')) peaseStreet(walk, parking, grade)
  pavingSheets(buildings, walk, parking, grade, eleventh, 108)
  pavingSheets(buildings, walk, parking, grade, nueces, 108)
  pavingSheets(buildings, walk, parking, grade, earle, 108)
  pavingSheets(buildings, walk, parking, grade, twelfth, 108)
  pavingSheets(buildings, walk, parking, grade, sheets, 237)
  pavingSheets(buildings, walk, parking, grade, county, 237)
  pavingSheets(buildings, walk, parking, grade, west, 463)
  // Level with the broad kerb slab of the unprofiled streets.
  pavingSheets(buildings, walk, parking, grade, westBlocks, 692, 0.1)
  // The pool, lawn and terracotta walk have their own top surface.
  const courtGrade: PavingGrade = (x, z) => {
    const [u, v] = inAvenue(x, z)
    return grade(x, z) - (u > -551 && u < -526 && v > 697 && v < 729 ? 0.37 : 0)
  }
  pavingSheets(buildings, walk, parking, courtGrade, rio, 443)
  for (const { id } of buildings) {
    if (id === '735287') sevenForecourt(walk, grade)
    if (id === '548904') towerBeds(walk, grade)
    const patch = landings[id]
    if (!patch) continue
    // These surfaces overlap the walk and lane by 4 cm in plan. Keep
    // them below both lips and follow the crown in one-metre sections.
    const base = walk.pos.length / 3
    for (let j = 0; j < patch.p.length; j += 2) {
      const u = patch.p[j] / 100,
        v = patch.p[j + 1] / 100
      const [x, z] = avenue(u, v)
      walk.vertex(x, grade(x, z) + 0.021, z, 0xb5afa2, u * 0.72, (237 - v) * 0.53)
    }
    for (const i of patch.i) walk.idx.push(base + i)
  }
}
