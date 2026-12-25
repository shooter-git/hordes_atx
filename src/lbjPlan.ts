import type { Point } from './world'
import data from './data/lbj.json'
import { wallWay, type Wall } from './wallWay'

// The terrace of the LBJ Library at the University of Texas: a level plaza six
// metres above the lawn, held by walls to the west, north and south, with one
// long ramp down to the lower court, and the fountain on the lawn below. Its
// lines are measured in the public 1 m elevation grid and the City's aerial of
// 2025: docs/lbj.md. Nothing here may import the renderer.
//
// d runs east across the library from its south-west corner, t north along it.
const corner: Point = [1010.56, -1217.28],
  north: Point = [0.256143, -0.966639],
  east: Point = [0.966639, 0.256143]
export const place = (d: number, t: number): Point => [corner[0] + north[0] * t + east[0] * d, corner[1] + north[1] * t + east[1] * d]
export const local = (x: number, z: number): Point => {
  const a = x - corner[0],
    b = z - corner[1]
  return [a * east[0] + b * east[1], a * north[0] + b * north[1]]
}

export const library = '590259',
  roof = 77.03
export const top = 50.42,
  foot = 44.15
/** Where the walls stand, in metres of that frame. */
export const west = -12.9,
  back = 67.6,
  front = -28.3,
  inner = -22.7,
  plinth = 60.6,
  end = -88,
  hall = 66
/** The ramp's upper and lower ends. */
export const ramp: Point = [-0.5, 37.5]
export const rampLevel = (d: number) => top - (top - foot) * Math.max(0, Math.min(1, (d - ramp[0]) / (ramp[1] - ramp[0])))

const box = [975, 1105, -1310, -1110]
export const byTerrace = (x: number, z: number) => x > box[0] && x < box[1] && z > box[2] && z < box[3]
/** The level of the terrace, its ramp or the plinth beside it. Nobody passes beneath. */
export function terraceDeck(x: number, z: number) {
  if (!byTerrace(x, z)) return
  const [d, t] = local(x, z)
  if (d < west || d > hall || t > back) return
  if (t > inner || (d > plinth && t > end)) return top
  if (t > front && d < ramp[1]) return rampLevel(d)
}

/** Walls with a parapet: from, to, and the level of their upper edge. */
const rail = 0.85
const pieces = 10
export const parapets: { a: Point; b: Point; h: number }[] = [
  { a: [west, front], b: [west, back], h: top + rail },
  { a: [west, back], b: [47, back], h: top + rail },
  { a: [west, front], b: [ramp[0], front], h: top + rail },
  ...Array.from({ length: pieces }, (_, i) => {
    const at = (k: number) => ramp[0] + ((ramp[1] - ramp[0]) * k) / pieces
    return { a: [at(i), front] as Point, b: [at(i + 1), front] as Point, h: rampLevel(at(i)) + rail }
  }),
  { a: [-3.7, inner], b: [plinth, inner], h: top + rail },
  { a: [plinth, inner], b: [plinth, end], h: top + rail },
]
/** The library's own walls, well inside the storey that overhangs them. */
export const body: [Point, Point] = [
  [2.95, 3.6],
  [34.65, 59.1],
]
export const overhang = 70.7
export const beds: Point[] = [5.9, 24.2, 42.6].map((t) => [38.5, t])
export const bed = 12.2
export const poles: Point[] = [
  [42.1, -17.4],
  [46.7, -17.2],
]
export const fountain = { x: 1002.8, z: -1137.5, r: 12.6, rim: 46.05, jet: 17 }

const rect = (d: number, t: number, D: number, T: number): Point[] => [place(d, t), place(D, t), place(D, T), place(d, T)]
const thick = 0.25
/** What blocks the way, the light and a shot; `h` is a level, not a height. */
export const terraceVolumes = [
  ...parapets.map(({ a, b, h }, i) => ({
    id: `lbj-wall-${i}`,
    h,
    p: rect(Math.min(a[0], b[0]) - thick, Math.min(a[1], b[1]) - thick, Math.max(a[0], b[0]) + thick, Math.max(a[1], b[1]) + thick),
  })),
  ...beds.map(([d, t], i) => ({ id: `lbj-bed-${i}`, h: top + 0.5, p: rect(d, t, d + bed, t + bed) })),
  {
    id: 'lbj-fountain',
    h: fountain.rim,
    p: Array.from({ length: 24 }, (_, i): Point => [fountain.x + (fountain.r + 0.2) * Math.cos((i * Math.PI) / 12), fountain.z + (fountain.r + 0.2) * Math.sin((i * Math.PI) / 12)]),
  },
]
/** The end walls stand back between the two long ones, and the doors a little further. */
export const cheek = 2.3,
  porch = 5.6
const [[d0, t0], [d1, t1]] = body
export const bodyWalls = {
  id: 'lbj-body',
  h: overhang + 0.5,
  p: (
    [
      [d0, t0],
      [d0 + cheek, t0],
      [d0 + cheek, t0 + porch],
      [d1 - cheek, t0 + porch],
      [d1 - cheek, t0],
      [d1, t0],
      [d1, t1],
      [d1 - cheek, t1],
      [d1 - cheek, t1 - porch],
      [d0 + cheek, t1 - porch],
      [d0 + cheek, t1],
      [d0, t1],
    ] as Point[]
  ).map(([d, t]) => place(d, t)),
}
export const polePosts = () => poles.map(([d, t]) => ({ x: place(d, t)[0], z: place(d, t)[1], r: 0.2 }))

/** The dome over the great hall, low on the library's roof. */
export const dome = {
  d: 18.7,
  t: 17.1,
  r: 7.8,
  top: roof + 0.8,
  ring: Array.from({ length: 16 }, (_, i) => place(18.7 + 7.8 * Math.cos((i * Math.PI) / 8), 17.1 + 7.8 * Math.sin((i * Math.PI) / 8))),
}

/** Whether trees and paths of the older map have to give way here. */
export function onTerrace(x: number, z: number, reach = 0) {
  if (Math.hypot(x - fountain.x, z - fountain.z) < fountain.r + 1.4 + reach) return true
  if (!byTerrace(x, z)) return false
  const [d, t] = local(x, z)
  return d > west - reach && d < hall && t < back + reach && (t > inner - reach || (d < ramp[1] + reach && t > front - reach) || (d > plinth - reach && t > end))
}

/** The lower court, at the foot of the ramp. */
export const court = { d: ramp[1] - 0.1, D: plinth - 0.3, t: -41, T: inner - 0.3 }
/** Whether older paving gives way here to the terrace's own. */
export function paved(x: number, z: number) {
  if (onTerrace(x, z, 0.05)) return true
  if (!byTerrace(x, z)) return false
  const [d, t] = local(x, z)
  return d > court.d && d < court.D && t > court.t && t < court.T
}

const ring = (p: Point[]): Wall[] => p.map((a, i) => ({ a, b: p[(i + 1) % p.length] }))
/** Sid Richardson Hall's side towards the library, and round its northern end. */
const rowhouse: Point[] = [
  [92, 87.6],
  [64.3, 87.6],
  [64.3, -89.6],
  [70, -89.6],
]
/** The way for the infected, up the ramp or round by the open north-east corner, clear of the walls' own corners. */
export const terraceWay = wallWay(
  [
    ...parapets.map(({ a, b }) => ({ a: place(...a), b: place(...b) })),
    ...ring(bodyWalls.p),
    ...beds.flatMap(([d, t]) => ring(rect(d, t, d + bed, t + bed))),
    ...rowhouse.slice(1).map((p, i) => ({ a: place(...rowhouse[i]), b: place(...p) })),
  ],
  { near: 40, far: 60, wide: 0.4 }
)

let gone = 0
/** What the terrain lacks here, on the raster of src/creekBeds.ts. */
export const ground = { cells: (data as { cells: number[] }).cells.map((d) => (gone += d)), cuts: (data as { cuts: number[] }).cuts }
