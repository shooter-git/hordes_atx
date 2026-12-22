import type { Building, Point } from './world'
import type { Plates } from './lavacaDetails'
import { siteFrame, solid, inside } from './siteFrame'

// The Civil and Family Courts Facility and the plaza over its garage. The
// frame starts at the southeast corner of the glass on Guadalupe: u runs
// east, v south towards West 17th. Heights are metres above the lake.
// docs/civil-courts.md gives the source or the reasoning for each of them.
export const courtsId = '597128',
  courtsPlaza = '683590'
export const isCivilCourts = (id: string) => id === courtsId || id === courtsPlaza
const site = siteFrame([-228.75, -582.03], 0.3037131600366199)
export const courtsPoint = site.point,
  inCourts = site.local,
  courtsAngle = site.angle

// The lobby glass is 29 ft 10 in from floor to soffit. City roof data puts
// the highest point at 108.84. Thirteen equal floors and a parapet fit both.
export const floor = 37.2,
  storey = 5.1,
  soffit = floor + 9.09,
  third = floor + 2 * storey,
  wings = floor + 12 * storey,
  wingTop = wings + 0.55,
  bumpTop = floor + 6 * storey + 0.35,
  shoulderTop = floor + 2 * storey + 0.35,
  // Roof decks, below the parapets that hide the plant.
  coreDeck = floor + 13 * storey + 1.2,
  coreTop = 107.6,
  plantTop = 104.1,
  peak = 108.84
export const face = {
  west: -39.95, // the wings
  core: -43.79, // the elevator and plant tower between them
  lobby: -5.2, // the lobby glass, set back under the overhang
  porch: -8.5, // its south wall, with the doors
  stone: -19, // the wall that carries the name
  walk: -1, // the south wall of the ground floor
}
export const coreV = [-50.56, -11.5] as const,
  bumpV = -62.5,
  lobbyV = -40
// Round concrete columns under the overhang. All five stand in the beds.
export const columns: Point[] = [
  [-4.3, 10.3],
  [-16.9, 10.7],
  [-27.3, 10.7],
  [-37.8, 10.7],
  [-6.4, 2.7],
]
// [u, v, U, V, top]: masonry that stops feet, wheels and bullets. The top of
// a wall beside the plaza takes in its railing.
export type Wall = readonly [number, number, number, number, number]
const rail = floor + 1.08
export const porchWalls: Wall[] = [
  [-43.8, 4.0, -16.2, 11.6, rail], // terraced beds west of the steps
  [-6.6, 1.8, -0.5, 11.6, 38.15], // the corner bed, the sculpture and the sign
  [-2.0, -37.4, -1.55, -5.0, rail], // the walk up beside the lobby glass
  [-4.6, -5.3, -1.55, -5.0, rail],
  [-16.4, -8.5, -9.2, -6.3, 40.6], // the bronze vestibule
]
export const plazaWalls: Wall[] = [
  [-82.7, -72.4, -42.65, -71.75, rail],
  [-82.7, -71.75, -82.05, -57.1, rail],
  [-82.3, -57.1, -81.7, -51.6, rail], // above the loading dock's door
  [-83.8, -51.6, -83.15, -40.65, rail],
  [-83.8, -41.25, -78.8, -40.65, rail],
  [-79.4, -40.65, -78.8, -31.4, rail],
  [-79.9, -29.1, -78.8, 8.25, rail],
  [-78.8, 7.6, -51.15, 8.25, rail],
  [-51.8, 4.6, -51.15, 7.6, rail],
  [-51.8, 4.0, -43.8, 4.6, rail],
  [-82.75, -31.9, -82.4, -17.4, rail], // outside the street stair
  [-82.75, -32.25, -79.4, -31.9, rail],
]
export const stair = { u: -82.4, U: -79.4, v: -16.5, top: -28.9, end: -31.9 }
export const steps = { u: -15.4, U: -6.6, v: 4.2, foot: 10.4 }
export const sideSteps = { u: -5.2, U: -1.5, v: -5.0, V: 1.8 }
export const ramp = { u: -5.2, U: -2.0, v: -8.5, foot: -37.5 }
export const pavilions = [
  { u: -60.5, v: -49, U: -54, V: -41.8 },
  { u: -61.2, v: -25, U: -55, V: -7.5 },
] as const
export const cabins: Wall[] = [
  [-60, -48.6, -56.6, -44.6, 40.55],
  [-60.6, -17.5, -56, -10, 40.9],
]
export const vent: Wall = [-81.9, -49.6, -79.8, -45.2, 41.2]
export const planters: Wall[] = [
  [-81.4, -70.9, -73, -68.8, 37.75],
  [-70.5, -70.9, -58, -68.9, 37.75],
  [-80.9, -66.5, -78.6, -60, 37.75],
  [-72, -58.4, -66.4, -53.4, 37.75],
  [-64.6, -52.4, -62.2, -43, 37.75],
  [-72.4, -36.5, -69.9, -24, 37.75],
  [-73.2, -20.5, -68.4, -15.6, 37.75],
  [-77.6, -6, -70, -2.4, 37.75],
  [-66.5, -1.5, -58, 1.2, 37.75],
  [-50.2, -51, -47.6, -44.5, 37.75],
  [-50.2, -20, -47.6, -13.8, 37.75],
]
export const lawn = { u: -64, v: -40, U: -52, V: -25.8 }

const wall = ([u, v, U, V, top]: Wall) => solid(site.rect(u, v, U, V), top)
export function civilCourtsPlates(b: Building): Plates {
  if (b.id === courtsPlaza)
    return [
      ...[...plazaWalls, ...cabins, vent, ...planters].map(wall),
      ...pavilions.map(({ u, v, U, V }, i) => solid(site.rect(u, v, U, V), 41.55 + i * 0.35, 41.25 + i * 0.35)),
      // The steel header over the loading dock.
      solid(site.rect(-84.7, -57.1, -82.3, -51.6), 37.3, 36.1),
    ]
  if (b.id !== courtsId) return []
  const p = b.p,
    { rect, point } = site
  const [v0, v1] = coreV
  // The ground floor stops short of the City outline, which follows the
  // overhang: nothing stands on the porch but its columns.
  const ground = [
    p[15],
    p[16],
    p[17],
    p[18],
    p[19],
    p[0],
    point(face.west, v0),
    point(face.west, face.walk),
    point(face.stone, face.walk),
    point(face.stone, face.porch),
    point(face.lobby, face.porch),
    point(face.lobby, lobbyV),
    point(-0.02, lobbyV),
  ]
  const upper = [p[0], point(face.west, v0), p[7], p[8], p[9], p[10], p[11], p[12], p[13], p[14], ...p.slice(15)]
  return [
    solid(ground, soffit),
    solid(upper, wings, soffit),
    solid([p[1], p[2], point(-42.75, bumpV), point(face.west, bumpV)], shoulderTop - 0.05),
    solid([point(face.west, bumpV), point(-42.75, bumpV), p[3], p[4], point(face.west, v0)], bumpTop - 0.05),
    solid([point(face.west, v0), p[4], point(face.core, v1), point(face.west, v1)], coreDeck),
    solid([point(face.west, v1), point(face.core, v1), p[5], p[6]], bumpTop - 0.05),
    solid(rect(face.west, v0, -22, v1), coreDeck, wings),
    solid(rect(-22, -52, -7.5, -10), plantTop, wings),
    solid(rect(-31, -24, -24.5, -14.5), peak, coreDeck),
    ...porchWalls.map(wall),
  ]
}

const plaza = [
  [-82.38, -72.08],
  [-42.6, -72.08],
  [-42.6, -50.4],
  [-43.6, -50.4],
  [-43.6, 4.3],
  [-51.5, 4.3],
  [-51.5, 7.9],
  [-79.05, 7.9],
  [-79.05, -40.95],
  [-83.5, -40.95],
  [-83.5, -51.6],
  [-82.0, -51.6],
  [-82.0, -57.1],
  [-82.38, -57.1],
] as const
const clamp = (t: number) => Math.max(0, Math.min(1, t))
/** The porch, its steps and the plaza, laid over the street's own grade. */
export function courtsGround(x: number, z: number, h: number) {
  const [u, v] = site.local(x, z)
  if (u > -1.4 || u < -83.6 || v < -72.2 || v > 11.7) return h
  if (inside(u, v, plaza)) return floor
  const slope = (t: number) => floor + (h - floor) * clamp(t)
  if (u < stair.U + 0.4) {
    if (u < stair.u - 0.2 || v < stair.end || v > stair.v) return h
    // The landing opens through the wall at the top.
    if (u > stair.U) return v < -29.1 && v > -31.4 ? floor : h
    return slope((v - stair.top) / (stair.v - stair.top))
  }
  if (u < -43.8) return h
  if (v > steps.v) return u > steps.u - 0.8 && u < steps.U + 0.2 ? slope((v - steps.v) / (steps.foot - steps.v)) : h
  if (v < ramp.v) return u >= ramp.u - 0.05 && u <= ramp.U + 0.2 && v > ramp.foot ? slope((ramp.v - v) / (ramp.v - ramp.foot)) : h
  if (u <= sideSteps.u) return floor
  if (v < sideSteps.v) return u <= ramp.U + 0.2 ? floor : h
  if (v <= sideSteps.V) return slope((u - sideSteps.u) / (sideSteps.U - sideSteps.u))
  return h
}
// Trees along the kerbs and on the plaza, [u, v, height, crown radius].
export const courtsTrees: [number, number, number, number][] = [
  ...[-3.5, -16, -23, -30.5, -45, -53, -61.5].map((v): [number, number, number, number] => [2.6, v, 5.4, 1.5]),
  ...[-20, -30, -41].map((u): [number, number, number, number] => [u, 14.1, 4.9, 1.45]),
  ...[-8, -15, -27, -36, -52, -66].map((u): [number, number, number, number] => [u, -76.6, 5.1, 1.4]),
  ...[-69, -61.5, -44, -36, -27, -20.5].map((v): [number, number, number, number] => [-89.2, v, 5.3, 1.6]),
  [-76, -69.9, 4.2, 1.5],
  [-64, -69.9, 4.4, 1.5],
  [-69, -56, 4.6, 1.7],
  [-63.4, -49.6, 4.1, 1.3],
  [-63.4, -45, 4.3, 1.3],
  [-71.1, -33, 4.4, 1.4],
  [-71.1, -27, 4.2, 1.4],
  [-70.8, -18, 4.7, 1.6],
  [-74, -4.2, 4.3, 1.5],
  [-62, -0.2, 4.1, 1.4],
  [-48.9, -47.8, 4.5, 1.3],
  [-48.9, -17, 4.5, 1.3],
]
// Crowns the City mapped before the site was cleared for the courthouse.
export function clearedByCourts([x, z]: Point) {
  const [u, v] = site.local(x, z)
  return u > -92 && u < 6.4 && v > -79 && v < 16
}
// Bollards at the corner of 18th, flagpoles and plaza lamps.
export const bollards: Point[] = [
  ...[-71, -73, -75, -76.8].map((v): Point => [3.4, v]),
  ...[1.6, -0.2, -2, -3.8].map((u): Point => [u, -77.7]),
]
export const flagpoles: [number, number, 'nation' | 'state'][] = [
  [0.7, 6.2, 'nation'],
  [0.7, 1.4, 'state'],
]
export const lamps: Point[] = [
  [-76.6, -30],
  [-76.6, -20],
  [-76.6, -10],
  [-66.2, -36],
  [-66.2, -22],
  [-76.8, -64],
  [-67.5, -62],
  [-57, -64],
  [-50.6, -58],
  [-48.6, -36],
  [-48.6, -26],
  [-54, 3],
]
export const courtsPosts = () => [
  ...bollards.map(([u, v]) => ({ at: site.point(u, v), r: 0.12 })),
  ...flagpoles.map(([u, v]) => ({ at: site.point(u, v), r: 0.12 })),
  ...lamps.map(([u, v]) => ({ at: site.point(u, v), r: 0.13 })),
].map(({ at: [x, z], r }) => ({ x, z, r }))
