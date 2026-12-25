import type { Point } from './world'
import type { NowRow } from './nowPlan'
import { inside } from './siteFrame'

// The electric substation beside the Seaholm plant: a yard behind a wall of
// coloured pickets. Outline and equipment follow OpenStreetMap, the City's
// aerial of early 2025 and the 2017 flight (docs/parks.md). Nothing here may
// import the renderer.

/** Heading of everything inside the yard. */
export const turn = 0.322
/** The wall, each corner with its height above the ground. */
const line: [number, number, number][] = [
  [-1116.1, 815.8, 3.7], [-1121.2, 833.7, 3.7], [-1122.9, 840.1, 3.7], [-1135.6, 851.3, 3.7], [-1149, 892, 4.1], [-1154.5, 909.4, 4.4],
  [-1122.9, 919.6, 4.4], [-1114.3, 909.2, 3.6], [-1113, 907.7, 3.5], [-1101.9, 916.7, 3.2], [-1098, 919.3, 3], [-1092.2, 919.4, 3], [-1086.8, 919.5, 3],
  [-1081, 919.6, 2.9], [-1067.3, 924, 2.6], [-1060.1, 921.9, 2.5], [-1053.7, 915.3, 2.5], [-1048.2, 898.6, 2.6], [-1043.6, 896, 2.7], [-1042.4, 890.3, 2.8],
  [-1042.1, 888.5, 2.8], [-1045.2, 883.3, 2.8], [-1034.9, 842.5, 3], [-1062.5, 833.5, 3.6], [-1086.4, 825.6, 3.7], [-1111.9, 817.3, 3.7],
]
export const yard: Point[] = line.map(([x, z]) => [x, z])
// Three gates stand open, so that nobody is shut in or out: at the drive from
// West Avenue, on the walk along the south side, and by the ring in the east.
const open = [1, 11, 20]
type Wall = { a: Point; b: Point; low: number; high: number; gate: boolean }
export const walls: Wall[] = line.map(([x, z, h], i) => {
  const [X, Z, H] = line[(i + 1) % line.length]
  return { a: [x, z], b: [X, Z], low: h, high: H, gate: open.includes(i) }
})

export const transformers: Point[] = [[-1116.6, 849.3], [-1095.5, 849.9], [-1080, 856], [-1061.7, 863.4], [-1132.8, 859.5], [-1126.8, 891], [-1111.9, 895.5], [-1091.6, 901.7]]
/** Frames of steel under the busbars. */
export const bays: Point[] = [[-1119.2, 861.2], [-1102, 868.5], [-1084, 874], [-1066.8, 879.2], [-1124.9, 878.6], [-1107.4, 883.1], [-1090.5, 888.2], [-1071.3, 892.2]]
export const breakers: Point[] = [[-1111, 864.5], [-1093.5, 869.6], [-1076.5, 876.4], [-1115.8, 880.3], [-1098.6, 886], [-1081.2, 891]]
/** Two feet, the height of the beam and of the tips. */
export const portals: [Point, Point, number, number][] = [
  [[-1110, 873.5], [-1098, 877.5], 15.4, 18.4],
  [[-1092.8, 879], [-1080.6, 883], 15.4, 18.4],
  [[-1056.5, 877.7], [-1060.2, 890.3], 15.4, 18.4],
  [[-1127, 867.5], [-1116, 871.5], 9.5, 9.5],
  [[-1076, 884.8], [-1064.5, 888.6], 9.5, 9.5],
  [[-1076.2, 902], [-1066, 896.8], 9.5, 9.5],
]
/** Poles that bring the lines in, and their heights. */
export const poles: [number, number, number][] = [[-1103, 825, 24], [-1076, 832, 28], [-1046, 892, 21], [-1064.5, 917.5, 30], [-1058, 919, 30]]
export const uprights: Point[] = [-6, -2, 2, 6].flatMap((u) => [-5.5, 0, 5.5].map((v): Point => [u, v]))
/** Sculptures outside the wall: place, width, height, and whether blue. */
export const shapes: [number, number, number, number, 0 | 1][] = [[-1116.8, 915.7, 1.7, 1.5, 0], [-1112.4, 914.5, 1.8, 1.7, 0], [-1122.6, 824.6, 1.3, 2.3, 1]]

// Metal sheds for the switchgear: base and height as the City measured them.
const sheds: [string, number, number][] = [
  ['127946', 11.1, 2.84], ['188122', 11.1, 4.28], ['221182', 11.2, 3.65], ['22548', 11.5, 4.38], ['253164', 11.1, 3], ['24728', 11.1, 4.45],
  ['274954', 11.1, 3.42], ['28679', 11, 4.07], ['321447', 11.1, 3.07], ['354101', 11.1, 3.84], ['390511', 11.1, 4.57], ['94784', 11.2, 3.69],
]
export const shedRows: Record<string, NowRow> = Object.fromEntries(sheds.map(([id, y, h]) => [id, { y, t: [[y + h, null]] }]))
export const isShed = (id: string) => Object.hasOwn(shedRows, id)

const placed = ([x, z]: Point, u: number, v: number): Point => [x + u * Math.cos(turn) - v * Math.sin(turn), z + u * Math.sin(turn) + v * Math.cos(turn)]
/** What stops a walker or a car, for the simulation's list of posts. */
export function powerPosts() {
  const out: { x: number; z: number; r: number }[] = []
  const add = ([x, z]: Point, r: number) => out.push({ x, z, r })
  for (const { a, b, gate } of walls) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.round(l / 0.42))
    if (!gate) for (let k = 0; k <= n; k++) add([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n], 0.22)
  }
  for (const p of transformers) for (const u of [-1, 1]) add(placed(p, u, 0), 1.6)
  for (const p of bays) for (const [u, v] of uprights) add(placed(p, u, v), 0.12)
  for (const p of breakers) for (const u of [-0.8, 0, 0.8]) add(placed(p, u, 0), 0.4)
  for (const [a, b] of portals) for (const p of [a, b]) add(p, 0.26)
  for (const [x, z] of poles) add([x, z], 0.36)
  for (const [x, z, w] of shapes) add([x, z], w * 0.5)
  return out
}

const side = (p: Point, q: Point, r: Point) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
const crosses = (a: Point, b: Point, c: Point, d: Point) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0
/** The square of a point's distance from a stretch. */
function off(p: Point, q: Point, r: Point) {
  const x = q[0] - p[0],
    z = q[1] - p[1],
    t = Math.max(0, Math.min(1, ((r[0] - p[0]) * x + (r[1] - p[1]) * z) / (x * x + z * z || 1))),
    u = p[0] + x * t - r[0],
    v = p[1] + z * t - r[1]
  return u * u + v * v
}
const shut = walls.filter((w) => !w.gate)
const through = (a: Point, b: Point) => shut.some((w) => crosses(a, b, w.a, w.b))
/** Whether a straight line keeps its distance from the wall. */
const clear = (a: Point, b: Point, room: number) =>
  !through(a, b) && !shut.some((w) => off(a, b, w.a) < room * room || off(a, b, w.b) < room * room || off(w.a, w.b, a) < room * room || off(w.a, w.b, b) < room * room)

type Way = { at: Point[]; far: Float64Array }
let way: Way | undefined
// Corners to walk by, a step off the wall on either side and in the gates, and
// the shortest way from each to each.
function plan(): Way {
  const at: Point[] = []
  walls.forEach(({ a, b, gate }, i) => {
    const w = walls[(i + walls.length - 1) % walls.length],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]),
      [x, z] = [(b[1] - a[1]) / l + (w.b[1] - w.a[1]) / L, -(b[0] - a[0]) / l - (w.b[0] - w.a[0]) / L],
      k = 1.15 / Math.hypot(x, z)
    for (const s of [-k, k]) at.push([a[0] + x * s, a[1] + z * s])
    if (!gate) return
    const m: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    for (const s of [-1.6, 0, 1.6]) at.push([m[0] + ((b[1] - a[1]) / l) * s, m[1] - ((b[0] - a[0]) / l) * s])
  })
  const n = at.length,
    far = new Float64Array(n * n).fill(Infinity)
  for (let i = 0; i < n; i++)
    for (let j = 0; j <= i; j++) if (i === j || clear(at[i], at[j], 0.62)) far[i * n + j] = far[j * n + i] = Math.hypot(at[i][0] - at[j][0], at[i][1] - at[j][1])
  for (let k = 0; k < n; k++)
    for (let i = 0; i < n; i++) {
      const l = far[i * n + k]
      if (l < Infinity) for (let j = 0; j < n; j++) if (l + far[k * n + j] < far[i * n + j]) far[i * n + j] = l + far[k * n + j]
    }
  return { at, far }
}
const [west, east, north, south] = [Math.min(...yard.map((p) => p[0])), Math.max(...yard.map((p) => p[0])), Math.min(...yard.map((p) => p[1])), Math.max(...yard.map((p) => p[1]))]
const near = (x: number, z: number, d: number) => x > west - d && x < east + d && z > north - d && z < south + d
export const inYard = (x: number, z: number) => near(x, z, 0) && inside(x, z, yard)
/** The next corner to walk to for whoever has the wall between them and their quarry. */
export function yardWay(m: { x: number; z: number }, target: { x: number; z: number }): Point | undefined {
  if (!near(m.x, m.z, 45) || !near(target.x, target.z, 60)) return
  const from: Point = [m.x, m.z],
    to: Point = [target.x, target.z]
  if (clear(from, to, 0.28)) return
  const { at, far } = (way ??= plan()),
    n = at.length,
    ends = at.map((p) => (through(p, to) ? Infinity : Math.hypot(p[0] - to[0], p[1] - to[1])))
  // One who hugs the wall may leave it at a slant.
  const gap = Math.sqrt(Math.min(...shut.map((w) => off(w.a, w.b, from)))),
    room = Math.min(0.5, Math.max(0.02, gap - 0.05))
  const list = at.map((p, i): [number, number] => {
    const l = Math.hypot(p[0] - from[0], p[1] - from[1])
    let rest = Infinity
    for (let j = 0; j < n; j++) rest = Math.min(rest, far[i * n + j] + ends[j])
    return [l < 0.45 ? Infinity : l + rest, i]
  })
  const next = list.sort((a, b) => a[0] - b[0] || a[1] - b[1]).find(([l, i]) => l < Infinity && clear(from, at[i], room))?.[1] ?? -1
  return next < 0 ? undefined : at[next]
}
