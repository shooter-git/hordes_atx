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
  if (isLavacaRow(id)) return lavacaRowPlates
  if (isWestYard(id)) return westYardPlates
  if (id === brazosId) return brazosPlates
  if (isColorado(id)) return coloradoPlates
  if (isGreer(id)) return greerPlates
  if (isTenthEast(id)) return tenthEastPlates
  if (isStation(id)) return stationPlates
}

export function northVolumes(b: Building): Building[] {
  const plates = northPlan(b.id)
  if (!plates) return [b]
  const solids = plates(b)
    .filter(([, base]) => base === null)
    .map(([p, , h]) => ({ id: b.id, p, h }))
  if (b.id === brazosId) {
    for (const [x, z] of brazosColumns) {
      const p = Array.from({ length: 8 }, (_, k): Point => [
        x + 0.2 * Math.sin((k * Math.PI) / 4),
        z + 0.2 * Math.cos((k * Math.PI) / 4),
      ])
      solids.push({ id: b.id, p, h: 32.81 })
    }
  }
  return solids
}
