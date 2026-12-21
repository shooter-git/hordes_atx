import { streetModel } from './streetModels'
import { isBrazosSixth } from './brazosSixthPlan'
import { isBrazosEighth } from './brazosEighthPlan'
import { isBrazosTenth } from './brazosTenthPlan'
import { isLavacaSixth } from './lavacaSixthPlan'
import { isLavacaEighth } from './lavacaEighthPlan'
import { isLavacaTenth } from './lavacaTenthPlan'
import { brazosSixthExterior } from './brazosSixth'
import { brazosEighthExterior } from './brazosEighth'
import { brazosTenthExterior } from './brazosTenth'
import { lavacaSixthExterior } from './lavacaSixth'
import { lavacaEighthExterior } from './lavacaEighth'
import { lavacaTenthExterior } from './lavacaTenth'
import { isLongCenterSite } from './longCenterPlan'
import { longCenterExterior } from './longCenter'
import { isFirstWest } from './firstWestPlan'
import { isSecondWest } from './secondWestPlan'
import { isThirdWest } from './thirdWestPlan'
import { isFourthWest } from './fourthWestPlan'
import { isBrazosPair } from './brazosPairPlan'
import { isBrazosNorth } from './brazosNorthPlan'
import { isLavacaEast } from './lavacaEastPlan'
import { isLavacaMid } from './lavacaMidPlan'
import { isFirstEast } from './firstEastPlan'
import { isSecondEast } from './secondEastPlan'
import { isThirdEast } from './thirdEastPlan'
import { isFourthEast } from './fourthEastPlan'
import { firstWestExterior } from './firstWest'
import { secondWestExterior } from './secondWest'
import { thirdWestExterior } from './thirdWest'
import { fourthWestExterior } from './fourthWest'
import { brazosPairExterior } from './brazosPair'
import { brazosNorthExterior } from './brazosNorth'
import { lavacaEastExterior } from './lavacaEast'
import { lavacaMidExterior } from './lavacaMid'
import { firstEastExterior } from './firstEast'
import { secondEastExterior } from './secondEast'
import { thirdEastExterior } from './thirdEast'
import { fourthEastExterior } from './fourthEast'
import { isFifthWest } from './fifthWestPlan'
import { isFifthEast } from './fifthEastPlan'
import { fifthWestExterior } from './fifthWest'
import { fifthEastExterior } from './fifthEast'
import { driskillId } from './driskillPlan'
import { driskillExterior } from './driskill'
import { isHenry } from './henryPlan'
import { henryExterior } from './henry'
import { perryBrooksId } from './perryBrooksPlan'
import { perryBrooksExterior } from './perryBrooks'
import { isEighth } from './eighthPlan'
import { eighthExterior } from './eighth'
import { brazosPlaceId } from './brazosPlacePlan'
import { brazosPlaceExterior } from './brazosPlace'
import { norwoodId } from './norwoodPlan'
import { norwoodExterior } from './norwood'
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
  if (isLongCenterSite(id)) return longCenterExterior
  const model = streetModel(id)
  if (model) return model.exterior
  if (id === driskillId) return driskillExterior
  if (isFirstWest(id)) return firstWestExterior
  if (isSecondWest(id)) return secondWestExterior
  if (isThirdWest(id)) return thirdWestExterior
  if (isFourthWest(id)) return fourthWestExterior
  if (isBrazosSixth(id)) return brazosSixthExterior
  if (isBrazosEighth(id)) return brazosEighthExterior
  if (isBrazosTenth(id)) return brazosTenthExterior
  if (isLavacaSixth(id)) return lavacaSixthExterior
  if (isLavacaEighth(id)) return lavacaEighthExterior
  if (isLavacaTenth(id)) return lavacaTenthExterior
  if (isBrazosPair(id)) return brazosPairExterior
  if (isBrazosNorth(id)) return brazosNorthExterior
  if (isLavacaEast(id)) return lavacaEastExterior
  if (isLavacaMid(id)) return lavacaMidExterior
  if (isFirstEast(id)) return firstEastExterior
  if (isSecondEast(id)) return secondEastExterior
  if (isThirdEast(id)) return thirdEastExterior
  if (isFourthEast(id)) return fourthEastExterior
  if (isFifthWest(id)) return fifthWestExterior
  if (isFifthEast(id)) return fifthEastExterior
  if (isHenry(id)) return henryExterior
  if (isEighth(id)) return eighthExterior
  if (id === brazosPlaceId) return brazosPlaceExterior
  if (id === perryBrooksId) return perryBrooksExterior
  if (id === norwoodId) return norwoodExterior
  if (isLavacaRow(id)) return lavacaRowExterior
  if (isWestYard(id)) return westYardExterior
  if (id === brazosId) return brazosExterior
  if (isColorado(id)) return coloradoExterior
  if (isGreer(id)) return greerExterior
  if (isTenthEast(id)) return tenthEastExterior
  if (isStation(id)) return stationExterior
}
