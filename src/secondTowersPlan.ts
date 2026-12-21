import type { Building, Point } from './world'
import type { Plates } from './lavacaDetails'
import { poly, quarter, rect } from './westKit'

// The blocks from Guadalupe to Shoal Creek, West Fifth to César Chávez.
// Roof levels are 2017 USGS returns unless a building is newer, in metres
// above the lake. See docs/second-towers.md.
export const condos = '733827',
  republic = 'osm-1120921408',
  folded = '715486',
  proper = '716408',
  northshore = '699103',
  amli = '652898',
  labs = '592780',
  federal = '484690',
  dance = '530133',
  stateDeck = '505683',
  rhode = '633533'

// Rounded prows at both ends of the long condominium floor.
export const condoTower = poly(
  [-646, 1086.6],
  [-644.2, 1089.4],
  [-638.4, 1090.4],
  [-631, 1090.6],
  [-624.4, 1089.8],
  [-621, 1086.6],
  [-620.8, 1052],
  ...quarter(-633.4, 1052, 12.6, 21, 12, 168, 9),
  [-646, 1052]
)
export const condo = {
  podium: 39.8,
  wing: rect(-646, 1012.7, -620.6, 1056),
  wingTop: 66.5,
  roof: 155.6,
  lantern: 172,
  spire: 184.4,
}

export const shore = {
  low: 17.6,
  garage: rect(-594, 1250, -544, 1299),
  garageTop: 33.6,
  west: rect(-597.6, 1226.6, -543.6, 1249.4),
  westTop: 53.4,
  south: rect(-543.2, 1284.8, -519.8, 1299.6),
  southTop: 53.1,
  middle: rect(-543.2, 1269, -519.2, 1284.8),
  middleTop: 97.2,
  tower: rect(-543.2, 1227.8, -518.9, 1269),
  towerTop: 134.2,
  terrace: rect(-544.4, 1300.4, -519.6, 1311),
  terraceTop: 26.2,
}

export const folds = {
  podium: 31.4,
  tower: poly([-594.4, 1202], [-574, 1200.2], [-553, 1202.4], [-534.4, 1200.6], [-534.4, 1176.4], [-594.4, 1176.4]),
  towerTop: 134.4,
  north: poly([-576, 1176.4], [-534.4, 1176.4], [-534.4, 1166], [-553, 1167.2], [-576, 1165.6]),
  northTop: 127.2,
  west: poly([-594.4, 1176.4], [-576, 1176.4], [-576, 1165.8], [-594.4, 1165.6]),
  westTop: 116.8,
  east: poly([-534.4, 1201], [-513, 1201.2], [-514.4, 1185], [-513.8, 1168.8], [-534.4, 1168.4]),
  eastTop: 121.8,
}

export const hotel = {
  lobby: 18.6,
  screen: rect(-670.2, 1164, -618, 1203.6),
  screenTop: 27.4,
  middle: poly([-668.6, 1194], [-662, 1201.6], [-641, 1202.4], [-641, 1165], [-668.6, 1165]),
  middleTop: 47.6,
  tower: poly([-656, 1186], [-647, 1189.6], [-636, 1194.6], [-628, 1202.4], [-618.8, 1202.4], [-618.8, 1165], [-656, 1165]),
  towerTop: 124.2,
  crown: poly([-653, 1184], [-636, 1192], [-628, 1200.6], [-618.8, 1200.6], [-618.8, 1165], [-653, 1165]),
  crownTop: 133.2,
}

const soft = (u: number, v: number, U: number, V: number, r: number) =>
  poly(
    ...quarter(u + r, V - r, r, r, 180, 270, 4),
    ...quarter(U - r, V - r, r, r, 270, 360, 4),
    ...quarter(U - r, v + r, r, r, 0, 90, 4),
    ...quarter(u + r, v + r, r, r, 90, 180, 4)
  )
export const square = {
  plaza: 23.4,
  garage: rect(-484.6, 1040, -412, 1092.4),
  garageTop: 63.6,
  office: soft(-484, 1040.6, -413.4, 1091.8, 7),
  officeTop: 150.4,
  upper: soft(-481, 1043.4, -417.6, 1089.4, 8),
  upperTop: 205.2,
  crown: soft(-476, 1048, -423, 1085.4, 9),
  crownTop: 229.4,
}

export const second = {
  shops: 26,
  tower: rect(-484.2, 1121.8, -403.4, 1147.2),
  towerTop: 75.4,
  corner: rect(-484.2, 1121.8, -459, 1133.6),
  cornerTop: 79.4,
  court: rect(-485, 1147.2, -403.4, 1161.4),
  courtTop: 29.6,
  club: rect(-463.4, 1161.4, -424.6, 1177),
  clubTop: 34.8,
}

export const lab = {
  wall: 31.9,
  attic: poly(
    [-482.6, 1309],
    [-460.4, 1309],
    [-460.4, 1290.4],
    [-427, 1290.4],
    [-427, 1309],
    [-404.6, 1309],
    [-404.6, 1262],
    [-417.6, 1262],
    [-417.6, 1229.6],
    [-482.6, 1229.6]
  ),
  atticTop: 36.4,
  frame: rect(-462.6, 1267, -427.2, 1276.4),
  frameTop: 41.2,
}

export const court = {
  body: 50.4,
  high: rect(-572.2, 930.6, -530.4, 970.6),
  highTop: 55,
  crown: rect(-556, 925.8, -532.6, 957),
  crownTop: 58,
  slot: 41.1,
}

export const dances = { body: 21.4, high: rect(-574.6, 1129, -534.2, 1142), highTop: 23 }
export const garage = {
  low: 25.4,
  west: rect(-594.8, 1011.2, -555.2, 1093.4),
  westTop: 27.2,
  stair: rect(-535.4, 1067, -516, 1093.6),
  stairTop: 33.6,
  tank: rect(-528.4, 1069, -517.8, 1092.6),
  tankTop: 42.8,
}

const tower = (b: Building, low: number, ...upper: [Point[], number, number][]): Plates => [[b.p, null, low], ...upper]
const plans: Record<string, (b: Building) => Plates> = {
  [condos]: (b) =>
    tower(b, condo.podium, [condo.wing, condo.podium, condo.wingTop], [condoTower, condo.podium, condo.roof], [
      rect(-641, 1050, -634.6, 1062.4),
      condo.roof,
      160,
    ], [rect(-636.4, 1084.8, -632.6, 1088.6), condo.roof, condo.lantern]),
  [northshore]: (b) =>
    tower(
      b,
      shore.low,
      [shore.garage, shore.low, shore.garageTop],
      [shore.west, shore.low, shore.westTop],
      [shore.terrace, shore.low, shore.terraceTop],
      [shore.south, shore.low, shore.southTop],
      [shore.middle, shore.low, shore.middleTop],
      [shore.tower, shore.low, shore.towerTop]
    ),
  [folded]: (b) =>
    tower(
      b,
      folds.podium,
      [folds.tower, folds.podium, folds.towerTop],
      [folds.north, folds.podium, folds.northTop],
      [folds.west, folds.podium, folds.westTop],
      [folds.east, folds.podium, folds.eastTop]
    ),
  [proper]: (b) =>
    tower(
      b,
      hotel.lobby,
      [hotel.screen, hotel.lobby, hotel.screenTop],
      [hotel.middle, hotel.screenTop, hotel.middleTop],
      [hotel.tower, hotel.screenTop, hotel.towerTop],
      [hotel.crown, hotel.towerTop, hotel.crownTop]
    ),
  [republic]: (b) =>
    tower(
      b,
      square.plaza,
      [square.garage, square.plaza, square.garageTop],
      [square.office, square.garageTop, square.officeTop],
      [square.upper, square.officeTop, square.upperTop],
      [square.crown, square.upperTop, square.crownTop]
    ),
  [amli]: (b) =>
    tower(
      b,
      second.shops,
      [second.court, second.shops, second.courtTop],
      [second.club, second.shops, second.clubTop],
      [second.tower, second.shops, second.towerTop],
      [second.corner, second.towerTop, second.cornerTop]
    ),
  [labs]: (b) => tower(b, lab.wall, [lab.attic, lab.wall, lab.atticTop], [lab.frame, lab.atticTop, lab.frameTop]),
  [federal]: (b) =>
    tower(b, court.body, [court.high, court.body, court.highTop], [court.crown, court.highTop, court.crownTop]),
  [dance]: (b) => tower(b, dances.body, [dances.high, dances.body, dances.highTop]),
  [stateDeck]: (b) =>
    tower(b, garage.low, [garage.west, garage.low, garage.westTop], [garage.stair, garage.low, garage.stairTop], [
      garage.tank,
      garage.stairTop,
      garage.tankTop,
    ]),
  [rhode]: (b) => tower(b, 24.5),
}
export const isSecondTower = (id: string) => id in plans
export function secondTowerPlates(b: Building): Plates {
  return plans[b.id]?.(b) ?? []
}
