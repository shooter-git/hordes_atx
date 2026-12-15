import { isLavacaRow } from './lavacaRowPlan'
import { lavacaRowExterior } from './lavacaRow'
import { isWestYard } from './westYardPlan'
import { westYardExterior } from './westYard'
import { isTenthEast } from './tenthEastPlan'
import { tenthEastExterior } from './tenthEast'
import { isGreer } from './greerPlan'
import { greerExterior } from './greer'
import { brazosId } from './brazosPlan'
import { brazosExterior } from './brazos'
import { isColorado } from './coloradoPlan'
import { coloradoExterior } from './colorado'
import { isStation } from './stationPlan'
import { stationExterior } from './station'

export function northExterior(id: string) {
  if (isLavacaRow(id)) return lavacaRowExterior
  if (isWestYard(id)) return westYardExterior
  if (id === brazosId) return brazosExterior
  if (isColorado(id)) return coloradoExterior
  if (isGreer(id)) return greerExterior
  if (isTenthEast(id)) return tenthEastExterior
  if (isStation(id)) return stationExterior
}
