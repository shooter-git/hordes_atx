import { avenue as a, inAvenue } from './avenuePlan'
import type { Building, Point } from './world'
export const thirdTower = '463431',
  thirdCorner = '528939',
  fourthSouth = '612472',
  fourthNorth = '733321',
  fifthSite = '570947',
  fifthTower = '550157'
const parcels = [thirdTower, thirdCorner, fourthSouth, fourthNorth, fifthSite, fifthTower]
export function isLavacaMid(id: string) {
  return parcels.includes(id)
}
type Plate = [Point[], number | null, number]
function cut(p: Point, q: Point, s: number, axis = 0): Point {
  const b = inAvenue(...p)[axis],
    f = (s - b) / (inAvenue(...q)[axis] - b)
  return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]
}
function box(u: number, v: number, U: number, V: number, y: number, Y: number): Plate {
  return [[a(u, v), a(u, V), a(U, V), a(U, v)], y, Y]
}
// Retain reversed edge pairs at every party wall. No shape simplification
// around the rear courts, where the stepped outlines are walkable.
function north(p: Point[]): Plate[] {
  const c = cut(p[20], p[21], -234.51),
    b = cut(p[42], p[43], -219.21),
    d = cut(p[27], p[28], 967.81, 1)
  const L = cut(p[21], p[22], 965.11, 1),
    R = cut(p[23], p[24], 965.11, 1)
  return [
    [[...p.slice(0, 17), ...p.slice(55)], null, 21.29],
    [[...p.slice(16, 21), c, ...p.slice(46, 56)], null, 21.87],
    [[c, p[21], L, p[22], p[23], b, ...p.slice(43, 47)], null, 21.74],
    [[p[23], R, ...p.slice(24, 27), p[41], p[42], b], null, 26.22],
    [[p[26], p[27], d, p[40], p[41]], null, 26.37],
    [[d, ...p.slice(28, 41)], null, 24.39],
    box(-207.29, 973.32, -188.39, 985.32, 26.37, 27.47),
    box(-196.95, 957.97, -188.31, 961.2, 24.39, 27.11),
    // Covered north end of the courtyard and overhead canopy.
    [[p[22], L, R, p[23]], null, 17.81],
    box(-226.81, 955.72, -219.27, 967.84, 21.68, 22.52),
  ]
}
function south(p: Point[]): Plate[] {
  const front = (u: number) => cut(p[0], p[39], u)
  const r = front(-254.51),
    s = front(-239.09),
    t = front(-225.98),
    u = front(-208.08),
    v = front(-196.26)
  const z = cut(p[9], p[10], -239.09),
    w = cut(p[25], p[26], -196.26)
  const mid = cut(w, v, 1032.4, 1)
  return [
    [[...p.slice(0, 6), r], null, 24.02],
    [[r, ...p.slice(5, 10), z, s], null, 20.91],
    [[s, z, p[10], t], null, 21.72],
    [[t, ...p.slice(10, 19), u], null, 20.67],
    [[u, ...p.slice(18, 26), w, mid, v], null, 21.49],
    [[v, mid, p[38], p[39]], null, 22.63],
    [[mid, w, ...p.slice(26, 39)], null, 19.68],
    box(-265.57, 1022.96, -255.05, 1037.65, 24.02, 27.57),
    box(-267.81, 1041.66, -259.14, 1050.41, 24.02, 26.51),
    box(-257.83, 1015.31, -254.81, 1022.95, 24.02, 27.22),
    box(-232.37, 1013.24, -226.22, 1017.47, 21.72, 23.35),
    box(-195.68, 1012.27, -189.97, 1031.27, 22.63, 26.08),
    box(-195.81, 1032.62, -189.52, 1042.01, 19.68, 23.96),
    box(-195.72, 1042.24, -194.07, 1050.32, 19.68, 24.03),
  ]
}
export const thirdBase = 13.87,
  thirdTop = thirdBase + 446 * 0.3048
export function lavacaMidPlates(b: Building): Plate[] {
  const p = b.p
  switch (b.id) {
    case fourthNorth:
      return north(p)
    case fourthSouth:
      return south(p)
    case fifthSite:
      return [[p, null, 20.16]]
    case fifthTower:
      return [
        [p, null, 48.77],
        [[p[0], p[1], a(-234.27, 940.07), a(-182.91, 940.38), a(-182.51, 905.26)], 48.77, 87.31],
        box(-226.14, 917.21, -195.08, 929.61, 87.31, 90.32),
        box(-214.97, 917.21, -206.75, 925.83, 90.32, 92.79),
      ]
    case thirdCorner:
      return [
        [p, null, 18.2],
        box(-268.03, 1087.48, -253.39, 1095.6, 18.2, 22.13),
        box(-253.17, 1090.38, -246.99, 1095.54, 18.2, 22.01),
      ]
    case thirdTower:
      return [
        [p, null, 67.53],
        box(-237.39, 1059.31, -186.31, 1092.94, 67.53, 73.72),
        [[p[2], p[3], a(-184.24, 1095.62), p[7]], 73.72, 145.52],
        box(-235.51, 1059.64, -185.77, 1092.76, 145.52, thirdTop),
      ]
    default:
      return []
  }
}
// Two short flights separated by a landing. Heights follow medians of
// class 2 returns. Walking uses the continuous slope through the nosings.
export const flights = [
  [983.94, 985.12, 14.165, 14.932, 4],
  [986.5, 987.84, 14.932, 15.87, 5],
] as const
function ramp(v: number) {
  for (const [v0, v1, h, H] of flights) if (v < v1) return h + (H - h) * Math.max(0, (v - v0) / (v1 - v0))
  return 15.87
}
function court(x: number, z: number, base: number, walk: boolean) {
  if (x < -520 || x > -490 || z < 830 || z > 890) return base
  const [u, v] = inAvenue(x, z)
  const w = Math.min(
    1,
    (u + 228.56) / 1.23,
    (-218.03 - u) / 1.24,
    (v - 962.87) / 1.43,
    (988.72 - v) / 0.86
  )
  if (w <= 0) return base
  return base + (ramp(v) - (walk ? 0 : 0.085) - base) * w
}
export function cedarGround(x: number, z: number, base: number) {
  return court(x, z, base, false)
}
export function cedarWalk(x: number, z: number, base: number) {
  return court(x, z, base, true)
}
