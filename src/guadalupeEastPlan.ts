import { avenue as a, inAvenue } from './avenuePlan'
import type { Building, Point } from './world'
export const hall = '697347',
  block21 = '698592'
export function isGuadalupeEast(id: string) {
  return id === hall || id === block21
}
type Plate = [Point[], number | null, number]
function cut(p: Point, q: Point, u: number, axis = 0): Point {
  const x = inAvenue(...p)[axis],
    f = (u - x) / (inAvenue(...q)[axis] - x)
  return [p[0] + f * (q[0] - p[0]), p[1] + f * (q[1] - p[1])]
}
function ring(u: number, v: number, U: number, V: number) {
  return [a(u, v), a(u, V), a(U, V), a(U, v)]
}
function box(u: number, v: number, U: number, V: number, y: number | null, Y: number): Plate {
  return [ring(u, v, U, V), y, Y]
}
export const terrace = 16.83,
  stage = 19.55
function civic(p: Point[]): Plate[] {
  const w = cut(p[8], p[9], 1266.35, 1),
    e = cut(p[19], p[20], 1263.13, 1),
    m = a(-344.42, 1266.5),
    r = a(-319.92, 1263.54)
  return [
    [[...p.slice(0, 9), w, m, r, e, ...p.slice(20)], null, 26.04],
    [[w, p[9], p[10], p[11], p[12], m], null, 17.72],
    [[p[12], p[13], a(-319.94, 1278.08), p[16], r, m], 11.62, terrace],
    [[r, p[16], ...p.slice(17, 20), e], null, 17.42],
    // The photovoltaic shade is open beneath, with the steps running under it.
    [[p[13], p[14], p[15], a(-320.23, 1278.08)], 17.31, 19.53],
    [[a(-371.37, 1230.41), a(-367.82, 1266.34), m, a(-330.24, 1229.11)], 26.04, 32.41],
    [[a(-327.63, 1229.64), a(-327.51, 1263.96), a(-295.24, 1261.12), a(-294.81, 1238.11)], 26.04, 30.87],
    [[a(-328.49, 1213.04), a(-341.01, 1266.49), a(-327.99, 1263.98), a(-326.87, 1227.1)], 24.65, 29.16],
    [[w, p[9], p[12], m], 17.72, 21.94],
  ]
}
// West Second, west to east. Each level is followed by the number of
// treads to the next break. A single slab connects identical levels.
export const theaterSteps = [
  [-324.26, stage, 1],
  [-319.7, stage, 19],
  [-313.9, 16.3, 1],
  [-311.3, 16.3, 14],
  [-307.2, 13.97, 1],
  [-305.1, 13.97, 6],
  [-303.2, 12.95, 0],
] as const
export const stairNorth = 1199.35,
  stairSouth = 1202.65
const insetU = -306.7,
  insetV = 1196
function music(p: Point[]): Plate[] {
  const sw = cut(p[1], p[2], -324.26),
    nw = cut(p[0], p[1], 1161.91, 1)
  const h = a(-324.14, 1162.03),
    b = a(-324.21, 1182.51),
    c = a(-309.89, 1182.1)
  const z = cut(b, sw, stairNorth, 1),
    corner = a(insetU, stairNorth),
    elbow = a(insetU, insetV),
    end = cut(p[6], p[7], insetV, 1)
  return [
    [[p[0], nw, h, b, c, ...p.slice(9)], null, 31.64],
    [[nw, p[1], sw, b, h], null, 37.91],
    [[b, z, corner, elbow, end, p[7], p[8], c], 12.95, stage],
    [[z, sw, p[2], p[3], p[4], p[5], p[6], end, elbow, corner], 12.95, stage],
    // Tower massing from upper laser returns, including the low central roof.
    box(-372.45, 1121.98, -315.41, 1146.78, 31.64, 152.24),
    box(-372.45, 1121.98, -315.41, 1125.68, 152.24, 155.08),
    box(-372.45, 1125.68, -355.23, 1146.78, 152.24, 154.53),
    box(-334.21, 1125.68, -315.41, 1146.78, 152.24, 154.61),
    box(-334.07, 1125.74, -321.12, 1135.31, 154.61, 157.28),
    box(-373.29, 1187.38, -324.32, 1202.51, 37.91, 39.08),
  ]
}
export function guadalupeEastPlates(b: Building): Plate[] {
  if (b.id === block21) return music(b.p)
  if (b.id === hall) return civic(b.p)
  return []
}
function clamp(v: number) {
  return Math.max(0, Math.min(1, v))
}
export function houseY(v: number) {
  return terrace - 5.286 * clamp((v - 1278.21) / 17.66)
}
export function theaterY(u: number) {
  for (let j = 1; j < theaterSteps.length; j++) {
    const [U, Y] = theaterSteps[j]
    if (u <= U) {
      const [x, y] = theaterSteps[j - 1]
      return y + (Y - y) * clamp((u - x) / (U - x))
    }
  }
  return theaterSteps[theaterSteps.length - 1][1]
}
export function civicWalk(x: number, z: number, base: number) {
  if (x < -770 || x > -599 || z < 978 || z > 1172) return base
  const [u, v] = inAvenue(x, z)
  if (
    v >= stairNorth &&
    v <= stairSouth &&
    u >= theaterSteps[0][0] &&
    u <= theaterSteps[theaterSteps.length - 1][0]
  )
    return theaterY(u)
  if (u >= -324.26 && u <= (v >= insetV ? insetU : -305.55) && v >= 1182.1 && v < stairNorth) return stage
  if (u >= -344.48 && u <= -319.93 && v >= 1263.5 && v < 1278.03) return terrace
  if (u >= -327.97 && u <= -320.16 && v >= 1277.74 && v <= 1295.88) return houseY(v)
  if (u >= -328.57 && u <= -320.11 && v >= 1307.86 && v <= 1313.43) return 11.315
  return base
}

export const plaza = [
  [-348.43, 1300.77, 7.01],
  [-331.66, 1310.59, 8.5],
  [-312.98, 1310.32, 8.82],
  [-303.63, 1310.66, 9.52],
  [-366.46, 1308.05, 6.91],
  [-370.71, 1299.2, 8.31],
  [-372.83, 1288.58, 7.27],
  [-356.72, 1295.98, 7.13],
  [-302.16, 1304.96, 7.49],
  [-301.58, 1299.98, 7.11],
  [-300.82, 1295.6, 7.59],
  [-300.47, 1291.2, 7.92],
  [-314.93, 1292.57, 7.29],
  [-313.19, 1287.12, 7.44],
  [-299.23, 1286.74, 9.36],
]
export const civicCanopy = plaza.map(
  ([u, v, h]) => [...a(u, v), h, h * 0.374, 0] as [number, number, number, number, 0]
)
export const edges = [
  [-344.5, 1277.49, -328.24, 1278.05],
  [-328.32, 1277.64, -327.83, 1295.22],
  [-320.19, 1277.54, -319.72, 1295.21],
  [-320.11, 1271.68, -319.79, 1278.02],
]
export const stairRails = [
  [theaterSteps[1][0], stairNorth - 0.13, -303.2, stairNorth + 0.19],
  [-324.21, stairSouth - 0.17, -303.2, stairSouth + 0.08],
  [-305.76, 1184.59, -305.45, insetV + 0.12],
  [insetU - 0.14, insetV - 0.13, insetU + 0.14, stairNorth],
  [insetU, insetV - 0.13, -305.55, insetV + 0.12],
]
export function civicFixtures(id: string): Building[] {
  const shapes =
    id === hall
      ? edges.concat(plaza.map(([x, z]) => [x - 1, z - 1, x + 1, z + 1]))
      : id === block21
        ? stairRails
        : []
  return shapes.map(([x, z, X, Z], i) => ({
    p: ring(x, z, X, Z),
    h: id === hall && i >= edges.length ? 0.46 : 1.14,
    id: 'civic-' + id + '-' + i,
  }))
}
