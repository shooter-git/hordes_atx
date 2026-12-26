import { isCivilCourts, civilCourtsPlates } from './civilCourtsPlan'
import { isPoliceHq, policeHqPlates } from './policeHqPlan'
import { isWestSixth, westSixthPlates } from './westSixthPlan'
import { isSeaholmWest, seaholmWestPlates } from './seaholmWestPlan'
import { isSecondTower, secondTowerPlates } from './secondTowersPlan'
import { isPavilion, pavilionPlates } from './shores'
import { isSouth, southPlates } from './southPlan'
import { isSoco, socoPlates } from './socoPlan'
import {isWestSixthHillWest,westSixthHillWestPlates} from './westSixthHillWestPlan'
import {isWestSixthHillEast,westSixthHillEastPlates} from './westSixthHillEastPlan'
import {isWestSeventhHillNorth,westSeventhHillNorthPlates} from './westSeventhHillNorthPlan'
import {isWestEighthNorth,westEighthNorthPlates} from './westEighthNorthPlan'
import {isWestSeventhHillSouth,westSeventhHillSouthPlates} from './westSeventhHillSouthPlan'
import {isWestEighthSouth,westEighthSouthPlates} from './westEighthSouthPlan'
import {isWestNinthSouth,westNinthSouthPlates} from './westNinthSouthPlan'
import {isWestNinthNorth,westNinthNorthPlates} from './westNinthNorthPlan'
import {isNinthNorth,ninthNorthPlates} from './ninthNorthPlan'
import {isNinthSouth,ninthSouthPlates} from './ninthSouthPlan'
import {isSampsonHouse,sampsonHousePlates} from './sampsonHousePlan'
import {isRegency,regencyPlates} from './regencyPlan'
import { conventionHotelPlates, isConventionHotel } from './conventionHotelsPlan'
import { isVenue, venuePlates } from './redRiverPlan'
import { eastSixthPlates, isEastSixth } from './eastSixthPlan'
import { isWaterlooBlock, waterlooBlockHeight, waterlooBlockPlates } from './waterlooBlocksPlan'
import { isWaterloo, waterlooPlates } from './waterlooPlan'
import { isRaineyRow, raineyRowPlates } from './raineyRowPlan'
import { isRaineyTower, raineyTowerPlates, raineyTowerHeight } from './raineyTowersPlan'
import { isWestTenthNorth, westTenthNorthPlates } from './westTenthNorthPlan'
import { isWestTenthSouth, westTenthSouthPlates } from './westTenthSouthPlan'
import { isPeaseCampus, peaseCampusPlates } from './peaseCampusPlan'
import { isEarle, earlePlates } from './earlePlan'
import { isGuadalupeWest, guadalupeWestPlates } from './guadalupeWestPlan'
import { isAntonioWest, antonioWestPlates } from './antonioWestPlan'
import { isNuecesEast, nuecesEastPlates } from './nuecesEastPlan'
import { isRioVilla, rioVillaPlates } from './rioVillasPlan'
import { isRioNorth, rioNorthPlates } from './rioNorthPlan'
import { isGranger, grangerPlates } from './grangerPlan'
import { isLavacaOffice, lavacaOfficePlates } from './lavacaOfficePlan'
import { isNueces, nuecesPlates } from './nuecesPlan'
import { isRio, rioPlates } from './rioPlan'
import { guadStack, stackPlates } from './guadStackPlan'
import { isWestNinth, westNinthPlates } from './westNinthPlan'
import { isBremond, bremondPlates } from './bremondPlan'
import { isGuadalupeEast, guadalupeEastPlates } from './guadalupeEastPlan'
import { isGuadalupeMid, guadalupeMidPlates } from './guadalupeMidPlan'
import { isGuadalupeSixth, guadalupeSixthPlates } from './guadalupeSixthPlan'
import { isGuadalupeEighth, guadalupeEighthPlates } from './guadalupeEighthPlan'
import { isGuadalupeTenth, guadalupeTenthPlates } from './guadalupeTenthPlan'
import { isJacintoSecond, jacintoSecondPlates, jacintoSecondHeight } from './jacintoSecondPlan'
import { isJacintoFourth, jacintoFourthPlates, jacintoFourthHeight } from './jacintoFourthPlan'
import { isJacintoSixth, jacintoSixthPlates } from './jacintoSixthPlan'
import { isJacintoEighth, jacintoEighthPlates } from './jacintoEighthPlan'
import { isJacintoTenth, jacintoTenthPlates } from './jacintoTenthPlan'
import { isJacintoWaterfront, jacintoWaterfrontPlates } from './jacintoWaterfrontPlan'
import { isUptown, uptownPlates } from './uptownPlan'
import { isStrip } from './eastAvenuePlan'
import { current, isGone, isNow, standing } from './nowPlan'
import { readRoofs } from './roofTones'
import type { Building, World } from './world'

// Share one classification between simulation, occlusion, facade and display
// passes. Keep the renderer out of the simulation's import graph.
const sheets = {
  // What has gone, come or been measured since the register goes before every older plan.
  now: { matches: isNow, plates: (b: Building) => (isGone(b.id) ? [] : uptownPlates(b)) },
  conventionHotels: { matches: isConventionHotel, plates: conventionHotelPlates },
  eastSixth: { matches: isEastSixth, plates: eastSixthPlates },
  redRiver: { matches: isVenue, plates: venuePlates },
  waterlooBlocks: { matches: isWaterlooBlock, plates: waterlooBlockPlates },
  waterloo: { matches: isWaterloo, plates: waterlooPlates },
  raineyRow: { matches: isRaineyRow, plates: raineyRowPlates },
  raineyTowers: { matches: isRaineyTower, plates: raineyTowerPlates },
  shore: { matches: isPavilion, plates: pavilionPlates },
  south: { matches: isSouth, plates: southPlates },
  soco: { matches: isSoco, plates: socoPlates },
  earle: { matches: isEarle, plates: earlePlates },
  civilCourts: { matches: isCivilCourts, plates: civilCourtsPlates },
  policeHq: { matches: isPoliceHq, plates: policeHqPlates },
  guadalupeWest: { matches: isGuadalupeWest, plates: guadalupeWestPlates },
  antonioWest: { matches: isAntonioWest, plates: antonioWestPlates },
  nuecesEast: { matches: isNuecesEast, plates: nuecesEastPlates },
  rioVillas: { matches: isRioVilla, plates: rioVillaPlates },
  westNinthNorth: { matches:isWestNinthNorth, plates:westNinthNorthPlates },
  westSixthHillWest: { matches:isWestSixthHillWest, plates:westSixthHillWestPlates },
  westSixthHillEast: { matches:isWestSixthHillEast, plates:westSixthHillEastPlates },
  westSeventhHillNorth: { matches:isWestSeventhHillNorth, plates:westSeventhHillNorthPlates },
  westEighthNorth: { matches:isWestEighthNorth, plates:westEighthNorthPlates },
  westSeventhHillSouth: { matches:isWestSeventhHillSouth, plates:westSeventhHillSouthPlates },
  westEighthSouth: { matches:isWestEighthSouth, plates:westEighthSouthPlates },
  westNinthSouth: { matches:isWestNinthSouth, plates:westNinthSouthPlates },
  ninthNorth: { matches:isNinthNorth, plates:ninthNorthPlates },
  ninthSouth: { matches:isNinthSouth, plates:ninthSouthPlates },
  sampsonHouse: { matches:isSampsonHouse, plates:sampsonHousePlates },
  regency: { matches:isRegency, plates:regencyPlates },
  westTenthSouth: { matches: isWestTenthSouth, plates: westTenthSouthPlates },
  westTenthNorth: { matches: isWestTenthNorth, plates: westTenthNorthPlates },
  pease: { matches: isPeaseCampus, plates: peaseCampusPlates },
  rioNorth: { matches: isRioNorth, plates: rioNorthPlates },
  granger: { matches: isGranger, plates: grangerPlates },
  lavacaOffice: { matches: isLavacaOffice, plates: lavacaOfficePlates },
  nueces: { matches: isNueces, plates: nuecesPlates },
  rio: { matches: isRio, plates: rioPlates },
  stack: { matches: (id: string) => id === guadStack, plates: stackPlates },
  westNinth: { matches: isWestNinth, plates: westNinthPlates },
  bremond: { matches: isBremond, plates: bremondPlates },
  guadalupeEast: { matches: isGuadalupeEast, plates: guadalupeEastPlates },
  guadalupeMid: { matches: isGuadalupeMid, plates: guadalupeMidPlates },
  guadalupeSixth: { matches: isGuadalupeSixth, plates: guadalupeSixthPlates },
  guadalupeEighth: { matches: isGuadalupeEighth, plates: guadalupeEighthPlates },
  guadalupeTenth: { matches: isGuadalupeTenth, plates: guadalupeTenthPlates },
  jacintoSecond: { matches: isJacintoSecond, plates: jacintoSecondPlates, jacintoSecondHeight },
  jacintoFourth: { matches: isJacintoFourth, plates: jacintoFourthPlates, jacintoFourthHeight },
  jacintoSixth: { matches: isJacintoSixth, plates: jacintoSixthPlates },
  jacintoEighth: { matches: isJacintoEighth, plates: jacintoEighthPlates },
  jacintoTenth: { matches: isJacintoTenth, plates: jacintoTenthPlates },
  seaholmWest: { matches: isSeaholmWest, plates: seaholmWestPlates },
  westSixth: { matches: isWestSixth, plates: westSixthPlates },
  secondTowers: { matches: isSecondTower, plates: secondTowerPlates },
  jacintoWaterfront: { matches: isJacintoWaterfront, plates: jacintoWaterfrontPlates },
  uptown: { matches: isUptown, plates: uptownPlates },
  eastAvenue: { matches: isStrip, plates: uptownPlates },
}
export type StreetSheet = keyof typeof sheets
const keys = Object.keys(sheets) as StreetSheet[]
const byId = new Map<string, StreetSheet | undefined>()
export function streetSheet(id: string) {
  if (!byId.has(id))
    byId.set(
      id,
      keys.find((key) => sheets[key].matches(id))
    )
  return byId.get(id)
}
export function streetPlan(id: string) {
  const key = streetSheet(id)
  return key && sheets[key].plates
}

// Retain the original order for probe rows, saves and comparisons to the
// 2023 map. A removed building has zero height and an empty plate list.
export function updateStreetHeights(world: World) {
  readRoofs(world.buildings)
  const all = standing(world)
  let changed = all !== world.buildings
  const buildings = all.map((was) => {
    const b = current(was)
    if (b !== was) {
      changed = true
      return b
    }
    const h = b.id === '677951' ? 0 : jacintoSecondHeight(b.id) ?? jacintoFourthHeight(b.id) ?? raineyTowerHeight(b.id) ?? waterlooBlockHeight(b.id)
    if (h === undefined || h === b.h) return b
    changed = true
    return { ...b, h }
  })
  return changed ? { ...world, buildings } : world
}
