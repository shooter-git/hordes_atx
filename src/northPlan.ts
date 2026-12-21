import { streetPlan } from './streetSheets'
import { isBrazosSixth, brazosSixthPlates } from './brazosSixthPlan'
import { isBrazosEighth, brazosEighthPlates } from './brazosEighthPlan'
import { isBrazosTenth, brazosTenthPlates } from './brazosTenthPlan'
import { isLavacaSixth, lavacaSixthPlates } from './lavacaSixthPlan'
import { isLavacaEighth, lavacaEighthPlates } from './lavacaEighthPlan'
import { isLavacaTenth, lavacaTenthPlates } from './lavacaTenthPlan'
import { isLongCenterSite, longCenterSitePlates } from './longCenterPlan'
import { isFirstWest, firstWestVolumes } from './firstWestPlan'
import { isSecondWest, secondWestPlates } from './secondWestPlan'
import { isThirdWest, thirdWestPlates } from './thirdWestPlan'
import { isFourthWest, fourthWestPlates } from './fourthWestPlan'
import { isBrazosPair, brazosPairPlates } from './brazosPairPlan'
import { isBrazosNorth, brazosNorthPlates } from './brazosNorthPlan'
import { isLavacaEast, lavacaEastPlates } from './lavacaEastPlan'
import { isLavacaMid, lavacaMidPlates } from './lavacaMidPlan'
import { isFirstEast, firstEastPlates } from './firstEastPlan'
import { isSecondEast, secondEastPlates } from './secondEastPlan'
import { isThirdEast, thirdEastPlates } from './thirdEastPlan'
import { isFourthEast, fourthEastPlates } from './fourthEastPlan'
import { isFifthWest, fifthWestPlates } from './fifthWestPlan'
import { isFifthEast, fifthEastPlates } from './fifthEastPlan'
import { driskillId, driskillPlates } from './driskillPlan'
import { isHenry, henryPlates } from './henryPlan'
import { perryBrooksId, perryBrooksPlates } from './perryBrooksPlan'
import { isEighth, terraceColumns, eighthPlates } from './eighthPlan'
import { brazosPlaceId, brazosPlacePlates } from './brazosPlacePlan'
import { norwoodId, norwoodPlates } from './norwoodPlan'
import { isLavacaRow, lavacaRowPlates } from './lavacaRowPlan'
import { isWestYard, westYardPlates } from './westYardPlan'
import { isTenthEast, tenthEastPlates } from './tenthEastPlan'
import { isGreer, greerPlates } from './greerPlan'
import { brazosColumns, brazosId, brazosPlates } from './brazosPlan'
import { isColorado, coloradoPlates } from './coloradoPlan'
import { isStation, stationPlates } from './stationPlan'
import type { Building, Point } from './world'

// Keep parcel joins shared by the city, the lighting pipeline and the
// sight-line mesh. These roofs are absolute heights above the lake.
export function northPlan(id: string) {
  if (isLongCenterSite(id)) return longCenterSitePlates
  const plan = streetPlan(id)
  if (plan) return plan
  if (id === driskillId) return driskillPlates
  if (isFirstWest(id)) return firstWestVolumes
  if (isSecondWest(id)) return secondWestPlates
  if (isThirdWest(id)) return thirdWestPlates
  if (isFourthWest(id)) return fourthWestPlates
  if (isBrazosSixth(id)) return brazosSixthPlates
  if (isBrazosEighth(id)) return brazosEighthPlates
  if (isBrazosTenth(id)) return brazosTenthPlates
  if (isLavacaSixth(id)) return lavacaSixthPlates
  if (isLavacaEighth(id)) return lavacaEighthPlates
  if (isLavacaTenth(id)) return lavacaTenthPlates
  if (isBrazosPair(id)) return brazosPairPlates
  if (isBrazosNorth(id)) return brazosNorthPlates
  if (isLavacaEast(id)) return lavacaEastPlates
  if (isLavacaMid(id)) return lavacaMidPlates
  if (isFirstEast(id)) return firstEastPlates
  if (isSecondEast(id)) return secondEastPlates
  if (isThirdEast(id)) return thirdEastPlates
  if (isFourthEast(id)) return fourthEastPlates
  if (isFifthWest(id)) return fifthWestPlates
  if (isFifthEast(id)) return fifthEastPlates
  if (isHenry(id)) return henryPlates
  if (isEighth(id)) return eighthPlates
  if (id === brazosPlaceId) return brazosPlacePlates
  if (id === perryBrooksId) return perryBrooksPlates
  if (id === norwoodId) return norwoodPlates
  if (isLavacaRow(id)) return lavacaRowPlates
  if (isWestYard(id)) return westYardPlates
  if (id === brazosId) return brazosPlates
  if (isColorado(id)) return coloradoPlates
  if (isGreer(id)) return greerPlates
  if (isTenthEast(id)) return tenthEastPlates
  if (isStation(id)) return stationPlates
}

// A raised plate blocks the view only between its soffit and roof.
export type Volume = Building & { underside?: number }
export function northVolumes(b: Building): Volume[] {
  const plates = northPlan(b.id)
  if (!plates) return [b]
  const solids: Volume[] = plates(b).map(([p, base, h]) => ({
    id: b.id,
    p,
    h,
    underside: base ?? undefined,
  }))
  if (b.id === brazosId || b.id === '733229') {
    for (const [x, z] of b.id === brazosId ? brazosColumns : terraceColumns) {
      const p = Array.from({ length: 8 }, (_, k): Point => [
        x + 0.2 * Math.sin((k * Math.PI) / 4),
        z + 0.2 * Math.cos((k * Math.PI) / 4),
      ])
      solids.push({ id: b.id, p, h: b.id === brazosId ? 32.81 : 28.74 })
    }
  }
  return solids
}
