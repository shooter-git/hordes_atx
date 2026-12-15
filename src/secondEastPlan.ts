import { avenue } from './avenuePlan'
import type { Building, Point } from './world'

export type SecondPlate = [Point[], number | null, number]
export const hotelId = '655110',
  galleryId = '677863',
  smokehouseId = '715379'
export const isSecondEast = (id: string) => id === hotelId || id === galleryId || id === smokehouseId

function plate(p: Point[], base: number | null, top: number): SecondPlate {
  return [p.map(([u, v]) => avenue(u, v)), base, top]
}
function rect(u: number, v: number, U: number, V: number, low: number | null, top: number): SecondPlate {
  return plate(
    [
      [u, v],
      [u, V],
      [U, V],
      [U, v],
    ],
    low,
    top
  )
}

// Street walls are inside the overhanging City polygons. The diagonal
// corner is the older gallery's street entrance.
// Class 6 returns locate a raised party wall before the lower roof.
const partyLine = 1130.21
export const gallery = plate(
  [
    [-16.38, 1122.94],
    [-18.75, 1125.12],
    [-18.75, partyLine],
    [10.18, partyLine],
    [10.18, 1122.94],
  ],
  null,
  24.11
)
export const smokehouse = rect(-18.75, partyLine, 7.97, 1146.5, null, 23.1)
export const coping = rect(-18.71, partyLine, 7.97, 1130.55, 23.1, 24.34)
export const smokeHood = rect(1.12, 1138.99, 5.62, 1145.33, 23.1, 24.51)

// The two rear covers step down into the court behind the restaurant.
// Their soffits leave the entire area below them clear.
export const patioWest = rect(7.97, 1139.6, 12.24, 1146.19, 22.01, 22.39)
export const patioEast = rect(12.24, 1139.12, 27.86, 1146.19, 17.6, 19.32)

export const arrival = { west: -2, east: 61.25, lobby: 1204.2, soffit: 19.75 }
export const facadePosts = [7.1, 14.32, 21.54, 28.76, 35.98, 43.2, 50.42]
export const westEdge = -19.25
export const poolDeckY = 40.71
export const roofPeak = 138.5
// The apron under the lower floors is a through drive. Separate the
// overhanging rectangular volume and the lighter canopy beyond it.
export const hotel = {
  floor: rect(westEdge, 1146.5, 61.25, 1204.2, null, poolDeckY),
  corner: rect(westEdge, 1204.2, -2, 1209.2, null, poolDeckY),
  lobby: rect(-2, 1204.2, 61.25, 1211.94, arrival.soffit, poolDeckY),
  edge: rect(westEdge, 1209.2, -2, 1211.94, 24.93, poolDeckY),
  canopy: plate(
    [
      [4.92, 1211.94],
      [4.84, 1216.45],
      [50.75, 1216.85],
      [50.82, 1211.94],
    ],
    21.8,
    22.81
  ),
  east: rect(61.25, 1129.81, 84.22, 1211.94, null, poolDeckY),
  north: rect(35.7, 1123.27, 61.25, 1146.5, null, poolDeckY),
  tip: rect(61.25, 1123.27, 74.81, 1129.81, null, poolDeckY),
}
// The south edge of the short wing meets the lower service
// roof where the flight drops from 93.6 to 48–52 metres.
export const upperHotel = {
  low: plate(
    [
      [35.7, 1123.27],
      [35.7, 1143.68],
      [63.66, 1143.68],
      [63.66, 1129.81],
      [74.81, 1129.81],
      [74.81, 1123.27],
    ],
    poolDeckY,
    91.7
  ),
  high: rect(63.66, 1129.81, 84.22, 1211.94, poolDeckY, 127.4),
  crown: rect(63.66, 1133.33, 78.7, 1203.89, 127.4, 137.73),
  spine: rect(63.72, 1144.76, 64.17, 1194.76, 137.73, roofPeak),
  blade: rect(61.25, 1133.33, 63.66, 1143.84, 91.7, 138.07),
  westHall: rect(-7.15, 1152.01, 18.16, 1198.38, poolDeckY, 46.36),
  eastHall: rect(18.16, 1152.01, 63.66, 1202.31, poolDeckY, 46.92),
  stub: rect(35.7, 1143.68, 44.36, 1152.01, poolDeckY, 51.62),
  link: rect(44.36, 1143.68, 63.66, 1152.01, poolDeckY, 47.07),
  lift: rect(-2.1, 1202.78, 9.71, 1207.32, poolDeckY, 44.89),
}
export const hotelColumns = facadePosts.map((t) =>
  rect(t - 0.585, 1204.2, t + 0.585, 1205.99, null, arrival.soffit)
)
export const gardenBoxes = [
  [1184.84, 1.831],
  [1193.07, 2.345],
  [1201.91, 1.921],
]
const planters = gardenBoxes.map(([v, w]) =>
  rect(westEdge - 1.034, v - w * 0.5, westEdge, v + w * 0.5, null, 14.135)
)
const hotelPlates = [...planters, ...Object.values(hotel), ...Object.values(upperHotel), ...hotelColumns]
export function secondEastPlates(b: Building): SecondPlate[] {
  if (b.id === galleryId) return [gallery]
  if (b.id === smokehouseId) return [smokehouse, coping, smokeHood, patioWest, patioEast]
  return b.id === hotelId ? hotelPlates : []
}
