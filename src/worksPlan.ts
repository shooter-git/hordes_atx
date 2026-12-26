import { slab, type Block, type Look, type Skin, type Slab, type V, type Wall } from './stadiumKit'
import type { Point } from './world'

// The dig for the new convention center as it stood at the end of 2026: the
// wall round it, both truck ramps, the columns, the deck of the hall with the
// ballroom's steel, and the fence with its gates. The wall's line comes from
// two of the City's own photographs of spring 2026, everything that rises out
// of the floor from the plans and the news: docs/convention-site.md tells what
// is measured and what is an estimate. Nothing here may import the renderer.
//
// u runs east along Fourth Street, v south along Trinity, in metres from the
// middle of the old hall. Levels are metres above the lake.
const c = Math.cos(0.312),
  s = Math.sin(0.312)
export const at = (u: number, v: number): Point => [51 + c * u - s * v, 1228 + s * u + c * v]
export const inSite = (x: number, z: number): Point => [(x - 51) * c + (z - 1228) * s, (z - 1228) * c - (x - 51) * s]
/** Bare rock, seventeen metres under Trinity Street. */
export const floor = -4.5
/** The deck over the hall, level with the corner of Trinity and Cesar Chavez, and what hangs under it. */
export const deck = 10.6,
  soffit = 9.3

type Rim = [u: number, v: number, street: number]
/** The wall round the dig, with the street's level beside it. */
export const rim: Rim[] = [
  [94, -138, 11.6], [94, -98, 11.25], [94, -58, 11.1], [94, -36.2, 10.8], [94, -31.6, 10.8], [94, -18, 10.55], [94, 2, 10.25], [94, 42, 10.25], [94, 52.5, 10.1],
  [70, 65, 9.5], [66, 57, 9.5], [48, 56.2, 9.5], [38, 55.8, 9.5], [32.5, 55.5, 9.5], [31, 70, 9.4], [30.5, 85, 9.2], [33.5, 99, 9.05], [26, 108, 9], [25.2, 141, 9.6],
  [3, 141, 10.05], [-33, 141, 9.9], [-57, 141, 10.1], [-81, 141, 10.7], [-81, 138, 10.8], [-81, 130, 11.1], [-81, 122, 11.35], [-81, 102, 11.9], [-81, 82, 12.35], [-81, 42, 12.5], [-81, -58, 12.4],
  [-81, -98, 12.85], [-81, -118, 13.35], [-81, -135, 13.6], [-71, -135, 13.5], [-50, -135, 13.3], [-30, -135, 13.15], [0, -135, 12.75], [26.3, -135, 12.4], [26.3, -138, 12.4], [50, -138, 12.2], [70, -138, 12],
]
export const pit: Point[] = rim.map(([u, v]) => at(u, v))
/** Which stretches of the wall are open at the top, and the level one goes through at. */
const open = new Map([[3, 10.8], [11, 1.2], [23, deck], [32, 13.45]])
/** The ramp in from Cesar Chavez, between two walls of its own, and the one out to Fourth Street. */
export const lane = { u: [38, 48], v: [166, 56, -4], y: [7.75, 1.2, floor] } as const
export const way = { u: [-80.8, -71], v: [60, -135], y: [floor, 13.45] } as const
/** What else is dug out of the ground: the first ramp, up to the street. */
export const cutting: Point[] = [at(38, 55), at(48, 55), at(48, 164.5), at(38, 164.5)]
/** The steepness of the banks of spoil the ramps lie on. */
const bank = 0.85

export const slabs: Slab[] = []
export const walls: Wall[] = []
export const blocks: Block[] = []
type Corner = [u: number, v: number, y: number]
const lift = ([u, v, y]: Corner): V => {
  const [x, z] = at(u, v)
  return [x, y, z]
}
const lay = (look: Look, ...p: Corner[]) => slabs.push(slab(p.map(lift), look))
const wall = (a: Point, b: Point, lo: number | Point, hi: number | Point, skin: Skin = 'none', rail = false) =>
  walls.push({ a: at(...a), b: at(...b), lo: typeof lo === 'number' ? [lo, lo] : lo, hi: typeof hi === 'number' ? [hi, hi] : hi, rail, skin })
const mass = (id: string, p: Point[], lo: number, hi: number, whole = false) => blocks.push({ id: `site-${id}`, p: p.map(([u, v]) => at(u, v)), lo, hi, skin: 'none', whole })
const box = (u: number, v: number, w: number, d: number): Point[] => [[u - w / 2, v - d / 2], [u + w / 2, v - d / 2], [u + w / 2, v + d / 2], [u - w / 2, v + d / 2]]

// ---- The dig ----------------------------------------------------------------------------------
lay('ramp', ...rim.map(([u, v]): Corner => [u, v, floor]))
lay('ramp', [lane.u[0], lane.v[0], lane.y[0]], [lane.u[1], lane.v[0], lane.y[0]], [lane.u[1], lane.v[1], lane.y[1]], [lane.u[0], lane.v[1], lane.y[1]])
lay('ramp', [lane.u[0], lane.v[1], lane.y[1]], [lane.u[1], lane.v[1], lane.y[1]], [lane.u[1], lane.v[2], floor], [lane.u[0], lane.v[2], floor])
lay('ramp', [way.u[0], way.v[0], floor], [way.u[1], way.v[0], floor], [way.u[1], way.v[1], way.y[1]], [way.u[0], way.v[1], way.y[1]])
/** The banks: from the top of a ramp down to the floor. */
export const banks: [Corner, Corner, Corner][] = [
  [[way.u[1], way.v[0], floor], [way.u[1] + (way.y[1] - floor) / bank, way.v[1], floor], [way.u[1], way.v[1], way.y[1]]],
  [[lane.u[1], lane.v[2], floor], [lane.u[1], lane.v[1], lane.y[1]], [lane.u[1] + (lane.y[1] - floor) / bank, lane.v[1], floor]],
  [[lane.u[0], lane.v[2], floor], [lane.u[0] - 5.2, lane.v[1], floor], [lane.u[0], lane.v[1], lane.y[1]]],
]
for (const b of banks) lay('ramp', ...b)
/** The concrete of the wall: from the floor to a beam that stands a metre over the street. */
export const parapet = 1
rim.forEach(([u, v, y], i) => {
  const [U, V, Y] = rim[(i + 1) % rim.length],
    through = open.get(i)
  wall([u, v], [U, V], floor - 0.5, through === undefined ? [y + parapet, Y + parapet] : through - 0.05, 'concrete')
})
for (const u of lane.u) wall([u, 56], [u, 158], [lane.y[1] - 0.5, 6.8], [10.5, 9.2], 'concrete')

// ---- The hall under its deck, and the steel of the ballroom on top ------------------------------
export const hall = { u: [-81.1, -22], v: [62, 141.1] } as const
const [west, east] = hall.u,
  [north, south] = hall.v
const plate: Point[] = [[west, north], [east, north], [east, south], [west, south]]
lay('floor', ...plate.map(([u, v]): Corner => [u, v, deck]))
mass('deck', plate, soffit, deck)
type Column = { u: number; v: number; lo: number; hi: number; wide: number; kind: 'cast' | 'form' | 'bars' | 'steel' }
export const columns: Column[] = []
const column = (u: number, v: number, lo: number, hi: number, wide: number, kind: Column['kind']) => {
  columns.push({ u, v, lo, hi, wide, kind })
  if (kind !== 'bars') mass(kind, box(u, v, wide, wide), lo, hi)
}
for (const u of [-62, -42.5, -23]) for (const v of [64, 90, 115, 139]) column(u, v, floor, soffit, 1.2, 'cast')
/** Two rows that will carry seventeen timber trusses over the whole width. */
export const eaves = deck + 12.8
export const posts = Array.from({ length: 9 }, (_, k) => 64 + 9.4 * k)
export const rows = [-79.2, -23.4]
for (const u of rows) for (const v of posts) column(u, v, deck, eaves, 0.55, 'steel')
/** Pads and columns come up from the south: finished, in their forms, then only the bars. */
export const pads: Point[] = []
/** Cubes of concrete that hold the braces of a form. */
export const weights: Point[] = []
for (const v of [-120, -94, -68, -42, -16, 10, 36, 64, 90, 115])
  for (const u of [-42.5, -23, -3.5, 16, 35.5, 55, 74.5]) {
    if (v >= 64 ? u < -10 || u > 20 : u > 25 && u < 60 && v > -10) continue
    pads.push([u, v])
    const order = (100 - v) / 26 + ((u * 7 + 300) % 3) * 0.9
    if (order < 4.2) column(u, v, floor, order < 2.2 ? soffit : 4.2, 1.2, 'cast')
    else if (order < 6.4) {
      column(u, v, floor, 5.4, 1.35, 'form')
      for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        weights.push([u + a * 4.2, v + b * 4.2])
        mass('weight', box(u + a * 4.2, v + b * 4.2, 1, 1), floor, floor + 0.85)
      }
    }
    else column(u, v, floor, floor + 3.2, 1, 'bars')
  }

// ---- Stairs of scaffolding, from Red River Street and from the deck -----------------------------
type Flight = { u: [number, number]; landing: [number, number]; foot: number; top: number }
export const flights: Flight[] = [
  { u: [91.7, 94.1], landing: [-36.2, -31.6], foot: -6, top: 10.8 },
  { u: [-22.05, -20.1], landing: [80, 83.6], foot: 109, top: deck },
]
for (const { u, landing, foot, top } of flights) {
  lay('floor', [u[0], landing[0], top], [u[1], landing[0], top], [u[1], landing[1], top], [u[0], landing[1], top])
  lay('stair', [u[0], landing[1], top], [u[1], landing[1], top], [u[1], foot, floor], [u[0], foot, floor])
  wall([u[1], landing[0]], [u[0], landing[0]], top - 0.2, top + 1.1, 'none', true)
  for (const e of u) {
    // Open to the street, or to the deck, along the landing.
    if (e !== (u[0] > 0 ? u[1] : u[0])) wall([e, landing[0]], [e, landing[1]], top - 0.2, top + 1.1, 'none', true)
    wall([e, landing[1]], [e, foot], [top - 0.2, floor - 0.2], [top + 1.1, floor + 1.1], 'none', true)
  }
}
/** Rails with orange net along the open sides of the deck. */
export const nets: [Point, Point][] = [[[west, north], [east, north]], [[east, north], [east, 80]], [[east, 83.6], [east, south]]]
for (const [a, b] of nets) wall(a, b, deck - 0.3, deck + 1.1, 'none', true)

// ---- What stands and lies about ---------------------------------------------------------------
/** Two stacks of the ballroom's trusses, fifty-six metres long, on their sides. */
export const trusses = [
  { u: -10, v: -81, long: 55.8, deep: 9.1, count: 9 },
  { u: -10, v: -55, long: 55.8, deep: 9.1, count: 8 },
]
export const layer = 0.42
for (const [i, t] of trusses.entries()) {
  const top = floor + 0.5 + t.count * layer
  mass(`truss-${i}`, box(t.u, t.v, t.long, t.deep), floor, top)
  lay('floor', ...box(t.u, t.v, t.long, t.deep).map(([u, v]): Corner => [u, v, top]))
}
export type Crane = { u: number; v: number; height: number; jib: number; turn: number }
/** Blue tower cranes without a peak. There are three; where each stands is an estimate. */
export const cranes: Crane[] = [
  { u: 6, v: -107, height: 58, jib: 62, turn: 2.5 },
  { u: 64.5, v: -3, height: 70, jib: 66, turn: 3.7 },
  { u: 6.2, v: 102, height: 50, jib: 60, turn: 5.6 },
]
for (const [i, k] of cranes.entries()) mass(`crane-${i}`, box(k.u, k.v, 2.2, 2.2), floor, floor + k.height)
export type Machine = 'lifter' | 'digger' | 'tipper' | 'mixer' | 'lamp' | 'cabin' | 'box' | 'forms' | 'bars' | 'tank' | 'lift' | 'sheets' | 'beams' | 'chest'
/** Length, breadth and height of each. */
export const sizes: Record<Machine, [number, number, number]> = {
  lifter: [6.2, 2.5, 2.5], digger: [5, 3.2, 3.1], tipper: [8.6, 2.6, 3.2], mixer: [8.8, 2.6, 3.7], lamp: [2.6, 1.4, 1.6],
  cabin: [18.2, 3.6, 3.5], box: [6.1, 2.44, 2.6], forms: [3.6, 1.5, 1.3], bars: [9, 1.3, 0.8], tank: [2.4, 2.4, 2.3], lift: [2.6, 1.2, 2.3],
  sheets: [6, 1.1, 0.75], beams: [9, 1.6, 0.56], chest: [1.5, 0.8, 0.95],
}
/** Kind, place, the level it stands on and which way it looks, as an angle from u towards v. */
export const machines: [Machine, number, number, number, number][] = [
  ['lifter', 26, -30, floor, 0.4], ['lifter', -58, 20, floor, 2.2], ['digger', 82, -112, floor, 2.6], ['digger', 62, 22, floor, 0.9], ['tipper', 39.8, 100, 3.86, 1.57], ['tipper', -72.7, -46, 5.26, -1.57],
  ['mixer', 6, 48, floor, 0.2], ['mixer', 60, -58, floor, 2.9], ['lamp', 28, -4, floor, 0], ['lamp', -30, -18, floor, 1.2], ['lamp', 74, -78, floor, 0.5], ['lamp', 10, 74, floor, 0.8],
  ['forms', 44, -46, floor, 0.3], ['forms', 45, -42.6, floor, 0.2], ['forms', 24, 18, floor, 1.4], ['forms', -34, 28, floor, 0.1], ['forms', 63, -86, floor, 0.4], ['bars', 26, -72, floor, 0.1], ['bars', 26, -69.8, floor, 0.12],
  ['bars', 48, -108, floor, 1.5], ['bars', 50.6, -108, floor, 1.54], ['bars', 72, 6, floor, 0.4], ['tank', 88, -64, floor, 0], ['forms', -60, 84, deck, 0.2], ['forms', -44, 118, deck, 1.3], ['bars', -52, 98, deck, 0.1],
  ['cabin', -90.4, -112, 13.2, 1.57], ['cabin', -90.4, -84, 12.5, 1.57], ['cabin', -90.4, -60, 12.3, 1.57], ['box', -92, -28, 12.2, 1.57], ['box', -92, -20.6, 12.2, 1.57], ['box', -87.4, 12, 12.3, 0.1], ['box', -92, 52, 12.5, 1.57], ['box', -92, 100, 11.9, 1.57],
  ['forms', -89, 74, 12.4, 0.3], ['bars', -88, 34, 12.4, 1.5],
  ['beams', -58, 72, deck, 0.04], ['beams', -57.4, 74.6, deck, 0.02], ['sheets', -70, 110, deck, 1.54], ['sheets', -68, 110.4, deck, 1.6], ['sheets', -40, 126, deck, 0.06], ['sheets', -34, 90, deck, 1.5],
  ['lift', -38, 96, deck, 0.7], ['lift', -66.6, 124, deck, 2.1], ['chest', -76, 90, deck, 1.57], ['chest', -76, 93, deck, 1.6], ['chest', -30, 110, deck, 0.3], ['forms', -48, 78, deck, 0.1],
]
for (const [i, [kind, u, v, y, turn]] of machines.entries()) {
  const [l, w, h] = sizes[kind],
    [p, q] = [Math.cos(turn), Math.sin(turn)]
  mass(`${kind}-${i}`, box(0, 0, l, w).map(([a, b]): Point => [u + a * p - b * q, v + a * q + b * p]), y - 0.4, y + h)
}
/** Heaps of spoil: place, how wide and how high. One walks up them. */
export const heaps: [number, number, number, number][] = [[84, 24, 7.5, 3.2], [80, 38, 5.6, 2.4], [-20, -124, 6.4, 2.6], [18, -14, 4.6, 1.8], [84, -92, 5.2, 2.1]]
export const cone = (u: number, v: number, r: number, k: number): Point => [u + r * Math.cos((k * Math.PI) / 4 + u), v + r * Math.sin((k * Math.PI) / 4 + u)]
for (const [u, v, r, h] of heaps)
  for (let k = 0; k < 8; k++) lay('ramp', [u, v, floor + h], [...cone(u, v, r, k + 1), floor], [...cone(u, v, r, k), floor])
/** Rain and ground water that stands in the hollows: only to be seen. */
export const pools: [number, number, number, number, number][] = [[70, -28, 7, 3.6, 0.4], [-12, 22, 5.4, 3, 1.2], [38, -88, 6.4, 3.2, 2], [84, 6, 3.6, 2.4, 0.2], [4, -28, 3.8, 2.2, 0.8], [-52, -30, 6, 3.4, 1.1], [-40, 76, 5, 2.6, 0.3]]

// ---- The fence, along the kerbs of what is left of the streets --------------------------------------
type Fence = { line: Rim[]; print: boolean }
/** Banners towards the streets, plain mesh towards the creek. The gaps are the gates for trucks. */
export const fences: Fence[] = [
  { print: true, line: [[-99.2, -139.6, 13.8], [-81, -139.6, 13.6]] },
  { print: true, line: [[-70.8, -139.6, 13.5], [-50, -139.6, 13.3], [-10, -139.6, 12.9], [30, -139.6, 12.35], [70, -139.6, 12], [94, -139.6, 11.55], [107.5, -139.6, 11.3]] },
  { print: true, line: [[107.5, -139.6, 11.3], [107.5, -98, 11], [107.5, -58, 10.8], [107.5, -37, 10.6]] },
  { print: true, line: [[107.5, -30.8, 10.5], [107.5, -10, 10.1], [107.5, 22, 9.7], [107.5, 48, 9.3]] },
  { print: false, line: [[107.5, 57, 9.2], [96, 58.4, 9.5], [80, 64, 9.6], [70, 70, 9.3], [62, 80, 9.2], [57, 100, 8.8], [55.5, 130, 8.5], [56, 158, 7.2], [56, 167.5, 7.5]] },
  { print: true, line: [[37, 167.5, 8], [15, 167.5, 8.4], [-17, 167.5, 8.8], [-49, 167.5, 9.3], [-81, 167.5, 9.95], [-99.2, 167.5, 10.4]] },
  { print: true, line: [[-99.2, 167.5, 10.4], [-99.2, 138.4, 11.1]] },
  { print: true, line: [[-99.2, 129.6, 11.3], [-99.2, 82, 12.3], [-99.2, 42, 12.4], [-99.2, -20, 12.15], [-99.2, -37.8, 12.2]] },
  { print: true, line: [[-99.2, -46.2, 12.2], [-99.2, -78, 12.45], [-99.2, -118, 13.3], [-99.2, -139.6, 13.8]] },
]
export const tall = 2.1
for (const { line } of fences) for (let i = 1; i < line.length; i++) wall([line[i - 1][0], line[i - 1][1]], [line[i][0], line[i][1]], [line[i - 1][2] - 1, line[i][2] - 1], [line[i - 1][2] + tall, line[i][2] + tall], 'none', false)
/** Boards across the closed lanes and drums along them, after the City's traffic plan of August 2026: Trinity is shut from Fourth to Second, one lane is left on Red River and on Trinity below Second. */
export const boards: [number, number, number][] = [[-106.4, -143.4, 0], [-102, -143.4, 0], [-106.6, 60.4, 0], [-102.4, 60.4, 0], [110.6, -136, 0], [110.8, 57.4, 0]]
export const drums: Point[] = [
  ...Array.from({ length: 12 }, (_, k): Point => [-103.6, 66 + 8.6 * k]),
  ...Array.from({ length: 24 }, (_, k): Point => [112.6, -131 + 8 * k]),
  ...Array.from({ length: 16 }, (_, k): Point => [-96 + 8.4 * k, 172.2]),
]
/** Signs that name the site, on the banners: which fence, how far along it. */
export const names: [number, number][] = [[1, 40], [1, 120], [2, 30], [2, 78], [3, 50], [5, 60], [7, 60], [7, 130], [8, 40]]

// ---- The corner towards the creek, from which the old hall's terrace has gone ------------------------
/** The ground there came down to the level of Cesar Chavez; its slope to the creek is as it was. */
export const byCorner = (x: number, z: number) => {
  if (x < 20 || x > 118 || z < 1282 || z > 1412) return false
  const [u, v] = inSite(x, z)
  return u > 24 && u < 84 && v > 50 && v < 164
}
export function corner(x: number, z: number, h: number) {
  const [u, v] = inSite(x, z)
  const soil = 9.5 - (v - 56) * 0.012 + Math.max(0, v - 148) * 0.15 + Math.max(0, u - 66) * 0.12
  return Math.min(h, soil)
}

/** Where the dig, its fence and the station took what the street had: trees, walks and old lots. */
export function siteCleared(x: number, z: number) {
  if (x < -110 || x > 200 || z < 1030 || z > 1425) return false
  const [u, v] = inSite(x, z)
  if (v < -139.4) return v > -163.2 && u > -99 && u < (v < -150 ? 99.8 : 108)
  return u > -99.5 && (v < 56.3 ? u < 107.4 : u < 60 && v < 167.4)
}
