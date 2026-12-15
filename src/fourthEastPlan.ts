import districts from './data/districts.json'
import { avenue } from './avenuePlan'
import type { Building, Point } from './world'

export const frostId = '593735'
export const isFourthEast = (id: string) => id === frostId
export type FourthPlate = [Point[], number | null, number]

// Tower coordinates are relative to the four upper tips. Its center is
// almost 21 m from the middle of the combined municipal outline.
const c = Math.cos(0.007),
  s = Math.sin(0.007)
export const frostPoint = (x: number, z: number) => avenue(18.43 + x * c - z * s, 961.79 + x * s + z * c)
export const frostLanding = frostPoint(districts.frost.east, districts.frost.south)
export const frostDeckY = districts.frost.deck
export const frostApex = 174.14
export const frostDoor = avenue(districts.frost.door[0], districts.frost.door[1])

function rect(a: number, b: number, A: number, B: number, lo: number | null, hi: number): FourthPlate {
  return [[avenue(a, b), avenue(a, B), avenue(A, B), avenue(A, b)], lo, hi]
}

// Width changes at observed pier clusters. The three gaps remain open
// under the window head. Steel columns are farther back inside the recess.
export const frostArcade = {
  west: -18.22,
  back: -9.65,
  north: 950.65,
  south: 972.21,
  ceiling: 23.95,
}
export const frostPiers = [
  [949.9, 1.5],
  [956.69, 1.82],
  [965.89, 1.78],
  [973.1, 1.78],
]
export const frostColumns = [956.7, 965.81].map((v) => avenue(-12.91, v))
const piers: FourthPlate[] = frostPiers.map(([v, width]) =>
  rect(frostArcade.west, v - width / 2, -16.83, v + width / 2, null, frostArcade.ceiling)
)
for (const [x, z] of frostColumns) {
  piers.push([
    Array.from({ length: 10 }, (_, k): Point => [
      x + 0.375 * Math.sin((k * Math.PI) / 5),
      z + 0.375 * Math.cos((k * Math.PI) / 5),
    ]),
    null,
    frostArcade.ceiling,
  ])
}

// The city polygon combines the Fifth Street row with the tower and
// parking block. Separate the walls, projected roof and the covered lane.
export const fifthFront = {
  museum: rect(-17.97, 905.55, 31.15, 919.25, null, 30.96),
  phillips: rect(37.4, 905.87, 61, 934.12, null, 26.89),
  hotel: rect(61, 905.96, 74, 934.12, null, 29.49),
  westBar: rect(74, 906.06, 78.5, 930.16, null, 24.71),
  eastBar: rect(78.5, 906.06, 85.65, 930.16, null, 22.3),
  raised: rect(78.5, 910.13, 82.15, 922.63, 22.3, 25.93),
  wing: rect(74, 930.16, 85.65, 934.12, null, 21.49),
}
export const frostBase = {
  shop: rect(-18.06, 919.25, 31.15, 950.65, null, 36.43),
  entry: rect(frostArcade.back, 950.65, 31.15, 972.21, null, 36.43),
  coffee: rect(-18.32, 972.21, 31.15, 989.18, null, 36.43),
  // The canopy crosses the inset curb. The walk continues behind its lip.
  apron: rect(-18.32, 989.18, 31.15, 989.58, 23.95, 36.43),
  southFront: rect(6.06, 989.58, 29.91, 990.78, 23.95, 39.49),
  ledge: rect(6.06, 990.78, 29.91, 991.3, 23.95, 24.27),
  gallery: rect(frostArcade.west, 950.65, frostArcade.back, 972.21, 23.95, 36.43),
  lantern: rect(-19.14, 949.96, -17.16, 973.04, 26.66, 41.95),
  lot: rect(37.4, 934.12, 83.5, 989.8, null, 46.39),
  passage: rect(31.15, 934.12, 37.4, 989.8, 23.95, 48.56),
  platform: [
    [
      avenue(-5.74, 919.25),
      avenue(-5.74, 938.59),
      avenue(-4.41, 938.59),
      avenue(-4.41, 948.35),
      avenue(-9.65, 948.35),
      avenue(-9.65, 974.52),
      avenue(-4.53, 974.52),
      avenue(-4.53, 984.55),
      avenue(6.22, 984.55),
      avenue(6.22, 986.5),
      avenue(31.15, 986.5),
      avenue(31.15, 919.25),
    ],
    36.43,
    48.56,
  ] as FourthPlate,
  tail: rect(28.04, 986.5, 31.15, 989.8, 36.43, 48.56),
}
// Each strip of the garage deck has an east-west axis. The renderer
// interpolates north to south, the lighting bake gets the mean level.
export const garageStrips = [
  [37.4, 60, 934.12, 951, 48.53, 47.03],
  [37.4, 60, 951, 970.5, 47.03, 46.55],
  [37.4, 60, 970.5, 989.8, 48.56, 48.56],
  [60, 68, 934.12, 989.8, 48.56, 48.56],
  [68, 83.5, 934.12, 951.5, 48.56, 48.56],
  [68, 83.5, 951.5, 989.8, 46.52, 47.63],
]
export const garageCaps = [
  rect(60.28, 954.34, 67.72, 970.07, 48.56, 54.01),
  rect(76.14, 934.12, 83.5, 938.96, 48.56, 52.1),
  rect(80.25, 985.08, 83.5, 989.8, 47.42, 50.11),
]

// Coordinates progress anticlockwise in the x,z plane. Start each
// quadrant with the south end of its flat face, then turn the corner.
// Two east setbacks precede the main four-sided reductions.
function shoulder(half: number, corner: number, projection: number, wing = 0) {
  const p: Point[] = []
  for (let j = 0; j < 4; j++) {
    const put = (a: number, b: number) =>
      p.push([frostPoint(a, b), frostPoint(b, -a), frostPoint(-a, -b), frostPoint(-b, a)][j])
    const reach = !j && wing ? 32.48 : projection
    if (!j && wing === 2) {
      put(30.2, 20.41)
      put(30.2, half + 1.04)
    } else put(corner, half + 1.04)
    put(reach, half)
    put(reach, -half)
    if (!j && wing === 2) {
      put(30.2, -half - 1.04)
      put(30.2, -20.41)
      put(corner, -20.41)
    } else put(corner, -half - 1.04)
    put(corner, -corner)
    if (j === 3 && wing === 2) put(20.41, -corner)
  }
  return p
}
export const frostRake = shoulder(12.25, 17.46, 21.22)
export const frostTiers: FourthPlate[] = [
  [shoulder(12.25, 22.91, 24.48, 2), 48.56, 88.33],
  [shoulder(12.25, 22.91, 24.48, 1), 88.33, frostDeckY],
  [shoulder(12.25, 22.91, 24.48), frostDeckY, 112.11],
  [shoulder(12.25, 19.5, 24.48), 112.11, 120.64],
  [shoulder(12.25, 19.5, 22.19), 120.64, 143.51],
]
function square(half: number) {
  return [
    frostPoint(-half, -half),
    frostPoint(-half, half),
    frostPoint(half, half),
    frostPoint(half, -half),
  ]
}
const crown: FourthPlate[] = [
  [shoulder(7.4, 16.96, 18.87), 143.51, 151.89],
  [square(12.58), 151.89, 158.1],
  [square(8.25), 158.1, 165],
  [square(6.14), 165, 170],
  [square(5.24), 170, frostApex],
]
const plates: FourthPlate[] = [
  ...Object.values(fifthFront),
  ...Object.values(frostBase),
  ...piers,
  ...garageStrips.map(([u, U, v, V, a, b]) => rect(u, v, U, V, 46.39, (a + b) / 2)),
  ...garageCaps,
  ...frostTiers,
  ...crown,
]
export function fourthEastPlates(b: Building): FourthPlate[] {
  return isFourthEast(b.id) ? plates : []
}
