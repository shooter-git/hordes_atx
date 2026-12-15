import { avenue } from './avenuePlan'
import type { Building, Point } from './world'

export const thirdEastId = '570352'
export const isThirdEast = (id: string) => id === thirdEastId
export type ThirdPlate = [Point[], number | null, number]

function plate(points: Point[], low: number | null, high: number): ThirdPlate {
  return [points.map(([u, v]) => avenue(u, v)), low, high]
}
function rect(u: number, v: number, U: number, V: number, lo: number | null, hi: number): ThirdPlate {
  return plate(
    [
      [u, v],
      [u, V],
      [U, V],
      [U, v],
    ],
    lo,
    hi
  )
}

// The public fronts and the height changes at the back are independent.
// Keep a step in the east party wall of the McKean-Eilers Building.
export const fronts = {
  corner: rect(-18.45, 1014.35, 30.23, 1028.4, null, 39.85),
  clock: rect(-18.45, 1014.35, -13.51, 1019.32, 39.85, 43.56),
  highWest: rect(-6.66, 1022.05, -1.36, 1028.25, 39.85, 43.49),
  highEast: rect(17.84, 1022.31, 29.95, 1028.27, 39.85, 43.69),
  merchants: rect(-18.45, 1028.4, 9.23, 1042.5, null, 30.84),
  rear: plate(
    [
      [9.23, 1028.4],
      [9.23, 1042.5],
      [16.92, 1042.5],
      [16.92, 1047.64],
      [29.77, 1047.64],
      [29.77, 1028.4],
    ],
    null,
    30.31
  ),
  mid: rect(0.32, 1029.32, 6.4, 1037.4, 30.84, 33.13),
  day: rect(-18.45, 1042.5, 16.92, 1056.4, null, 25.57),
  dayRear: rect(16.92, 1047.64, 29.62, 1056.4, null, 24.29),
  dayCap: rect(8.91, 1050.91, 13.72, 1055.04, 25.57, 28.03),
  swift: rect(-18.45, 1056.4, 29.62, 1064.45, null, 23.34),
  shade: rect(33.08, 1060.53, 42, 1064.45, 19.19, 19.46),
}

const podium = [
  [-18.8, 1064.45],
  [-18.8, 1098],
  [84.1, 1098],
  [84.1, 1064.45],
] as Point[]
export const base301 = plate(podium, null, 23.6)
export const upper301 = rect(-15.71, 1064.52, 81.04, 1095.1, 23.6, 27.65)
export const gable301 = rect(-18.8, 1074.72, 13.54, 1085.4, 23.6, 27.65)
export const atriumCenter = 1080.06
export const ridge301 = 1080.27
export const roof301 = 108

// Classified returns form a pair of orthogonal steps at each corner,
// not diagonal chamfers. The center channels are recessed on both ends.
function tower(level: number, lo: number, hi: number) {
  const rim: Point[] = [
    [10.24, 1071.25],
    [10.24, 1078.12],
    [13.54, 1078.12],
    [13.54, 1082.42],
    [10.24, 1082.42],
    [10.24, 1089.29],
  ]
  const trail: Point[] = [
    [13.54, 1089.29],
    [13.54, 1092.6],
    [16.87, 1092.6],
    [16.87, 1095.58],
  ]
  const left = rim.concat(trail.slice(0, 4 - 2 * level))
  const north = left
    .slice(6)
    .reverse()
    .map(([x, z]): Point => [x, 2 * ridge301 - z])
  // Start at the northernmost step, trace the west bays south, then
  // reflect the same measurements around the long axis of the shaft.
  const west = north.concat(left)
  return plate(
    west.concat(
      west
        .slice()
        .reverse()
        .map(([x, z]): Point => [85.99 - x, z])
    ),
    lo,
    hi
  )
}
export const shaft301 = [tower(0, 27.65, 82.51), tower(1, 82.51, 94.31), tower(2, 94.31, 102.26)]

export const garage301 = {
  main: plate(
    [
      [45.45, 1014.6],
      [45.45, 1064.45],
      [79, 1064.45],
      [79, 1055.9],
      [84.75, 1055.9],
      [84.75, 1014.6],
    ],
    null,
    31.8
  ),
  core: rect(42, 1047.1, 45.45, 1061.78, null, 38.24),
}
// The two slopes rise in opposite directions. Last two numbers are
// surveyed deck heights at the north and south edge of each strip.
export const parking301 = [
  [45.45, 65.2, 1014.6, 1055.9, 34.34, 31.82],
  [65.2, 84.75, 1014.6, 1055.9, 33.35, 34.86],
  [45.45, 79, 1055.9, 1064.45, 31.82, 31.82],
]
const plates: ThirdPlate[] = [
  ...Object.values(fronts),
  base301,
  upper301,
  gable301,
  ...shaft301,
  ...Object.values(garage301),
  ...parking301.map(([u, U, v, V, y, Y]) => rect(u, v, U, V, 31.8, (y + Y) * 0.5)),
]
// Closed stepped sections for the two inclined glass roofs. The visible
// skins interpolate the same slopes without stair steps.
for (let i = 0; i < 4; i++) {
  const r = 5.34 - i * 1.335
  plates.push(
    rect(-18.8, atriumCenter - r, 13.54, atriumCenter + r, 27.65 + i * 1.335, 27.65 + (i + 1) * 1.335)
  )
  const s = 5.74 - i * 1.435
  plates.push(
    rect(13.54, ridge301 - s, 72.45, ridge301 + s, 102.26 + i * 1.435, 102.26 + (i + 1) * 1.435)
  )
}
export function thirdEastPlates(b: Building): ThirdPlate[] {
  return isThirdEast(b.id) ? plates : []
}
