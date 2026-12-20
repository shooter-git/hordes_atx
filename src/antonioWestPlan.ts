import { avenue as a } from './avenuePlan'
import type { Building, Point } from './world'
import type { Plates } from './lavacaDetails'

export const kleberg = '568182',
  bungalow = '507295',
  office505 = '529730',
  allan = '596897',
  carriage = '550488',
  laneRoof = '699893'
export function isAntonioWest(id: string) {
  return (
    id === kleberg ||
    id === bungalow ||
    id === office505 ||
    id === allan ||
    id === carriage ||
    id === laneRoof
  )
}
// Centred on the parking-side return. Five contacts cover the plinth.
export const antonioSign: Point[] = [121.3, 121.8, 122.3, 122.8, 123.3].map((v) => a(-546.02, v))
// Between parking polygon 640276 and the higher west edge of the court.
// The survey jumps over three metres between adjacent samples here.
export const courtBank = [
  [180.79, 186, 29.03],
  [186, 189, 29.72],
  [189, 211, 30.32],
  [211, 218, 30.09],
  [218, 224.42, 29.63],
].map(([v, V, h]) => ({
  id: 'allan-wall',
  h,
  p: [a(-534.33, v), a(-534.33, V), a(-532.16, V), a(-532.16, v)],
}))
export const courtTrees: Point[] = [a(-521.13, 208.05), a(-515.72, 215.89)]
function mix(p: Point, q: Point, t: number): Point {
  return [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]
}
function roof(u: number, v: number, U: number, V: number, y: number, Y: number): Plates[number] {
  return [[a(u, v), a(u, V), a(U, V), a(U, v)], y, Y]
}
function house(p: Point[]): Plates {
  const west = mix(p[2], p[3], 0.374),
    service = mix(west, p[9], 0.361),
    returnWall = a(-526.89, 216.36)
  // The single City perimeter also encloses a seasonal clear-top tent.
  // Keep its plate above head height, off the ground contact list.
  return [
    [[p[0], p[1], service, p[9], p[10], p[11]], null, 40.32],
    [[west, p[3], returnWall, p[7], p[8], p[9], service], 34.96, 36.79],
    [[p[1], p[2], west, service], null, 33.49],
    [[p[3], p[4], p[5], p[6], p[7], returnWall], null, 33.28],
    roof(-522.62, 185.3, -509.81, 197.56, 40.32, 41.69),
    roof(-518.91, 187.87, -513.68, 195.11, 41.69, 42.81),
    roof(-520.69, 200.44, -519.24, 201.87, 40.32, 45.23),
  ]
}
function colonial(p: Point[]): Plates {
  const west = mix(p[5], p[6], 0.284),
    cut = mix(p[2], p[3], 0.738),
    centre = mix(p[1], west, 0.529)
  const side = mix(p[13], p[14], 0.96),
    south = mix(p[7], p[8], 0.068)
  return [
    [[p[0], p[1], centre, west, p[6], p[7], south, p[10], p[11], side, ...p.slice(14)], null, 39.51],
    [[p[1], p[2], cut, centre], null, 33.11],
    [[cut, p[3], p[4], p[5], west, centre], null, 36.22],
    [[p[11], p[12], p[13], side], null, 36.33],
    [[south, p[8], p[9], p[10]], null, 36.47],
    roof(-517.91, 124.88, -509.63, 138.24, 39.51, 41.57),
    roof(-514.59, 126.12, -512.16, 138.15, 41.57, 43.13),
  ]
}
export function antonioWestPlates(b: Building): Plates {
  const p = b.p
  if (b.id === office505)
    return [
      [[p[0], p[1], p[2], ...p.slice(8)], null, 37.697],
      [p.slice(2, 9), null, 36.92],
      roof(-557.32, 141.41, -554.3, 151.74, 37.697, 40.31),
      roof(-560.94, 141.73, -558.91, 144.6, 37.697, 39.16),
      roof(-560.92, 146.59, -558.83, 149.91, 37.697, 39.16),
    ]
  if (b.id === kleberg) return colonial(p)
  if (b.id === allan) return house(p)
  if (b.id === bungalow)
    return [
      [p, null, 37.64],
      roof(-515.85, 158.86, -508.34, 168.28, 37.64, 39.08),
      roof(-513.66, 159.16, -511.07, 168.08, 39.08, 40.25),
    ]
  if (b.id === carriage) return [[p, null, 33.29], roof(-534.12, 175.59, -532.21, 180.32, 33.29, 34.43)]
  if (b.id === laneRoof) return [[p, null, 36.54]]
  return []
}

// Coordinates are along and out from each surveyed entrance wall. Share
// landing and tread dimensions between the mesh and player support.
function porch(
  p: Point,
  q: Point,
  centre: number,
  width: number,
  depth: number,
  y: number,
  door: number,
  stair: number,
  run: number,
  n: number,
  rise: number
) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1])
  const u = (q[0] - p[0]) / l,
    v = (q[1] - p[1]) / l
  return { p, u, v, centre, width, depth, y, door, stair, run, n, rise }
}
export const allanPorch = porch(
  [-545.16, 39.23],
  [-540.23, 21.75],
  11.843,
  10.904,
  1.24,
  33.476,
  10.398,
  2.643,
  0.66,
  2,
  0.127
)
export const klebergPorch = porch(
  [-527.44, -38.14],
  [-530.97, -39.15],
  1.835824,
  4.017,
  1.275,
  31.854,
  1.835824,
  2.114,
  1.71,
  5,
  0.17
)
export const bungalowPorch = porch(
  [-533.2, 8.49],
  [-530.9, 1.43],
  5.7812,
  3.48,
  1.097,
  33.724,
  5.7812,
  1.238,
  0.52,
  1,
  0.111
)

export function antonioGround(x: number, z: number, h: number) {
  if (x < -546 || x > -523 || z < -44 || z > 35) return h
  const { p, u, v, centre, width, depth, y, door, stair, run, n, rise } =
    z < -20 ? klebergPorch : z < 12 ? bungalowPorch : allanPorch
  const dx = x - p[0],
    dz = z - p[1],
    t = dx * u + dz * v,
    d = dz * u - dx * v
  if (d < 0 || d > depth + run || Math.abs(t - centre) > width / 2) return h
  if (d <= depth) return Math.max(h, y)
  if (Math.abs(t - door) > stair / 2) return h
  return Math.max(h, y - rise * Math.ceil((n * (d - depth)) / run))
}

export function antonioPosts(b: Building) {
  const result: [number, number, number][] = []
  if (b.id !== allan && b.id !== kleberg && b.id !== bungalow) return result
  const { p, u, v, centre, width, depth, stair, door, run } =
    b.id === allan ? allanPorch : b.id === kleberg ? klebergPorch : bungalowPorch
  function push(t: number, d: number, r: number) {
    result.push([p[0] + u * t - v * d, p[1] + v * t + u * d, r])
  }
  if (b.id === allan) {
    const cover = house(b.p)[1][0]
    for (const i of [0, 1, 4, 5]) result.push([...cover[i], 0.114])
    for (let j = 0; j <= 4; j++) push(centre + width * (j / 4 - 0.5), 1.113, 0.148)
    // A continuous row just inside the two angled cheeks and bay front.
    for (let j = -7; j <= 7; j++) {
      const t = j * 0.32
      push(3.746 + t, 0.713 - Math.max(0, Math.abs(t) - 1.37) * 0.763, 0.19)
    }
  } else
    for (const s of [-1, 1]) {
      if (b.id === kleberg) push(centre + s * 1.753, 1.037, 0.182)
      else push(centre + s * 1.523, 0.962, 0.112)
    }
  // Cap the exposed ends, raised landing edges and stair cheeks.
  // The open gap between the cheeks is exactly the modeled stair width.
  function edge(t: number, d: number, T: number, D: number) {
    const n = Math.ceil(Math.hypot(T - t, D - d) / 0.43)
    for (let i = 0; i < n; i++) push(t + ((T - t) * (i + 0.5)) / n, d + ((D - d) * (i + 0.5)) / n, 0.094)
  }
  for (const s of [-1, 1]) {
    const outside = centre + s * (width / 2 - 0.071),
      inside = door + s * (stair / 2 + 0.071)
    edge(outside, 0, outside, depth)
    edge(outside, depth - 0.071, inside, depth - 0.071)
    edge(inside, depth - 0.071, inside, depth + run)
  }
  return result
}
