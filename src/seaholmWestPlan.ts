import type { Building, Point } from './world'
import type { Plates } from './lavacaDetails'
import { poly, rect, stack } from './westKit'

// The old power plant, the Central Library and the blocks round them, from
// West Avenue to Lamar. Roof levels are 2017 USGS returns in metres above the
// lake unless a building is newer. See docs/seaholm-west.md.
export const plant = '418490',
  library = '394012',
  grocer = '216451',
  cooling = '217159',
  parkTower = '125426',
  bowie = '187309',
  westAvenue = '392971',
  parkPlaza = '274061',
  bowieGarage = '334134'

export const power = {
  low: 16.5,
  hall: poly([-927.9, 1242.4], [-844.5, 1242.4], [-843.7, 1220.6], [-927.4, 1220.6]),
  hallTop: 26.7,
  south: poly([-928.1, 1250.5], [-844.6, 1251.5], [-844.5, 1242.4], [-927.9, 1242.4]),
  southTop: 21.4,
  north: poly([-927.4, 1220.6], [-850.1, 1220.6], [-850, 1211.6], [-909.9, 1211], [-909.9, 1212.6], [-927.1, 1212.6]),
  northTop: 21.6,
  boiler: poly([-922.2, 1212.2], [-910, 1212.2], [-909.8, 1193.2], [-922, 1193]),
  boilerTop: 26.5,
  frameTop: 33.4,
  // Stack centres and tops.
  stacks: [
    [-917.2, 1186, 49.2],
    [-902, 1190.5, 48.8],
    [-886.4, 1190.5, 49],
    [-871, 1190.5, 48.8],
    [-856, 1190.5, 48.8],
  ] as [number, number, number][],
}

export const books = {
  low: 26.9,
  main: poly(
    [-823.7, 1302.3],
    [-781, 1298.8],
    [-781, 1273],
    [-764.9, 1268.7],
    [-762.1, 1260.4],
    [-756.6, 1262.1],
    [-752.4, 1250.3],
    [-751.2, 1250.8],
    [-747.6, 1238.6],
    [-749.5, 1237.9],
    [-749, 1236.5],
    [-768.8, 1229.9],
    [-823.3, 1229.7]
  ),
  mainTop: 37.4,
  garden: poly([-781, 1296.6], [-758.4, 1296.6], [-757.6, 1279], [-762.2, 1277], [-764.6, 1273], [-781, 1273]),
  gardenTop: 33,
  roof: poly(
    [-826.4, 1305.4],
    [-779, 1301.4],
    [-779, 1275.4],
    [-762.6, 1271],
    [-757, 1265.4],
    [-746, 1252.8],
    [-742.6, 1234.4],
    [-768.4, 1225.8],
    [-826.2, 1225.6]
  ),
  roofTop: 38.6,
}

export const grocery = { top: 22.5 }
export const chiller = { top: 26.4 }

export const park = {
  low: 17,
  slab: poly(
    [-1104.6, 1194.3],
    [-1092, 1193.4],
    [-1083.6, 1190.8],
    [-1072, 1182],
    [-1061, 1172],
    [-1053.5, 1161],
    [-1047, 1149],
    [-1042.8, 1140],
    [-1053.8, 1123.4],
    [-1076.6, 1149.4],
    [-1088.4, 1163.2],
    [-1098, 1174.6],
    [-1102.2, 1181]
  ),
  slabTop: 65.4,
  core: poly([-1066.4, 1146], [-1058, 1148.6], [-1053.4, 1136], [-1061.4, 1132.8]),
  coreTop: 69.8,
}

export const bow = {
  low: 29,
  terrace: poly([-1008, 962.6], [-977.4, 962.6], [-984.6, 945], [-1008, 942]),
  terraceTop: 45.6,
  porch: poly([-1033.8, 941], [-989, 941], [-993.4, 939], [-997.4, 936.8], [-1032.6, 933]),
  porchTop: 33.8,
  north: poly([-1036.8, 962.6], [-1008, 962.6], [-1008, 942], [-1033.9, 941]),
  northTop: 113.4,
  tower: poly([-1039, 981.2], [-1008.1, 983.9], [-1008.3, 985.6], [-976, 988.6], [-970.6, 987], [-972.6, 981], [-977.4, 962.6], [-1036.8, 962.6]),
  towerTop: 133.8,
  core: rect(-1024, 963.4, -1010, 974),
  coreTop: 141,
}

export const flats = {
  low: 23,
  west: poly([-1045.8, 1043.6], [-976.2, 1050.6], [-971.2, 1028.4], [-974.4, 1001.2], [-1031.2, 991.4], [-1040, 990.6]),
  westTop: 28.9,
  east: poly([-858, 1065], [-856.3, 1066.6], [-837, 1068.8], [-836.7, 1030], [-836.7, 1006], [-858, 1009.6]),
  eastTop: 27.4,
}

// Five floors of flats round a planted court, with an open parking deck behind
// them and a pool terrace in the corner by the lake: 2017 returns, and the
// aerial of January 2025. In life the court goes down to the ground; here it
// stops at the podium, because the garage below can be walked.
export const plaza = {
  low: 24.6,
  bars: [
    [-1433.5, 673.6], [-1448.7, 671.1], [-1458.4, 698.5], [-1468.9, 728.4], [-1482.6, 767.6], [-1453.2, 785.9], [-1447.2, 790.5], [-1443.6, 790.2],
    [-1407, 767.7], [-1350.3, 733.1], [-1362.4, 717.1], [-1372.4, 725.2], [-1377.5, 735], [-1388, 741], [-1397, 742.5], [-1406, 735], [-1412, 730], [-1417, 725],
    [-1427, 720], [-1432, 715], [-1443, 709.5],
  ] as Point[],
  barsTop: 32.5,
  court: [[-1448, 727.5], [-1448, 738], [-1452, 744], [-1452, 751], [-1442, 761], [-1438, 762], [-1421, 752], [-1412.5, 747], [-1413, 743.5], [-1427, 735], [-1438, 727.5]] as Point[],
  terrace: [[-1464, 760], [-1471, 770], [-1455, 780.5], [-1449, 773.5], [-1446.5, 767], [-1450.5, 760]] as Point[],
  terraceTop: 28.8,
}
/** One ring for the even-odd test: the way to a hole and back cancels itself out. */
const pierced = (p: Point[], ...holes: Point[][]): Point[] => [...p, ...holes.flatMap((h) => [p[0], ...h, h[0]])]

export const deckLevels = { low: 26.8, core: rect(-895, 919.4, -887.6, 928.8), coreTop: 30.6 }

const plans: Record<string, (b: Building) => Plates> = {
  [plant]: (b) =>
    stack(
      b,
      power.low,
      [power.hall, power.low, power.hallTop],
      [power.south, power.low, power.southTop],
      [power.north, power.low, power.northTop],
      [power.boiler, power.low, power.boilerTop]
    ),
  [library]: (b) => stack(b, books.low, [books.garden, books.low, books.gardenTop], [books.main, books.low, books.mainTop]),
  [grocer]: (b) => stack(b, grocery.top),
  [cooling]: (b) => stack(b, chiller.top),
  [parkTower]: (b) => stack(b, park.low, [park.slab, park.low, park.slabTop], [park.core, park.slabTop, park.coreTop]),
  [bowie]: (b) =>
    stack(
      b,
      bow.low,
      [bow.porch, bow.low, bow.porchTop],
      [bow.terrace, bow.low, bow.terraceTop],
      [bow.north, bow.low, bow.northTop],
      [bow.tower, bow.low, bow.towerTop],
      [bow.core, bow.towerTop, bow.coreTop]
    ),
  [westAvenue]: (b) => stack(b, flats.low, [flats.west, flats.low, flats.westTop], [flats.east, flats.low, flats.eastTop]),
  [parkPlaza]: (b) => stack(b, plaza.low, [pierced(plaza.bars, plaza.court, plaza.terrace), plaza.low, plaza.barsTop], [plaza.terrace, plaza.low, plaza.terraceTop]),
  [bowieGarage]: (b) => stack(b, deckLevels.low, [deckLevels.core, deckLevels.low, deckLevels.coreTop]),
}
export const isSeaholmWest = (id: string) => id in plans
export function seaholmWestPlates(b: Building): Plates {
  return plans[b.id]?.(b) ?? []
}
