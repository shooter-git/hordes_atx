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
  [-2980.6, 1239.4], [-2978.4, 1236], [-2976.6, 1233.8], [-2973.6, 1232.8], [-2971.6, 1231], [-2969.5, 1229], [-2968.4, 1228], [-2967.7, 1226.4],
  [-2966.5, 1223.6], [-2964.4, 1221.9], [-2962.7, 1221.4], [-2960.2, 1222.7], [-2957.6, 1225],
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
/** Two flights from the lawn, and four with a ramp into the water, each from its top step to its bottom one. */
export const lawnStairs: { line: Way; half: number }[] = [
  { line: [[-3016.4, 1197.6, 7.15], [-3013.1, 1205, 4.95], [-3012.5, 1206.4, 4.95], [-3009.4, 1213.4, 2.34]], half: 1.9 },
  { line: [[-2959.6, 1185.8, 7.1], [-2959.2, 1190.2, 4.85], [-2959.1, 1191.6, 4.85], [-2958.8, 1196.5, 2.12]], half: 1.8 },
]
export const poolStairs: { line: Way; half: number }[] = [
  { line: [[-3003.9, 1217.8, 2.32], [-3000.2, 1216.5, 1], [-2997.4, 1215.3, 0.1]], half: 0.65 },
  { line: [[-3014.5, 1220.3, 2.35], [-3018.4, 1221, 1], [-3021.4, 1221.5, 0.1]], half: 0.65 },
  { line: [[-2952.8, 1200.3, 2.09], [-2949.2, 1199.3, 1], [-2946.4, 1198.5, 0.1]], half: 0.6 },
  { line: [[-2962.4, 1203.4, 2.14], [-2966, 1204.5, 1], [-2968.8, 1205.4, 0.1]], half: 0.6 },
  // A ramp for wheelchairs into the shallow end.
  { line: [[-3060.6, 1224.9, 2.78], [-3052, 1224.4, 1.75], [-3046.4, 1224, 1.05]], half: 0.7 },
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
export const plinth: Point[] = [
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
/** Eliza Spring: the bed, the walk round it and the steps, each an oval, and the stream that has run open to the pool since 2017. */
export const ovals: [long: number, short: number, y: number][] = [[6.4, 3.5, 2.05], [7.5, 4.5, 2.95], [8.4, 5.3, 3.4], [8.9, 6, 3.85]]
export const oval = (long: number, short: number): Point[] =>
  Array.from({ length: 20 }, (_, i) => {
    const t = (i / 20) * Math.PI * 2,
      [u, v] = [Math.cos(t) * long, Math.sin(t) * short]
    return [-2897.4 + u * 0.868 - v * 0.497, Math.max(1150.7, 1155 + u * 0.497 + v * 0.868)]
  })
export const stream: Way = [[-2893, 1156.6, 2.05], [-2887.4, 1159.6, 2], [-2884.6, 1163.8, 1.85], [-2881, 1167.8, 1.6], [-2877.4, 1170.4, 1.45], [-2874.6, 1172.2, 1.3]]
/** Every made floor, the first that holds a point counting. Anywhere else the lawns' own heights go on. */
export const floors: Floor[] = [
  ...lawnStairs.map(({ line, half }, i): Floor => ({ id: 'flight' + i, kind: 'step', p: ribbon(line, half), y: along(line) })),
  ...poolStairs.map(({ line, half }, i): Floor => ({ id: 'steps' + i, kind: 'step', p: ribbon(line, half), y: along(line) })),
  { id: 'spill', kind: 'dam', p: strip(spill.from, spill.to), y: flat(spill.y) },
  { id: 'lower dam', kind: 'dam', p: strip(1161.2, 1213), y: flat(2.1) },
  { id: 'upper dam', kind: 'dam', p: [[-3111.3, 1212.4], [-3109, 1213.2], [-3109, 1251], [-3111.3, 1251]], y: flat(3.5) },
  { id: 'north walk', kind: 'walk', p: [...northEdge, ...northBack], y: (x, z) => northLevel(x, z) + Math.max(0, 1221.5 - z) * (x < -3090 ? 0.035 : 0) },
  { id: 'board', kind: 'walk', p: [[-2957.6, 1225], [-2960.2, 1222.7], [-2962.7, 1221.4], [-2964.4, 1221.9], [-2966.5, 1223.6], [-2967.7, 1226.4], [-2968.4, 1228], [-2962.5, 1228], [-2959.6, 1226.6]], y: along([[-2963, 1221.4, 1.77], [-2964, 1227.4, 1.97]]) },
  { id: 'lower ledge', kind: 'walk', p: [[-2962.5, 1228], [-2968.4, 1228], [-2969.5, 1229], [-2971.6, 1231], [-2973.6, 1232.8], [-2976.6, 1233.8], [-2978.4, 1236], [-2980.6, 1239.4], [-2985.5, 1242], [-2985, 1244], [-2979.6, 1244], [-2976.6, 1240.4], [-2974.4, 1236.8], [-2972.6, 1233.6], [-2969.5, 1231], [-2965.5, 1229]], y: along([[-2965, 1228, 1.97], [-2970.6, 1231, 2.15], [-2975.5, 1235.4, 2.6], [-2979, 1240, 3.1], [-2985, 1243, 3.6]]) },
  { id: 'shoulder', kind: 'walk', p: [[-2950, 1224.8], [-2957.6, 1225], [-2959.6, 1226.6], [-2962.5, 1228], [-2965.5, 1229], [-2969.5, 1231], [-2972.6, 1233.6], [-2974.4, 1236.8], [-2976.6, 1240.4], [-2979.6, 1244], [-2985, 1244], [-2989.5, 1246.2], [-2989, 1248.8], [-2980, 1246.8], [-2972, 1241.8], [-2966.6, 1236.4], [-2961, 1231.8], [-2956, 1229.4], [-2950, 1228.9]], y: along(shoulder) },
  { id: 'south walk', kind: 'walk', p: [...southEdge, ...southBack], y: byX([[-2950, 2.19], [-2925, 2.15], [-2900, 2.11], [-2880, 2.07], [-2850, 2.12], [-2823, 2.1]]) },
  { id: 'shelf', kind: 'rock', p: ribbon(shelf, 1), y: along(shelf) },
  { id: 'apron', kind: 'walk', p: [[-2823.5, 1190.8], [-2808, 1189.4], [-2806.2, 1197.5], [-2806.8, 1203.6], [-2821.7, 1207.4]], y: byX([[-2822, 1.05], [-2811, 0.92], [-2806.2, 0.3]]) },
  { id: 'stream', kind: 'bed', p: ribbon(stream, 1), y: along(stream) },
  ...ovals.map(([long, short, y], i): Floor => ({ id: 'eliza' + i, kind: 'bed', p: oval(long, short), y: flat(y) })),
  { id: 'terrace', kind: 'floor', p: terrace.map(([a, b]) => house(a, b)), y: flat(terraceLevel) },
  { id: 'house', kind: 'floor', p: plinth.map(([a, b]) => house(a, b)), y: flat(floorLevel) },
]

/** The edge of play from the creek's south bank round behind the pool. The park's own goes on at both ends. */
export const edge: Point[] = [
  [-2672, 1206], [-2712, 1214], [-2752, 1214], [-2790, 1217], [-2806, 1226], [-2812, 1250], [-2815, 1292], [-2858, 1296], [-2898, 1300],
  [-2927, 1300], [-2942, 1285], [-2943.5, 1262], [-2951, 1251.5], [-2972, 1249.5], [-2988, 1250], [-3000, 1249.3], [-3010, 1249.9], [-3025, 1250.5],
  [-3040, 1252.3], [-3048, 1252.8], [-3056, 1253.5], [-3062, 1255.1], [-3070, 1256.1], [-3084, 1255.6], [-3096, 1255.1], [-3112, 1253.1],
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

/** Outlines of the survey that src/springsYard.ts draws instead: an open picnic shelter, the train's depot and the boat rental, whose height was a tree's. */
export const gone = new Set(['188558', '185461', '122618'])
export const inside = (x: number, z: number, p: readonly (readonly number[])[]) => {
  let is = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) is = !is
  return is
}

// ---- Walls, all in the house's directions: from, to, and the top above the lake ----
export type Wall = [a: number, b: number, c: number, d: number, top: number]
/** Tops of the courts, the west block, the south wing and its low end. */
export const tops = { court: 10.05, strip: 10.8, block: 12.95, wing: 12.9, end: 10.5, porch: 11.3, drum: 13.9, awning: 10.94 }
export const wallThick = 0.38
const run = (top: number, ...p: number[]): Wall[] => Array.from({ length: p.length / 2 - 1 }, (_, i) => [p[i * 2], p[i * 2 + 1], p[i * 2 + 2], p[i * 2 + 3], top])
const { court, strip: low, block, wing, end } = tops
/** The rubble limestone outside, with a gap for every way in. */
export const outer: Wall[] = [
  // The west court.
  ...run(court, 26.4, 0, 0, 0, 0, 18, 20.4, 18), ...run(court, 22.8, 18, 26.4, 18, 26.4, 14),
  // The west block, now the exhibition.
  ...run(low, 26.4, 1.8, 26.4, -1, 46.8, -1, 46.8, 1.8), ...run(block, 46.8, 1.8, 46.8, 7), ...run(block, 46.8, 11.8, 46.8, 14),
  ...run(block, 26.4, 1.8, 26.4, 7.9), ...run(block, 26.4, 10.1, 26.4, 14, 33.8, 14), ...run(block, 36.2, 14, 46.8, 14),
  // The south wing.
  ...run(wing, 46.8, 14, 49.2, 14), ...run(wing, 52, 14, 58.5, 14, 58.5, 18.7), ...run(wing, 58.5, 20.9, 58.5, 27.8), ...run(wing, 46.8, 14, 46.8, 16.2), ...run(wing, 46.8, 18.4, 46.8, 27.8),
  ...run(end, 46.8, 27.8, 46.8, 31, 51.4, 31), ...run(end, 54, 31, 58.5, 31, 58.5, 27.8),
  // The east court.
  ...run(court, 58.5, 14, 58.5, 13, 81, 13, 81, 30.4, 77, 30.4), ...run(court, 74.6, 30.4, 67, 30.4, 67, 28.5, 64.1, 28.5), ...run(court, 61.7, 28.5, 58.5, 28.5),
]
/** Thinner ones within, plastered and painted. */
export const inner: Wall[] = [
  ...run(9.75, 3, 5.4, 3, 2.9, 24, 2.9, 24, 5.4), ...[8.25, 13.5, 18.75].flatMap((a) => run(9.75, a, 2.9, a, 5.4)),
  ...run(9.75, 3.8, 12.8, 3.8, 15.4, 24, 15.4, 24, 12.8), ...[8.9, 14, 19].flatMap((a) => run(9.75, a, 15.4, a, 12.8)),
  ...run(9.75, 58.5, 17, 60.7, 17), ...run(9.75, 62.8, 17, 66, 17, 66, 13),
  ...run(9.75, 67, 18.4, 67, 15.9, 78, 15.9, 78, 18.4), ...[70.7, 74.3].flatMap((a) => run(9.75, a, 15.9, a, 18.4)),
  ...run(9.75, 67, 28.5, 67, 23.5, 70.7, 23.5), ...run(9.75, 72.8, 23.5, 81, 23.5),
  // Panels of the exhibition, to walk between.
  ...run(10, 30, 6.4, 36, 6.4), ...run(10, 40, 3.4, 40, 9),
]
/** What closes a wall over a door, and the two high walls that stand on roofs lower than their own: with the underside last. */
export const heads: [...Wall, number][] = [
  [20.4, 18, 22.8, 18, court, 9.85], [77, 30.4, 74.6, 30.4, court, 9.85], [64.1, 28.5, 61.7, 28.5, court, 9.85], [46.8, 7, 46.8, 11.8, block, 10.3],
  [26.4, 7.9, 26.4, 10.1, block, 9.9], [33.8, 14, 36.2, 14, block, 9.9], [49.2, 14, 52, 14, wing, 10.3], [58.5, 18.7, 58.5, 20.9, wing, 9.9],
  [46.8, 16.2, 46.8, 18.4, wing, 9.9], [51.4, 31, 54, 31, end, 9.9], [26.4, 1.8, 46.8, 1.8, block, 10.45], [46.8, 27.8, 58.5, 27.8, wing, 10.15],
]
/** The glass round the drum, and the thin posts of its porch. */
const onDrum = (deg: number, r: number): Point => [drum.a + Math.cos((deg * Math.PI) / 180) * r, drum.b + Math.sin((deg * Math.PI) / 180) * r]
const arc = (from: number, to: number) => {
  const n = Math.ceil((to - from) / 15)
  return Array.from({ length: n + 1 }, (_, i) => onDrum(from + ((to - from) * i) / n, drum.r))
}
/** In front and on the east side, up to the wall of the wing. Behind, and towards the exhibition, the hall ends at stone. */
export const glass: Point[][] = [arc(-148, -102), arc(-78, -44), [...arc(-20, 22), [54.75, 13.8]]]
/** From here round the back the drum is walled, as the photographs show it beside the last pane. */
export const drumBack = [30, 210]
export const porchPosts = [-168, -143, -118, -62, -37, -12, 13].map((deg) => onDrum(deg, drum.posts))
/** Awning posts over the terrace, and those of the roofed walks round the courts. */
export const awningPosts: Point[] = [60, 65, 70, 75, 80, 85, 90].map((a) => [a, 34.4])
export const courtPosts: Point[] = [
  ...[2, 8, 14, 20].flatMap((a): Point[] => [[a, 7.2], [a, 11.2]]), [60.4, 21.5], [65, 21.5], [79.3, 21.9],
]
/** What is waist-high: middle, half sides, height above the floor. */
export type Low = { a: number; b: number; u: number; v: number; h: number; look: 'counter' | 'bench' | 'case' | 'planter' | 'lockers' | 'pier' | 'bed' }
export const lows: Low[] = [
  { a: 52.95, b: 23.8, u: 2.75, v: 0.4, h: 1.08, look: 'counter' }, { a: 49.4, b: 19.4, u: 0.3, v: 1, h: 0.46, look: 'bench' }, { a: 49.4, b: 26.6, u: 0.35, v: 1.4, h: 1.9, look: 'lockers' },
  { a: 13.4, b: 9, u: 2.2, v: 1, h: 0.5, look: 'planter' }, { a: 7, b: 9, u: 1.4, v: 0.28, h: 0.46, look: 'bench' }, { a: 19.4, b: 9, u: 1.4, v: 0.28, h: 0.46, look: 'bench' },
  { a: 23.6, b: 10.6, u: 0.9, v: 0.9, h: 0.45, look: 'planter' }, { a: 71.5, b: 20.9, u: 1.4, v: 0.28, h: 0.46, look: 'bench' }, { a: 65.5, b: 24.6, u: 0.35, v: 1.4, h: 1.9, look: 'lockers' },
  { a: 77.5, b: 27, u: 1.4, v: 0.28, h: 0.46, look: 'bench' }, { a: 69.2, b: 29.6, u: 1.5, v: 0.35, h: 1.9, look: 'lockers' },
  { a: 32, b: 10.6, u: 1.1, v: 0.5, h: 1.05, look: 'case' }, { a: 43.4, b: 6.6, u: 0.5, v: 1.1, h: 1.05, look: 'case' }, { a: 36.4, b: 2.4, u: 1.4, v: 0.45, h: 1.05, look: 'case' },
  { a: 54.2, b: 10.6, u: 0.28, v: 1, h: 0.46, look: 'bench' }, { a: 47.7, b: 6.6, u: 0.2, v: 0.2, h: 1.1, look: 'case' },
  // Outside: the beds along the front, and the pier of the pool's gate.
  { a: 13, b: -1.4, u: 11, v: 0.9, h: 0.5, look: 'bed' }, { a: 36.6, b: -2.3, u: 8, v: 0.8, h: 0.5, look: 'bed' }, { a: 70, b: 11.7, u: 9.6, v: 0.9, h: 0.5, look: 'bed' },
  { a: 82.9, b: 26.1, u: 0.45, v: 0.45, h: 3, look: 'pier' },
]
/** Roofs: outline, underside and top. */
export type Roof = { p: Point[]; lo: number; hi: number }
const slab = (a: number, b: number, c: number, d: number, lo: number, hi: number): Roof => ({ p: [[a, b], [c, b], [c, d], [a, d]], lo, hi })
const c0 = tops.court,
  ringRoof = (a: number, b: number, c: number, d: number) => slab(a, b, c, d, c0 - 0.3, c0)
export const roofs: Roof[] = [
  ringRoof(-0.3, -0.3, 26.2, 1.9), ringRoof(-0.3, 1.9, 1.9, 16.1), ringRoof(-0.3, 16.1, 26.4, 18.3), ringRoof(3, 2.6, 24.2, 5.8), ringRoof(3.6, 12.4, 24.2, 15.7),
  slab(26, -1.4, 46.9, 1.8, 10.45, tops.strip), slab(26, 1.8, 47.2, 14.4, 12.5, tops.block),
  slab(46.4, 14, 58.9, 27.9, 12.45, tops.wing), slab(46.4, 27.9, 58.9, 31.4, 10.15, tops.end),
  ringRoof(58.6, 12.7, 81.3, 14.9), ringRoof(58.6, 14.9, 66.2, 17.2), ringRoof(79.1, 14.9, 81.3, 23.4), ringRoof(66.8, 15.6, 78.2, 18.8), ringRoof(58.6, 17.2, 60.6, 28.8), ringRoof(60.6, 26.6, 66.8, 28.8),
  slab(66.8, 23.2, 81.3, 30.7, 10.25, 10.6), slab(58.9, 30.7, 90.7, 34.7, 10.8, tops.awning),
]
/** The porch is a ring, open where the drum stands up through it. */
export const porchRing: Point[] = Array.from({ length: 31 }, (_, i) => onDrum(-206 + i * 7.8, drum.porch))
export const drumRoof: Roof = { p: Array.from({ length: 24 }, (_, i) => onDrum(i * 15, drum.r + 0.6)), lo: 13.55, hi: tops.drum }

// ---- Small buildings beside the pool ----
export const sheds: { id: string; p: Point[]; h: number; look: 'grill' | 'hut' | 'kiosk' | 'depot' | 'boats' }[] = [
  { id: 'grill', p: [[-2925.6, 1156.8], [-2915.6, 1155.4], [-2914, 1168], [-2924, 1169.4]], h: 10.55, look: 'grill' },
  { id: 'hut', p: [[-3075.6, 1184], [-3063, 1183.4], [-3062.8, 1187.4], [-3075.4, 1188]], h: 10.85, look: 'hut' },
  { id: 'kiosk', p: [[-3063.8, 1191.6], [-3061, 1191], [-3060.2, 1194.4], [-3063, 1195]], h: 10.2, look: 'kiosk' },
  { id: 'depot', p: [[-2915.6, 1136.6], [-2908.9, 1135.5], [-2909.7, 1131.3], [-2916.4, 1132.4]], h: 10.2, look: 'depot' },
  { id: 'boats', p: [[-2648.6, 1136.7], [-2643.7, 1136.2], [-2644.2, 1131.2], [-2649, 1131.7]], h: 6.35, look: 'boats' },
]

// ---- Fences and rails: a line on the ground, its height, and what it is ----
export type Fence = { p: Point[]; h: number; look: 'iron' | 'rail' | 'low'; closed?: boolean }
export const mainGate: [Point, Point] = [house(84, 26.2), house(87.6, 26.4)]
/** The oval of Eliza Spring and its stream down to the pool, which nobody may enter. */
export const eliza: Point[] = [
  [-2907.2, 1152.6], [-2904, 1148.4], [-2896, 1148.2], [-2889.4, 1151], [-2885.6, 1155.4], [-2884, 1160.6], [-2877.6, 1166], [-2871.4, 1170.4], [-2873, 1172.9],
  [-2876.6, 1172.6], [-2882, 1168.6], [-2888, 1163.4], [-2896, 1162.6], [-2902.6, 1160.2],
]
export const fences: Fence[] = [
  { p: [[-3055, 1194.9], [-3060.2, 1194.4]], h: 1.9, look: 'iron' },
  { p: [[-3063, 1195], [-3076, 1193], [-3098, 1195.6], [-3124, 1198.6]], h: 1.9, look: 'iron' },
  { p: [[-3126.6, 1205.8], [-3125.6, 1208.6], [-3111.6, 1211.9]], h: 1.9, look: 'iron' },
  { p: [house(81.2, 26), house(84, 26.2)], h: 1.9, look: 'iron' },
  { p: [house(87.6, 26.4), house(92, 27), [-2957, 1182.4], [-2944, 1181.2], [-2927, 1177], [-2924, 1169.6]], h: 1.9, look: 'iron' },
  { p: [[-2915.4, 1155.6], [-2907.2, 1152.6]], h: 1.9, look: 'iron' },
  { p: eliza, h: 1.5, look: 'iron', closed: true },
  { p: [[-2885.4, 1156], [-2866, 1156.6], [-2846, 1159.4], [-2832.2, 1159.2]], h: 1.9, look: 'iron' },
  { p: [[-2828.6, 1158.6], [-2826.4, 1164.2]], h: 1.9, look: 'iron' },
  { p: [[-2816.4, 1219.4], [-2809.4, 1235]], h: 1.9, look: 'iron' },
  { p: [[-2821.2, 1208.2], [-2819.2, 1214]], h: 1.9, look: 'iron' },
  { p: [[-3111, 1213.4], [-3111, 1250.8]], h: 1.05, look: 'rail' },
  // Low walls to sit on: the round bed before the gate.
  { p: Array.from({ length: 14 }, (_, i): Point => [-2952.7 + 8.5 * Math.cos((i * Math.PI) / 7), 1169.3 + 8.5 * Math.sin((i * Math.PI) / 7)]), h: 0.5, look: 'low', closed: true },
  ...lawnStairs.flatMap(({ line, half }): Fence[] => {
    const p = ribbon(line, half + 0.12)
    return [{ p: p.slice(0, 4), h: 0.95, look: 'rail' }, { p: p.slice(4).reverse(), h: 0.95, look: 'rail' }]
  }),
]

// ---- By the pool and in the playground ----
/** Lifeguards' stands: place, and the way they look over the water, clockwise from the north. */
export const stands: [x: number, z: number, look: number][] = [
  [-2911.6, 1186.7, 165], [-2863.9, 1172.9, 165], [-3007.6, 1214.3, 200], [-2969.4, 1202.4, 165],
  [-2924, 1223, -10], [-2881.3, 1216.8, -10], [-2844, 1212.6, -10],
]
/** Light masts, taller than the trees. */
export const masts: Point[] = [[-2988.4, 1203.8], [-2938.7, 1189.3], [-2894.9, 1176.8], [-3034.6, 1214.9], [-3089, 1218.4], [-2931.4, 1231.4], [-2849.6, 1216.4]]
/** A bare white frame for shade on the south lawn: its four posts in turn. */
export const bareFrame: Point[] = [[-2829.8, 1215.2], [-2827.1, 1215.2], [-2827.1, 1218.8], [-2829.8, 1218.8]]
/** The kerb between the car park and the tan paving before the bathhouse. */
export const kerb: Point[] = [[-3036, 1166.8], [-3030, 1160.6], [-3022, 1156.2], [-3010, 1153.6], [-2994, 1152.8], [-2976, 1153.8], [-2941, 1154.6], [-2928.4, 1155.2]]
/** The train as it stands at its platform, its engine first: middle, half length, half width, turn, height. */
const track = { x: -2849.4, z: 1136.1, X: -2886, Z: 1139.3 }
const along2 = (d: number): Point => {
  const l = Math.hypot(track.X - track.x, track.Z - track.z)
  return [track.x + ((track.X - track.x) * d) / l, track.z + ((track.Z - track.z) * d) / l]
}
export const train = Array.from({ length: 6 }, (_, i) => ({ at: along2(i ? 5.6 + i * 6.2 - 3 : 2.9), half: i ? 2.75 : 2.9, wide: 0.72, h: i ? 1.35 : 2.6, y: 8.02 - i * 0.13 }))
export const trainTurn = Math.atan2(track.Z - track.z, track.X - track.x)
/** The picnic shelter: its roof, whose posts stand a metre in. */
export const shelter = { p: [[-2862.7, 1143.4], [-2849.8, 1140.7], [-2848, 1149.1], [-2861.4, 1151.8]] as Point[], lo: 10.05, hi: 10.46 }
export const shelterPosts: Point[] = [[-2861.3, 1144.4], [-2855.8, 1143.2], [-2850.4, 1142], [-2849.4, 1148.2], [-2854.8, 1149.4], [-2860.2, 1150.6]]
/** Posts of the swings, the climbing towers and their roof. */
export const playPosts: Point[] = [[-2853.6, 1127.4], [-2847.2, 1125.4], [-2840.8, 1122], [-2850.4, 1117.6], [-2847.6, 1114.4], [-2839.6, 1108.4], [-2836.8, 1105.4]]
/** The miniature railway: its loop here, and its line along the creek and the lake to the other. */
export const rails: Point[] = [
  [-2798.2, 1127.9], [-2805.7, 1129], [-2833, 1120.5], [-2870.7, 1105.8], [-2885.3, 1102], [-2902.9, 1104.1], [-2916.1, 1107.4], [-2925.1, 1114.2], [-2928.7, 1119.2],
  [-2930.9, 1126.3], [-2931.4, 1130.8], [-2930.1, 1135.4], [-2924.6, 1140.2], [-2919.9, 1141.5], [-2882.1, 1139.4], [-2831, 1135.1], [-2805.7, 1129], [-2798.2, 1127.9],
]
export const line: Point[] = [
  [-2798.2, 1127.9], [-2759.4, 1123.2], [-2735.8, 1120.1], [-2694.6, 1116.8], [-2612.9, 1110], [-2593.5, 1106], [-2551.7, 1094.7], [-2532.4, 1089.9], [-2522.7, 1085.4],
  [-2513.3, 1075.9], [-2504.7, 1072.2], [-2487.5, 1069.9], [-2469.6, 1062.5], [-2448, 1045.9], [-2410.8, 1019.3], [-2331.7, 964.9], [-2197.6, 878.1], [-2132.3, 843.3],
  [-2128.1, 834.1], [-2132.1, 824.7], [-2142.1, 821.7], [-2149.5, 825.4], [-2152.2, 833.7], [-2153.5, 844.6], [-2160.1, 854.9], [-2171.1, 863.9],
]

/**
 * Trees on the cliff whose trunks would stand half in the face of a bed. The
 * survey knows them by their crowns, to half a metre or more, so each stands a
 * step from there: from where, and to where.
 */
export const byLedges: [x: number, z: number, u: number, v: number][] = [
  [-3101.5, 1256.5, -3101.6, 1256.5], [-3040.5, 1252.5, -3040.5, 1252.85], [-3048.5, 1253.5, -3049.3, 1253.8],
  [-3055.5, 1254.5, -3055.6, 1255.4], [-3031.5, 1251.5, -3031.95, 1252.75], [-3019.5, 1252.5, -3020.35, 1252.1],
  [-3002.5, 1253.5, -3002.5, 1253.75], [-3037.5, 1257.5, -3038, 1257.35], [-2994.5, 1251.5, -2995.3, 1251.55],
]
