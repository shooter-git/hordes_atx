import { civilCourts } from './civilCourts'
import { policeHq } from './policeHq'
import { westSixth, westSixthDisplays } from './westSixth'
import { seaholmWest, seaholmWestDisplays } from './seaholmWest'
import { secondTowers, secondTowerDisplays } from './secondTowers'
import { pavilionExterior } from './shores'
import { southDisplays, southExterior } from './southHouses'
import { soco, socoDisplays } from './soco'
import {westSixthHillWest} from './westSixthHillWest'
import {westSixthHillEast} from './westSixthHillEast'
import {westSeventhHillNorth} from './westSeventhHillNorth'
import {westEighthNorth} from './westEighthNorth'
import {westSeventhHillSouth} from './westSeventhHillSouth'
import {westEighthSouth} from './westEighthSouth'
import {westNinthSouth} from './westNinthSouth'
import {westNinthNorth} from './westNinthNorth'
import {ninthNorth} from './ninthNorth'
import {ninthSouth} from './ninthSouth'
import {sampsonHouse} from './sampsonHouse'
import {regency} from './regency'
import { conventionHotelDisplays, conventionHotelExterior } from './conventionHotels'
import { redRiverDisplays, redRiverExterior } from './redRiver'
import { eastSixthDisplays, eastSixthExterior } from './eastSixth'
import { waterlooBlockDisplays, waterlooBlockExterior } from './waterlooBlocks'
import { waterlooExterior } from './waterloo'
import { raineyRowDisplays, raineyRowExterior } from './raineyRow'
import { raineyTowerDisplays, raineyTowerExterior } from './raineyTowers'
import { westTenthNorth } from './westTenthNorth'
import { westTenthSouth } from './westTenthSouth'
import { peaseCampus } from './peaseCampus'
import { earle } from './earle'
import { guadalupeWest } from './guadalupeWest'
import { antonioWest } from './antonioWest'
import { nuecesEast } from './nuecesEast'
import { rioVillas } from './rioVillas'
import { rioNorth } from './rioNorth'
import { granger } from './granger'
import { lavacaOffice } from './lavacaOffice'
import { nuecesDisplays, nuecesExterior } from './nueces'
import { rioDisplays, rioExterior } from './rio'
import { stackDisplays, stackExterior } from './guadStack'
import { westNinthExterior, westNinthDisplays } from './westNinth'
import { bremondExterior, bremondDisplays } from './bremond'
import { guadalupeEastDisplays, guadalupeEastExterior } from './guadalupeEast'
import { guadalupeMidDisplays, guadalupeMidExterior } from './guadalupeMid'
import { guadalupeSixthDisplays, guadalupeSixthExterior } from './guadalupeSixth'
import { guadalupeEighthDisplays, guadalupeEighthExterior } from './guadalupeEighth'
import { guadalupeTenthDisplays, guadalupeTenthExterior } from './guadalupeTenth'
import { jacintoSecondDisplays, jacintoSecondExterior } from './jacintoSecond'
import { jacintoFourthDisplays, jacintoFourthExterior } from './jacintoFourth'
import { jacintoSixthDisplays, jacintoSixthExterior } from './jacintoSixth'
import { jacintoEighthDisplays, jacintoEighthExterior } from './jacintoEighth'
import { jacintoTenthDisplays, jacintoTenthExterior } from './jacintoTenth'
import { jacintoWaterfrontDisplays, jacintoWaterfrontExterior } from './jacintoWaterfront'
import { uptownDisplays, uptownExterior } from './uptown'
import { streetSheet, type StreetSheet } from './streetSheets'

const models = {
  now: { exterior: uptownExterior, displays: uptownDisplays },
  conventionHotels: { exterior: conventionHotelExterior, displays: conventionHotelDisplays },
  eastSixth: { exterior: eastSixthExterior, displays: eastSixthDisplays },
  redRiver: { exterior: redRiverExterior, displays: redRiverDisplays },
  waterlooBlocks: { exterior: waterlooBlockExterior, displays: waterlooBlockDisplays },
  waterloo: { exterior: waterlooExterior, displays: () => {} },
  raineyRow: { exterior: raineyRowExterior, displays: raineyRowDisplays },
  raineyTowers: { exterior: raineyTowerExterior, displays: raineyTowerDisplays },
  shore: { exterior: pavilionExterior, displays: () => {} },
  south: { exterior: southExterior, displays: southDisplays },
  soco: { exterior: soco, displays: socoDisplays },
  earle: { exterior: earle, displays: () => {} },
  civilCourts: { exterior: civilCourts, displays: () => {} },
  policeHq: { exterior: policeHq, displays: () => {} },
  guadalupeWest: { exterior: guadalupeWest, displays: () => {} },
  antonioWest: { exterior: antonioWest, displays: () => {} },
  nuecesEast: { exterior: nuecesEast, displays: () => {} },
  rioVillas: { exterior: rioVillas, displays: () => {} },
  westNinthNorth: { exterior:westNinthNorth,displays:()=>{} },
  westSixthHillWest: { exterior:westSixthHillWest,displays:()=>{} },
  westSixthHillEast: { exterior:westSixthHillEast,displays:()=>{} },
  westSeventhHillNorth: { exterior:westSeventhHillNorth,displays:()=>{} },
  westEighthNorth: { exterior:westEighthNorth,displays:()=>{} },
  westSeventhHillSouth: { exterior:westSeventhHillSouth,displays:()=>{} },
  westEighthSouth: { exterior:westEighthSouth,displays:()=>{} },
  westNinthSouth: { exterior:westNinthSouth,displays:()=>{} },
  ninthNorth: { exterior:ninthNorth,displays:()=>{} },
  ninthSouth: { exterior:ninthSouth,displays:()=>{} },
  sampsonHouse: { exterior:sampsonHouse,displays:()=>{} },
  regency: { exterior:regency,displays:()=>{} },
  westTenthSouth: { exterior: westTenthSouth, displays: () => {} },
  westTenthNorth: { exterior: westTenthNorth, displays: () => {} },
  pease: { exterior: peaseCampus, displays: () => {} },
  rioNorth: { exterior: rioNorth, displays: () => {} },
  granger: { exterior: granger, displays: () => {} },
  lavacaOffice: { exterior: lavacaOffice, displays: () => {} },
  nueces: { exterior: nuecesExterior, displays: nuecesDisplays },
  rio: { exterior: rioExterior, displays: rioDisplays },
  stack: { exterior: stackExterior, displays: stackDisplays },
  westNinth: { exterior: westNinthExterior, displays: westNinthDisplays },
  bremond: { exterior: bremondExterior, displays: bremondDisplays },
  guadalupeEast: { exterior: guadalupeEastExterior, displays: guadalupeEastDisplays },
  guadalupeMid: { exterior: guadalupeMidExterior, displays: guadalupeMidDisplays },
  guadalupeSixth: { exterior: guadalupeSixthExterior, displays: guadalupeSixthDisplays },
  guadalupeEighth: { exterior: guadalupeEighthExterior, displays: guadalupeEighthDisplays },
  guadalupeTenth: { exterior: guadalupeTenthExterior, displays: guadalupeTenthDisplays },
  jacintoSecond: { exterior: jacintoSecondExterior, displays: jacintoSecondDisplays },
  jacintoFourth: { exterior: jacintoFourthExterior, displays: jacintoFourthDisplays },
  jacintoSixth: { exterior: jacintoSixthExterior, displays: jacintoSixthDisplays },
  jacintoEighth: { exterior: jacintoEighthExterior, displays: jacintoEighthDisplays },
  jacintoTenth: { exterior: jacintoTenthExterior, displays: jacintoTenthDisplays },
  seaholmWest: { exterior: seaholmWest, displays: seaholmWestDisplays },
  westSixth: { exterior: westSixth, displays: westSixthDisplays },
  secondTowers: { exterior: secondTowers, displays: secondTowerDisplays },
  jacintoWaterfront: { exterior: jacintoWaterfrontExterior, displays: jacintoWaterfrontDisplays },
  uptown: { exterior: uptownExterior, displays: uptownDisplays },
  eastAvenue: { exterior: uptownExterior, displays: uptownDisplays },
} satisfies Record<StreetSheet, unknown>
export function streetModel(id: string) {
  const key = streetSheet(id)
  return key && models[key]
}
