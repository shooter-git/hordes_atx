import type { Building } from './world'
import type { Plates } from './lavacaDetails'
import { poly, rect, stack } from './westKit'

// West Fifth and Sixth from Guadalupe to Lamar, and the market blocks round
// Sixth and Lamar. Roof levels are 2017 USGS returns in metres above the lake
// unless a building is newer. See docs/west-sixth.md.
export const market = '57623',
  creekWalk = '124303',
  creekTerrace = '262730',
  chips = '1329363',
  beerGarden = '714215',
  bars = '1328995',
  bankPlaza = '653654',
  corner = '506704',
  drivethru = '663192',
  limestoneBank = '623802',
  smallBank = '570989',
  fifthWest = '1329364',
  lofts = '60013',
  agency = '393205',
  bookshop = '222489',
  musicHall = '716877',
  gable = '591931',
  rioFlats = '1329590',
  marketShops = '423650',
  commons = '253195',
  postOffice = '504334'

export const store = {
  low: 23.2,
  garden: poly([-1117, 864], [-1099, 865.6], [-1081, 870], [-1056, 874], [-1052, 855.4], [-1079.4, 852.4], [-1077, 811.6], [-1104.6, 808.4], [-1113, 822]),
  gardenTop: 26.4,
  office: poly(
    [-1078.6, 850.6],
    [-1047.4, 853.8],
    [-1040.4, 794],
    [-1051.6, 784.6],
    [-1051, 782],
    [-1099.6, 777],
    [-1103.6, 805.8],
    [-1076.4, 809.4]
  ),
  officeTop: 48.6,
  core: rect(-1062, 789, -1052.6, 812),
  coreTop: 52.8,
}
export const walk = {
  low: 16.4,
  shaft: poly([-1021.6, 828.4], [-996.2, 831], [-984, 821], [-981.4, 805], [-975.4, 804], [-972.6, 780.2], [-1015.2, 770.2]),
  shaftTop: 74.4,
  core: rect(-1008, 786, -990, 806),
  coreTop: 79,
}
export const terrace = { low: 16.4, upper: 35.4 }
export const chip = {
  low: 29.5,
  north: poly([-867.6, 695.4], [-850.8, 698.4], [-834.6, 699], [-834.4, 660.2], [-837.9, 655], [-837.9, 629], [-867.6, 628.6]),
  northTop: 39.7,
  south: poly([-874.4, 759], [-836, 763], [-836, 706.6], [-868, 706.6]),
  southTop: 38.1,
}
export const barn = {
  low: 17.6,
  house: poly([-753, 757.8], [-733.4, 757.8], [-733.4, 727.6], [-748.8, 727.6], [-753, 728]),
  houseTop: 22.6,
}
export const bar = {
  low: 17.2,
  middle: rect(-794, 740, -768.8, 765),
  middleTop: 22.4,
  east: rect(-768.8, 727, -753.9, 765.2),
  eastTop: 24.8,
}
export const ibc = {
  low: 33.4,
  tower: poly([-592.6, 869.6], [-588, 873.4], [-527.6, 875.4], [-527.6, 842], [-583.8, 842], [-583.8, 854], [-587.4, 855]),
  towerTop: 65.2,
  crown: rect(-583.8, 842, -527.6, 863),
  crownTop: 68.4,
  step: rect(-527.6, 845, -514.4, 875.4),
  stepTop: 45.6,
}
export const residence = {
  low: 27.6,
  // OSM massing, thirty-nine floors and 140 m.
  tower: poly([-813, 875], [-804.4, 875], [-775, 840.8], [-775, 836], [-812.8, 835.4]),
  towerTop: 152,
}
export const loft = {
  low: 17,
  wing: rect(-901.8, 839.2, -845, 851.8),
  wingTop: 27.2,
  tower: poly([-909, 872], [-901.4, 875.4], [-845, 875], [-837.2, 872.6], [-837.2, 846], [-844, 845.6], [-844, 852], [-901.8, 852], [-907, 859.8]),
  towerTop: 62,
}
export const agencyLevels = { low: 22.6, north: rect(-1045.4, 638.4, -1009.6, 688), northTop: 27.2 }
export const reading = {
  low: 26.6,
  north: rect(-1098.4, 660.4, -1072.8, 681.6),
  northTop: 29.8,
  stair: poly([-1099.6, 704.6], [-1075.4, 707], [-1073.2, 686], [-1098, 683]),
  stairTop: 33.2,
}
export const rio = { top: 27.6 }
export const shops = {
  low: 20.4,
  west: poly([-1331, 931.6], [-1283, 936.6], [-1270.6, 932], [-1270, 895.6], [-1329.4, 890]),
  westTop: 32.6,
  east: rect(-1266.4, 902.4, -1219, 931),
  eastTop: 34.4,
}
export const post = { low: 21.6, block: rect(-482.6, 798.6, -447.6, 826.6), blockTop: 26.7 }

const plans: Record<string, (b: Building) => Plates> = {
  [market]: (b) =>
    stack(b, store.low, [store.garden, store.low, store.gardenTop], [store.office, store.low, store.officeTop], [
      store.core,
      store.officeTop,
      store.coreTop,
    ]),
  [creekWalk]: (b) => stack(b, walk.low, [walk.shaft, walk.low, walk.shaftTop], [walk.core, walk.shaftTop, walk.coreTop]),
  [creekTerrace]: (b) => stack(b, terrace.upper),
  [chips]: (b) => stack(b, chip.low, [chip.north, chip.low, chip.northTop], [chip.south, chip.low, chip.southTop]),
  [beerGarden]: (b) => stack(b, barn.low, [barn.house, barn.low, barn.houseTop]),
  [bars]: (b) => stack(b, bar.low, [bar.middle, bar.low, bar.middleTop], [bar.east, bar.low, bar.eastTop]),
  [bankPlaza]: (b) =>
    stack(b, ibc.low, [ibc.step, ibc.low, ibc.stepTop], [ibc.tower, ibc.low, ibc.towerTop], [ibc.crown, ibc.towerTop, ibc.crownTop]),
  [corner]: (b) => stack(b, 23.6),
  [drivethru]: (b) => stack(b, 22.9),
  [limestoneBank]: (b) => stack(b, 34.4),
  [smallBank]: (b) => stack(b, 28.4),
  [fifthWest]: (b) => stack(b, residence.low, [residence.tower, residence.low, residence.towerTop]),
  [lofts]: (b) => stack(b, loft.low, [loft.wing, loft.low, loft.wingTop], [loft.tower, loft.low, loft.towerTop]),
  [agency]: (b) => stack(b, agencyLevels.low, [agencyLevels.north, agencyLevels.low, agencyLevels.northTop]),
  [bookshop]: (b) =>
    stack(b, reading.low, [reading.north, reading.low, reading.northTop], [reading.stair, reading.low, reading.stairTop]),
  [musicHall]: (b) => stack(b, 16.1),
  [gable]: (b) => stack(b, 17.1),
  [rioFlats]: (b) => stack(b, rio.top),
  [marketShops]: (b) => stack(b, shops.low, [shops.west, shops.low, shops.westTop], [shops.east, shops.low, shops.eastTop]),
  [commons]: (b) => stack(b, 29.4),
  [postOffice]: (b) => stack(b, post.low, [post.block, post.low, post.blockTop]),
}
export const isWestSixth = (id: string) => id in plans
export function westSixthPlates(b: Building): Plates {
  return plans[b.id]?.(b) ?? []
}
