import type { Point } from './world'

// Barton Springs Pool and its bathhouse as they stand in late 2026: outlines,
// levels, walls and water, for the simulation and the picture alike. Edges and
// heights are the 2017 lidar's, metres above the lake, checked against the
// City's aerial of 2025. What is measured and what is guessed: docs/barton-springs.md.

/** The ground of the pool, drawn and walked by outlines of its own. Its sides lie on the park's ten metre squares. */
export const frame = { x: -3130, z: 1150, X: -2790, Z: 1260 }
/** The pool as it is kept, a foot below its lowest walk. */
export const waterline = 1.6
/** Where a swimmer's feet are, as deep below the water as in the lake. */
export const swimLevel = waterline - 0.7
/** The dressing rooms, the hall and the porch are on one floor. */
export const floorLevel = 7.7

type Level = (x: number, z: number) => number
type Way = [x: number, z: number, y: number][]
const flat =
  (y: number): Level =>
  () =>
    y
/** A height that changes from east to west only. */
const byX = (stops: Point[]): Level => (x) => {
  if (x <= stops[0][0]) return stops[0][1]
  for (let i = 1; i < stops.length; i++) {
    const [a, h] = stops[i - 1],
      [b, k] = stops[i]
    if (x <= b) return h + ((k - h) * (x - a)) / (b - a)
  }
  return stops[stops.length - 1][1]
}
/** The height of the nearest point of a line. */
const along =
  (line: Way): Level =>
  (x, z) => {
    let best = Infinity,
      y = 0
    for (let i = 1; i < line.length; i++) {
      const [ax, az, ay] = line[i - 1],
        [bx, bz, by] = line[i],
        u = bx - ax,
        v = bz - az,
        t = Math.max(0, Math.min(1, ((x - ax) * u + (z - az) * v) / (u * u + v * v))),
        d = Math.hypot(ax + u * t - x, az + v * t - z)
      if (d < best) {
        best = d
        y = ay + (by - ay) * t
      }
    }
    return y
  }
/** The outline of a way that is as wide on both sides. */
export function ribbon(line: readonly (readonly number[])[], half: number): Point[] {
  const side = (s: number) =>
    line.map(([x, z], i): Point => {
      const [ax, az] = line[Math.max(0, i - 1)],
        [bx, bz] = line[Math.min(line.length - 1, i + 1)],
        l = Math.hypot(bx - ax, bz - az)
      return [x - ((bz - az) / l) * half * s, z + ((bx - ax) / l) * half * s]
    })
  return [...side(1), ...side(-1).reverse()]
}

/** The water's edge along the north walk, from the lower dam to the upper. */
export const northEdge: Point[] = [
  [-2828.2, 1164.9], [-2850, 1170.8], [-2880, 1179.5], [-2900, 1185], [-2925, 1191.8], [-2950, 1198.9], [-2952.6, 1199.7],
  [-2953, 1200.6], [-2962.2, 1203.2], [-2962.8, 1202.7], [-2968, 1204.4], [-2980, 1208.3], [-2991, 1211.9], [-3000, 1215.7],
  [-3003.6, 1217], [-3004.2, 1218.4], [-3014.2, 1219.7], [-3014.9, 1219.2], [-3021, 1220.5], [-3040, 1222.8], [-3061, 1224.2],
  [-3070, 1224.8], [-3095, 1225.6], [-3109, 1225.9],
]
/** Under the cliff, from the upper dam to the ledge by the diving board. */
export const cliffEdge: Point[] = [
  [-3109, 1249.8], [-3096, 1250.8], [-3090, 1251.2], [-3080, 1251], [-3070, 1250.6], [-3062, 1249], [-3056, 1247.2],
  [-3050, 1245], [-3040, 1244.6], [-3030, 1245.4], [-3020, 1245], [-3010, 1245.2], [-3000, 1244.8], [-2994, 1242], [-2989, 1240.6],
  [-2985.5, 1242],
]
const boardEdge: Point[] = [
  [-2980, 1239.4], [-2975, 1234.6], [-2969.8, 1229], [-2969, 1223.8], [-2966, 1220], [-2963.2, 1218.4], [-2961, 1221.5], [-2958, 1225],
]
/** Along the south walk, from the diving board to the lower dam. */
export const southEdge: Point[] = [
  [-2950, 1224.8], [-2925, 1221.6], [-2900, 1218.7], [-2880, 1215], [-2850, 1211.6], [-2823.1, 1208.9],
]
const damFace: Point[] = [
  [-2823.4, 1206], [-2825.1, 1190], [-2826.7, 1178],
]
export const pool: Point[] = [...northEdge, ...cliffEdge, ...boardEdge, ...southEdge, ...damFace]

const northBack: Point[] = [
  [-3109, 1214], [-3111.3, 1212.4], [-3107.2, 1210.4], [-3094, 1221.8], [-3070, 1221.8], [-3040, 1218.8], [-3021, 1216], [-3014, 1215.2],
  [-3009, 1213], [-3000, 1212], [-2991, 1207.8], [-2980, 1204.1], [-2968, 1199.6], [-2960.6, 1196.4], [-2956.8, 1196.1], [-2950, 1195.2],
  [-2925, 1187.6], [-2900, 1180.7], [-2880, 1175.6], [-2850, 1166.6], [-2829, 1161.3], [-2828.4, 1161.2],
]
const southBack: Point[] = [
  [-2821.4, 1213], [-2850, 1214.7], [-2880, 1218.5], [-2900, 1221.7], [-2925, 1224.7], [-2950, 1228.9],
]
const northLevel = byX([
  [-3109, 3.3], [-3095, 3.1], [-3070, 2.86], [-3040, 2.62], [-3020, 2.4], [-3000, 2.3], [-2968, 2.15], [-2950, 2.08], [-2925, 2.02],
  [-2900, 1.97], [-2880, 1.91], [-2850, 1.87], [-2828, 1.98],
])
/** Up from the diving board to the shoulder of the cliff, paved. */
const shoulder: Way = [
  [-2950, 1227, 2.19], [-2957, 1227, 2.2], [-2963, 1231, 2.8], [-2968, 1234.4, 3.1], [-2974, 1239.6, 3.9], [-2980, 1244.4, 4.15], [-2988, 1247.4, 4.4],
]
/** A shelf of the limestone, by which one can walk round under the brink. */
export const shelf: Way = [
  [-2986, 1247.2, 4.35], [-3000, 1248.2, 4.4], [-3010, 1248.8, 4.6], [-3025, 1249.4, 4.7], [-3040, 1251.2, 4.5], [-3048, 1251.7, 4.7],
  [-3056, 1252.4, 4.95], [-3062, 1254, 5], [-3070, 1255, 5.2], [-3084, 1254.5, 4.9], [-3096, 1254, 3.5], [-3104, 1252.4, 3.4], [-3111.5, 1252, 3.45],
]
/** Two flights from the lawn, and four into the water, each from its top step to its bottom one. */
export const lawnStairs: { line: Way; half: number }[] = [
  { line: [[-3016.4, 1197.6, 7.15], [-3013.1, 1205, 4.95], [-3012.5, 1206.4, 4.95], [-3009.4, 1213.4, 2.34]], half: 1.9 },
  { line: [[-2959.6, 1185.8, 7.1], [-2959.2, 1190.2, 4.85], [-2959.1, 1191.6, 4.85], [-2958.8, 1196.5, 2.12]], half: 1.8 },
]
export const poolStairs: { line: Way; half: number }[] = [
  { line: [[-3003.9, 1217.8, 2.32], [-3000.2, 1216.5, 1], [-2997.4, 1215.3, 0.1]], half: 0.65 },
  { line: [[-3014.5, 1220.3, 2.35], [-3018.4, 1221, 1], [-3021.4, 1221.5, 0.1]], half: 0.65 },
  { line: [[-2952.8, 1200.3, 2.09], [-2949.2, 1199.3, 1], [-2946.4, 1198.5, 0.1]], half: 0.6 },
  { line: [[-2962.4, 1203.4, 2.14], [-2966, 1204.5, 1], [-2968.8, 1205.4, 0.1]], half: 0.6 },
]

/** The bathhouse's own directions: along its front from its north-west corner, and back towards the pool. */
const [turnX, turnZ] = [0.96363, 0.26724],
  corner: Point = [-3059.8, 1177.6]
export const house = (a: number, b: number): Point => [corner[0] + a * turnX + b * turnZ, corner[1] - a * turnZ + b * turnX]
export const inHouse = (x: number, z: number): Point => {
  const u = x - corner[0],
    v = z - corner[1]
  return [u * turnX - v * turnZ, u * turnZ + v * turnX]
}
export const houseTurn = Math.atan2(turnZ, turnX)
/** The porch round the drum: centre and radii of its edge, its posts and the glass, in the house's directions. */
export const drum = { a: 50.6, b: 9.4, r: 4.5, porch: 8, posts: 7.3 }
const porchEdge = Array.from({ length: 15 }, (_, i): Point => {
  const t = Math.PI * (1.09 + (i / 14) * 1.02)
  return [drum.a + Math.cos(t) * drum.porch, drum.b + Math.sin(t) * drum.porch]
})
const plinth: Point[] = [
  [0, 0], [26.2, 0], [26.4, -1], [46.6, -1], ...porchEdge.filter(([a, b]) => a > 46.6 && b < 13), [58.6, 13], [81, 12.9], [81.2, 24.4], [81.7, 30.4],
  [59, 30.4], [46.6, 31], [46.6, 20], [26.4, 20], [26.4, 18], [0, 18],
]
const terrace: Point[] = [
  [59, 30.4], [81.7, 30.4], [90.8, 30.2], [90.8, 35], [58.6, 35], [46.4, 35], [46.4, 31], [46.6, 31],
]
export const terraceLevel = 7.4

type Kind = 'walk' | 'dam' | 'step' | 'floor' | 'rock' | 'bed'
export type Floor = { id: string; kind: Kind; p: Point[]; y: Level }
/** The lowest dam has a gap where the pool spills over. */
export const spill = { from: 1185.2, to: 1188.2, y: waterline - 0.12 }
const strip = (z0: number, z1: number): Point[] => {
  const face = (z: number, back: number): Point => [-2828.2 + (z - 1164.9) * 0.1159 + back, z]
  return [face(z0, 0), face(z1, 0), face(z1, 1.6), face(z0, 1.6)]
}
/** Every made floor, the first that holds a point counting. Anywhere else the lawns' own heights go on. */
export const floors: Floor[] = [
  ...lawnStairs.map(({ line, half }, i): Floor => ({ id: 'flight' + i, kind: 'step', p: ribbon(line, half), y: along(line) })),
  ...poolStairs.map(({ line, half }, i): Floor => ({ id: 'steps' + i, kind: 'step', p: ribbon(line, half), y: along(line) })),
  { id: 'spill', kind: 'dam', p: strip(spill.from, spill.to), y: flat(spill.y) },
  { id: 'lower dam', kind: 'dam', p: strip(1161.2, 1213), y: flat(2.1) },
  { id: 'upper dam', kind: 'dam', p: [[-3111.3, 1212.4], [-3109, 1213.2], [-3109, 1251], [-3111.3, 1251]], y: flat(3.5) },
  { id: 'north walk', kind: 'walk', p: [...northEdge, ...northBack], y: (x, z) => northLevel(x, z) + Math.max(0, 1221.5 - z) * (x < -3090 ? 0.035 : 0) },
  { id: 'board', kind: 'walk', p: [[-2958, 1225], [-2961, 1221.5], [-2963.2, 1218.4], [-2966, 1220], [-2969, 1223.8], [-2968.4, 1229.8], [-2963, 1226.6]], y: flat(1.95) },
  { id: 'lower ledge', kind: 'walk', p: [[-2963, 1226.6], [-2968.4, 1229.8], [-2969.8, 1229], [-2975, 1234.6], [-2980, 1239.4], [-2985.5, 1242], [-2985, 1244], [-2978.4, 1241.4], [-2973, 1236.6], [-2968, 1231.4]], y: along([[-2965, 1228, 1.95], [-2975, 1236, 2.05], [-2985, 1243, 2.5]]) },
  { id: 'shoulder', kind: 'walk', p: [[-2950, 1224.8], [-2958, 1225], [-2963, 1226.6], [-2968, 1231.4], [-2973, 1236.6], [-2978.4, 1241.4], [-2985, 1244], [-2989.5, 1246.2], [-2989, 1248.8], [-2980, 1246.8], [-2972, 1241.8], [-2966.6, 1236.4], [-2961, 1231.8], [-2956, 1229.4], [-2950, 1228.9]], y: along(shoulder) },
  { id: 'south walk', kind: 'walk', p: [...southEdge, ...southBack], y: byX([[-2950, 2.19], [-2925, 2.15], [-2900, 2.11], [-2880, 2.07], [-2850, 2.12], [-2823, 2.1]]) },
  { id: 'shelf', kind: 'rock', p: ribbon(shelf, 1), y: along(shelf) },
  { id: 'apron', kind: 'walk', p: [[-2823.5, 1190.8], [-2808, 1189.4], [-2806.2, 1197.5], [-2806.8, 1203.6], [-2821.7, 1207.4]], y: byX([[-2822, 1.05], [-2811, 0.92], [-2806.2, 0.3]]) },
  { id: 'terrace', kind: 'floor', p: terrace.map(([a, b]) => house(a, b)), y: flat(terraceLevel) },
  { id: 'house', kind: 'floor', p: plinth.map(([a, b]) => house(a, b)), y: flat(floorLevel) },
]

/** The edge of play from the creek's south bank round behind the pool. The park's own goes on at both ends. */
export const edge: Point[] = [
  [-2672, 1206], [-2712, 1214], [-2752, 1214], [-2790, 1217], [-2806, 1226], [-2812, 1250], [-2815, 1292], [-2858, 1296], [-2898, 1300],
  [-2927, 1300], [-2942, 1285], [-2943.5, 1262], [-2951, 1251.5], [-2972, 1249.5], [-2988, 1250], [-3000, 1250.4], [-3010, 1251], [-3025, 1251.6],
  [-3040, 1253.4], [-3048, 1254], [-3056, 1254.8], [-3062, 1256.4], [-3070, 1257.3], [-3084, 1256.8], [-3096, 1256.2], [-3112, 1254.4],
  [-3130, 1252.6], [-3150, 1251], [-3163, 1244], [-3166, 1205], [-3163, 1146],
]
/** Barton Creek on up to the dam, from the last places of its south and north bank in the park's own outline. */
export const creek: Point[] = [
  [-2696, 1196.6], [-2710, 1199.6], [-2730, 1196], [-2756, 1196.6], [-2766, 1201.4], [-2776, 1201.6], [-2788, 1198.4], [-2799, 1203], [-2806.4, 1203.2],
  [-2806.4, 1197.6], [-2807.8, 1189.6], [-2823.4, 1190.6], [-2825.6, 1172], [-2824.6, 1166.4], [-2812, 1164.2], [-2803, 1163.4], [-2790, 1167.6],
  [-2782, 1166.6], [-2766, 1164.4], [-2748, 1161.8], [-2730, 1159.8], [-2708, 1158.8], [-2690, 1165.4],
]

/** Puts one line's points into another's, in place of those between two that it knows by where they are. */
const between = (ring: Point[], a: Point, b: Point, line: Point[]) => {
  const find = ([x, z]: Point) => ring.findIndex((q) => Math.hypot(q[0] - x, q[1] - z) < 0.5),
    [i, j] = [find(a), find(b)]
  return i < 0 || j < i ? ring : [...ring.slice(0, i + 1), ...line, ...ring.slice(j)]
}
export const withPool = (boundary: Point[]) => between(boundary, [-2640, 1190], [-3196, 1090], edge)
export const withCreek = (lake: Point[]) => between(lake, [-2672.5, 1163.3], [-2673.3, 1193.3], [...creek].reverse())

/** The survey's outlines that stand otherwise now: an open shelter, taken down here and built by src/springs.ts, and a shed whose height was a tree's. */
export const gone = new Set(['188558'])
export const lowered: Record<string, number> = { 122618: 3.1 }
export const inside = (x: number, z: number, p: readonly (readonly number[])[]) => {
  let is = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) is = !is
  return is
}
