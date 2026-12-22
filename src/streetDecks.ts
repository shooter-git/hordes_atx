import { cornerId, rows } from './eastSixthPlan'
import { guadStack, skylineDeck } from './guadStackPlan'
import { avenue } from './avenuePlan'
import { east, eastId } from './jacintoSecondPlan'
import { northId, upper } from './jacintoSixthPlan'
import { annex, annexId } from './jacintoWaterfrontPlan'
import { seventyId, towers, windsorId } from './raineyTowersPlan'
import type { BrazosPlate } from './brazosPairPlan'

// Land on an actual occupied roof and retain the previous save datum.
// Raised equipment excludes its own footprint from the walkable area.
function landing(volumes: BrazosPlate[], index: number, u: number, v: number, oldY: number) {
  const plate = volumes[index]
  return { volumes, plate, y: plate[2], point: avenue(u, v), oldY }
}
// Keep players on the low, flat annex, clear of the sloped cottage roof.
const westAnnex: BrazosPlate[] = [
  [
    [avenue(-791.21, 571.21), avenue(-791.21, 578.73), avenue(-782.55, 578.73), avenue(-782.55, 571.21)],
    null,
    18.38,
  ],
]
// The flat two-storey wing of the court hotel on South Congress.
const courtWing: BrazosPlate[] = [
  [[avenue(-107.6, 2816.2), avenue(-107.6, 2833.6), avenue(-90.8, 2833.6), avenue(-90.8, 2816.2)], null, 31.4],
]
export const streetDecks = new Map([
  ['463976', landing(courtWing, 0, -99.4, 2824.4, 33.16048437500001)],
  ['466199', landing(westAnnex, 0, -788.42, 575, 21.305067270614245)],
  [guadStack, landing(skylineDeck, 4, -442.3, 728.3, 285.28525)],
  [eastId, landing(east, 0, 276.6, 1144.7, 24.77135)],
  [northId, landing(upper, 5, 264.3, 754.3, 30.520677625)],
  [seventyId, landing(towers[seventyId].plates, 2, 608, 1688, 134.1)],
  [windsorId, landing(towers[windsorId].plates, 1, 658, 1964, 111.36)],
  [cornerId, landing(rows[cornerId].plates, 0, 559.7, 755.8, 25.606963200000003)],
  [annexId, landing(annex, 0, 132.4, 1439.3, 22.77766035)],
])
