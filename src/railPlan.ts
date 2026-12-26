import { slab, type Block, type Slab, type V, type Wall } from './stadiumKit'
import type { Point } from './world'
import { at, inSite } from './worksPlan'

// Downtown Station on Fourth Street, open since October 2020, and the Red Line
// from its buffers to the edge of the map. Rails, platform edges and buffers
// come from OpenStreetMap, the canopies, ramps and walks from the City's aerial
// of early 2025 and open photographs of 2020 to 2024: docs/downtown-station.md.
// Nothing here may import the renderer. u and v as in worksPlan.ts.
/** The tops of the rails follow Fourth Street down from Neches to Red River. */
export const rail = (u: number) => 12.66 - 0.0108 * u
/** How far a platform stands over the rails: level with the floor of a train. */
export const step = 0.6
export type Line = { id: string; p: Point[] }
const mapped: Line[] = [
  // The south track, and the one that serves both ends of the island and the walk on its north side.
  { id: 'A', p: [[52.4, -145.2], [100.4, -145.2], [111.1, -145.3], [121.9, -145.7], [201.5, -147], [242.2, -147.5], [294.8, -147.8], [316.8, -148], [328.7, -148.6], [344.4, -150.9], [357.6, -152.8], [421.3, -164.5], [436, -165.9], [448.6, -166.4]] },
  { id: 'B', p: [[8.5, -154.4], [47.6, -154.1], [91.2, -154], [111.1, -153.6], [122.2, -153.1], [137, -151.7], [160.1, -151.4], [209.8, -151.7], [241.8, -152.1], [259.9, -152.1], [310, -152.8], [328.8, -153.4], [348, -155.9], [387.7, -162.6], [407.7, -166.6], [426.1, -169.2], [450.2, -170.8]] },
  { id: 'D', p: [[4.3, -157.7], [39.9, -157.5], [62.3, -156.8], [75.9, -155.4], [87.1, -154.1]] },
  { id: 'west', p: [[137, -151.7], [201.5, -147]] },
  { id: 'east', p: [[258.7, -148.6], [310, -152.8]] },
]
/** East of Red River Street the City's aerial of January 2025 has them farther north than the map does. */
export const lines: Line[] = mapped.map(({ id, p }) => ({ id, p: p.map(([u, v]) => [u, v - 0.8 * Math.max(0, Math.min(1, (u - 97) / 28))]) }))
/** Streets that cross on the level: no stones and no ties between these. */
export const crossings: Point[] = [[100, 123], [205.5, 219.5], [317, 334], [409, 429]]
/** The bridge over Waller Creek, where the rails lie in slabs. */
export const span: Point = [241.8, 259.9]
/** Where stones lie: outlines, all of them level with the ties. */
export const beds: Point[][] = [
  [[0.6, -159.2], [40, -159.2], [40, -160], [99.6, -160], [99.6, -151.6], [92, -151.6], [47.9, -151.4], [0.6, -151.8]],
  [[45.4, -147.4], [99.6, -147.35], [99.6, -143.4], [45.4, -143.4]],
]

export const slabs: Slab[] = []
export const walls: Wall[] = []
export const blocks: Block[] = []
type Corner = [u: number, v: number, y: number]
const lift = ([u, v, y]: Corner): V => {
  const [x, z] = at(u, v)
  return [x, y, z]
}
const lay = (look: 'floor' | 'ramp', ...p: Corner[]) => slabs.push(slab(p.map(lift), look))
const mass = (id: string, p: Point[], lo: number, hi: number) => blocks.push({ id: `site-${id}`, p: p.map(([u, v]) => at(u, v)), lo, hi, skin: 'none', whole: false })
const wall = (a: Point, b: Point, lo: Point, hi: Point, low: boolean) => walls.push({ a: at(...a), b: at(...b), lo, hi, rail: low, skin: 'none' })
const box = (u: number, v: number, w: number, d: number): Point[] => [[u - w / 2, v - d / 2], [u + w / 2, v - d / 2], [u + w / 2, v + d / 2], [u - w / 2, v + d / 2]]
/** The top of a platform. */
export const top = (u: number) => rail(u) + step

// ---- Platforms -----------------------------------------------------------------------------------
/** The island under its canopies, and the walk along the hotel that serves the north track. */
export const island: Point[] = [[1, -151.8], [47.9, -151.45], [91.7, -151.55], [91.7, -147.35], [52, -147.4], [46, -148.2], [1, -148.6]]
export const northWalk: Point[] = [[2, -159.2], [2, -162.6], [40, -162.6], [40, -159.2]]
for (const p of [island, northWalk]) lay('floor', ...p.map(([u, v]): Corner => [u, v, top(u)]))
export type Ramp = { u: [number, number]; v: [number, number]; y: [number, number] }
/** Down to Red River Street between walls, down to the plaza, and at both ends of the north walk. */
export const ramps: Ramp[] = [
  { u: [91.7, 105], v: [-151.3, -147.6], y: [top(91.7), 11.44] },
  { u: [1, -7], v: [-151.8, -148.6], y: [top(1), 12.8] },
  { u: [40, 47], v: [-162.6, -159.6], y: [top(40), 12.1] },
  { u: [2, -5], v: [-162.6, -159.6], y: [top(2), 12.76] },
]
for (const { u, v, y } of ramps) lay('ramp', [u[0], v[0], y[0]], [u[1], v[0], y[1]], [u[1], v[1], y[1]], [u[0], v[1], y[0]])
/** Low walls of concrete: along the eastern ramp, and round the end of the tracks. */
export const kerbs: [Point, Point, number, number][] = [
  [[91.9, -151.45], [105, -151.45], top(92) + 1, 12.4], [[91.9, -147.5], [105, -147.5], top(92) + 1, 12.4],
  [[0.3, -160.2], [0.3, -152], 14.1, 14.1], [[0.3, -148.4], [-7, -148.4], 14.2, 13.8], [[45.2, -147.6], [45.2, -143.3], 13.1, 13.1], [[45.2, -148.1], [1, -148.4], top(45) + 1, top(1) + 1],
]
for (const [a, b, p, q] of kerbs) wall(a, b, [11, 11], [p, q], false)
/** White rails between the south track and the red path. */
export const rails: [Point, Point][] = [[[45.4, -143.3], [99, -143.3]], [[-7, -151.9], [0.2, -151.9]]]
for (const [a, b] of rails) wall(a, b, [rail(a[0]) - 0.4, rail(b[0]) - 0.4], [rail(a[0]) + 1.1, rail(b[0]) + 1.1], true)

// ---- Canopies: five folded roofs of grey metal, each on a pair of round columns ----------------------
export type Canopy = { p: Point[]; peak: Point; stem: Point }
export const canopies: Canopy[] = [
  { p: [[14.6, -151.6], [19.4, -148.2], [27.6, -148.2], [31.6, -151.9], [22.4, -154.4]], peak: [22.8, -151], stem: [23, -150.1] },
  { p: [[30.4, -150.1], [34.6, -153.4], [42.8, -153.7], [46.2, -149.2], [39.8, -146.8]], peak: [38.6, -150.6], stem: [38.6, -149.9] },
  { p: [[43.9, -153.2], [47.3, -148.2], [55.8, -148.2], [59.5, -152.2], [50.4, -154.5]], peak: [51.4, -151], stem: [51.4, -149.5] },
  { p: [[55.6, -149.5], [61.3, -153.7], [69.8, -153.7], [72.9, -148.5], [66.4, -146.8]], peak: [65.4, -150.6], stem: [65.4, -149.5] },
  { p: [[70.8, -153.3], [74.2, -148.2], [82.3, -148.2], [87.8, -151.8], [77.7, -154.5]], peak: [78.6, -151], stem: [78.4, -149.5] },
]
/** Their edges and their peaks over the platform. */
export const edge = 4.7,
  peak = 5.7
canopies.forEach(({ p, stem: [u, v] }, i) => {
  mass(`canopy-${i}`, p, top(u) + edge, top(u) + peak)
  for (const d of [-0.42, 0.42]) mass('stem', box(u + d, v, 0.44, 0.44), top(u) - 0.6, top(u) + edge)
})

// ---- A train that never left ---------------------------------------------------------------------------
/** The Stadler car at platform A: from its nose at the buffers to the one at the street. Its doors to the platform stand open. */
export const train = { u: [53.2, 94], v: [-146.65, -143.75], doors: [[61.4, 63.2], [83.8, 85.6]], engine: [71.2, 76] } as const
const [t0, t1] = train.u,
  [n0, n1] = train.v,
  inner: Point = [t0 + 2.6, t1 - 2.6]
/** Where the floor of the car lies. */
export const carFloor = (u: number) => rail(u) + step
lay('floor', [inner[0], n0, carFloor(inner[0])], [inner[1], n0, carFloor(inner[1])], [inner[1], n1, carFloor(inner[1])], [inner[0], n1, carFloor(inner[0])])
// The gap to the platform is a hand wide: one steps over it.
for (const [a, b] of train.doors) lay('floor', [a, -147.4, carFloor(a)], [b, -147.4, carFloor(b)], [b, n0, carFloor(b)], [a, n0, carFloor(a)])
const side = (v: number, from: number, to: number) => wall([from, v], [to, v], [rail(from) - 0.2, rail(to) - 0.2], [carFloor(from) + 1.05, carFloor(to) + 1.05], false)
side(n1, inner[0], inner[1])
let from = inner[0]
for (const [a, b] of [...train.doors, [inner[1], inner[1]]]) {
  side(n0, from, a)
  from = b
}
for (const [a, b] of [[t0, inner[0]], [inner[1], t1]]) mass('cab', [[a, n0], [b, n0], [b, n1], [a, n1]], 11, rail(a) + 3.4)
// The engine stands in the middle of the car, with an aisle past it.
for (const [a, b] of [[n0, n0 + 0.72], [n1 - 0.72, n1]]) mass('engine', [[train.engine[0], a], [train.engine[1], a], [train.engine[1], b], [train.engine[0], b]], 11, rail(73) + 3.6)
mass('car-roof', [[t0, n0], [t1, n0], [t1, n1], [t0, n1]], rail(73) + 2.95, rail(73) + 3.95)

// ---- What stands about -----------------------------------------------------------------------------------
export const buffers: Point[] = [[50.9, -145.2], [8.1, -154.4], [3.9, -157.7]]
for (const [u, v] of buffers) mass('buffer', box(u, v, 1.2, 2.4), 11, rail(u) + 1.1)
/** The bench of rough limestone at the plaza, with the station's name over it. */
export const bench = { u: -8.6, v: [-157.4, -151.6], deep: 1.9, high: [0.55, 1.15] } as const
mass('bench', [[bench.u - bench.deep, bench.v[0]], [bench.u, bench.v[0]], [bench.u, bench.v[1]], [bench.u - bench.deep, bench.v[1]]], 11.5, 12.85 + bench.high[1])
export const machines: [kind: 'ticket' | 'help' | 'screen', u: number, v: number][] = [['ticket', 28.4, -149.7], ['ticket', 70.6, -149.4], ['help', 12, -149.6], ['help', 88.8, -150.9], ['screen', 45.6, -150], ['screen', 60.4, -149.6]]
for (const [kind, u, v] of machines) mass(kind, box(u, v, kind === 'ticket' ? 0.9 : 0.3, kind === 'ticket' ? 0.7 : 0.3), 11, top(u) + 2.1)
export const lamps: Point[] = [[10, -149], [90.6, -149.4], [6, -162.2], [24, -162.2], [44, -161.6], [62, -161.6], [80, -161.6], [98, -161.4], [-20, -148.6], [-46, -148.6], [-72, -148.6], [20, -139.9], [56, -139.9], [90, -139.9]]
/** Yellow posts that keep cars off the tracks at Red River Street and Sabine. */
export const posts: Point[] = [[101, -155.9], [101, -152.1], [101, -147.2], [101, -143.5], [122.4, -155.7], [122.4, -151.9], [122.4, -148.3], [122.4, -144.6]]
for (const [u, v] of posts) mass('post', box(u, v, 0.18, 0.18), 10, 12.4)
/** Signals and gates where a street crosses: beside which kerb, and at which side of the tracks. */
export const gates: [u: number, v: number, turn: number][] = [[205.2, -145.4, 0], [219.8, -155.4, 3.14], [316.6, -145.2, 0], [334.6, -157.6, 3.14], [408.6, -159, 0], [429.4, -174, 3.14]]

// ---- Paths ------------------------------------------------------------------------------------------------
/** The red cycle path between the tracks and the dig. */
export const redPath: Point[] = [[-98, -143.6], [-92, -141.9], [100.4, -141.7]]
export const redWide = 3
/** On from Red River Street to the path's own bridge over the creek. */
export const redEast: Point[] = [[122.4, -142.7], [140, -143.2], [196, -143.4], [207, -142.4], [224, -142.3], [233.6, -141.6]]
/** Kerbs of the one lane that is left of Fourth Street, and its footway on the north side. */
export const laneKerbs: [Point, Point][] = [[[125, -155.95], [204.6, -155.95]], [[220.6, -155.95], [239, -156]], [[262, -156], [316, -156]], [[125.4, -161.75], [206, -161.75]]]
export const footway: [Point, Point] = [[125.4, -164.3], [206, -161.85]]
/** Street trees in long beds before the garage. */
export const treeBeds: Point[] = [[139.4, 158.4], [161, 171], [173.4, 184], [186.6, 195], [198, 204.4]]
export const plaza: Point[] = [[-97, -160.4], [-97, -143.6], [44, -143.6], [44, -148.1], [-7.2, -148.4], [-7.2, -160.4]]
/** The stones between the lane and the red path, east of Red River Street: no old paving there, and no tree. */
export function onStones(x: number, z: number) {
  if (x < 208 || x > 402 || z < 1108 || z > 1200) return false
  const [u, v] = inSite(x, z)
  return u > 123.6 && u < 316.6 && v > -155.9 && v < -145
}
/** Nor any of the walks that ran there before. */
export function byPath(x: number, z: number) {
  const [u, v] = inSite(x, z)
  return u > 123 && u < 234 && v > -150 && v < -139.4
}
const reach = [at(97, -145), at(452, -170)],
  runs = lines.flatMap(({ p }) => p.slice(1).map((b, i) => [...at(...p[i]), ...at(...b)]))
/** On a track east of the station, or on the red path where it meets Red River Street: no kerb there. */
export function onTrack(x: number, z: number, wide = 2.2) {
  if (x < reach[0][0] - 9 || x > reach[1][0] + 9 || z < 1060 || z > 1240) return false
  const [u, v] = inSite(x, z)
  if (((u > 99 && u < 109) || (u > 119 && u < 126)) && v > -144 && v < -139.8) return true
  return u > 97 && runs.some(([a, b, c, d]) => {
    const [p, q] = [c - a, d - b],
      t = Math.max(0, Math.min(1, ((x - a) * p + (z - b) * q) / (p * p + q * q)))
    return Math.hypot(x - a - p * t, z - b - q * t) < wide
  })
}
