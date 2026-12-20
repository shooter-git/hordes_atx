import { guadStack, skylineDeck } from './guadStackPlan'
import { avenue } from './avenuePlan'
import { east, eastId } from './jacintoSecondPlan'
import { northId, upper } from './jacintoSixthPlan'
import { annex, annexId } from './jacintoWaterfrontPlan'
import type { BrazosPlate } from './brazosPairPlan'

// Land on an actual occupied roof and retain the previous save datum.
// Raised equipment excludes its own footprint from the walkable area.
function landing(volumes: BrazosPlate[], index: number, u: number, v: number, oldY: number) {
  const plate = volumes[index]
  return { volumes, plate, y: plate[2], point: avenue(u, v), oldY }
}
export const streetDecks = new Map([
  [guadStack, landing(skylineDeck, 4, -442.3, 728.3, 285.28525)],
  [eastId, landing(east, 0, 276.6, 1144.7, 24.77135)],
  [northId, landing(upper, 5, 264.3, 754.3, 30.520677625)],
  [annexId, landing(annex, 0, 132.4, 1439.3, 22.77766035)],
])
