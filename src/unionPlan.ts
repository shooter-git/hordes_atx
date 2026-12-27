import { crossingAt, crossings, eastBank, westBank } from './lamarPlan'
import type { V } from './stadiumKit'
import type { Point } from './world'

// The Union Pacific line from North Lamar over Lady Bird Lake and Barton
// Springs Road: the track, its two bridges, the walls that hold its bank. All
// of it is measured from the 2017 flight, the City's aerial of January 2025 and
// street photographs up to December 2026: see docs/union-pacific.md. Heights are
// metres above the lake. Nothing here may import the renderer.

/** A straight bridge: s runs along it from the north, d to the west of the line on the map. */
export class Frame {
  readonly length: number
  readonly u: Point
  constructor(
    readonly a: Point,
    b: Point
  ) {
    this.length = Math.hypot(b[0] - a[0], b[1] - a[1])
    this.u = [(b[0] - a[0]) / this.length, (b[1] - a[1]) / this.length]
  }
  at(s: number, d: number): Point {
    const [x, z] = this.u
    return [this.a[0] + x * s - z * d, this.a[1] + z * s + x * d]
  }
  of(x: number, z: number): Point {
    const [u, w] = this.u,
      [a, b] = [x - this.a[0], z - this.a[1]]
    return [a * u + b * w, b * u - a * w]
  }
}
/** OSM ways 170833594 and 170833595. */
export const lake = new Frame([-1300.53, 887.43], [-1478.71, 1235.95])
export const road = new Frame([-1637.05, 1545.95], [-1656.21, 1583.37])
/** The track lies this far off the mapped line. */
export const centre = -1.25

/** Where feet stand on the ties. */
export const lakeDeck = 14.1
export const roadDeck = (s: number) => 13.1 + (0.25 * s) / road.length
/** The faces of the abutments, along each bridge. */
export const lakeEnds: Point = [-17, 390]
export const roadEnds: Point = [0.6, 41.3]
/** Twelve spans of 31 m hang between two girders one walks between; short ones lead on to them at both ends. */
export const piers = [0.5, 31.5, 62.5, 94, 124.5, 155.5, 186.5, 217.5, 248.5, 279.5, 310.5, 341.5, 372.5]
export const girders = { sides: [centre - 2.5, centre + 2.5], half: 0.2, lo: 13.05, hi: 16.05 }
/** The spans at the ends lie on girders below the ties. */
export const approach = { sides: [centre - 1.95, centre + 1.95], lo: 11.55, hi: 13.75 }
export const pier = { half: 1.35, from: -5.9, to: 3.4, top: 12.3, foot: -3 }
/** The roof over the street that keeps what falls from the bridge off it. */
export const canopy = { s: [-16.3, -2.7] as Point, d: [-6.4, 6.2] as Point, y: 11.1, posts: { s: [-15.9, -12.7, -2.95], d: [-6.1, -3.1, 0, 3, 5.9] } }
export const roadPiers = [10.9, 29.4]
export const roadGirder = { half: 1.5, lo: 11.15, ends: 11.85 }

/** A wall that holds the bank: places along its face with the level of its cap, and which way the earth lies from each. */
export type Hold = { id: 'north' | 'south' | 'above' | 'below' | 'street' | 'plaza' | 'stairs'; p: V[]; back: Point[]; fence: boolean }
/** How far behind a face the earth is laid by hand. */
export const depth = 7.5
const across = (f: Frame, way: number, list: [number, number, number][]): Pick<Hold, 'p' | 'back'> => ({
  p: list.map(([s, d, y]) => {
    const [x, z] = f.at(s, d)
    return [x, y, z]
  }),
  back: list.map(() => [f.u[0] * way, f.u[1] * way]),
})

// The wall along Walter Seaholm Drive folds like a screen: its corners by the
// walk stand 6.6 m apart, with a flat stretch 2.35 m back between each two.
const tips: [number, number, number][] = [
  [-1263.1, 772.4, 12.5], [-1263.2, 779.2, 12.5], [-1262.8, 785.9, 12.5], [-1262, 792.4, 12.5],
  [-1261.4, 799.3, 12.5], [-1261.1, 806.1, 12.5], [-1260.8, 812.7, 12.5], [-1260.9, 819.3, 12.5],
  [-1261.1, 825.9, 12.5], [-1261.7, 832.5, 12.5], [-1262.6, 839.1, 12.45], [-1263.8, 845.6, 12.35],
  [-1265.4, 852.2, 12.1], [-1267.2, 858.7, 11.5], [-1269.1, 865.4, 10.1], [-1271.1, 871.8, 8.8],
]
const fold = 2.35,
  /** Its concrete top reaches as far back as this. */
  cap = 3.7
/** Away from the street at a corner. */
const inward = tips.map((_, i): Point => {
  const [a, b] = [tips[Math.max(0, i - 1)], tips[Math.min(tips.length - 1, i + 1)]],
    l = Math.hypot(b[0] - a[0], b[1] - a[1])
  return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]
})
/** The face from north to south, and the line where the concrete ends behind it, place by place. */
export const screen: { face: V; rear: V; back: Point; tip: boolean }[] = []
const north: [number, number, number][] = [[-1265.3, 763.4, 10.9], [-1265.5, 769.6, 12.3]]
for (const [x, z, y] of north) screen.push({ face: [x, y, z], rear: [x - 1.35, y, z], back: [-1, 0], tip: false })
tips.forEach(([x, z, y], i) => {
  const [u, w] = inward[i]
  screen.push({ face: [x, y, z], rear: [x + u * cap, y, z + w * cap], back: [u, w], tip: true })
  const next = tips[i + 1]
  if (!next) return
  for (const [t, level] of [[0.39, y], [0.62, next[2]]]) {
    const n: Point = [u + (inward[i + 1][0] - u) * t, w + (inward[i + 1][1] - w) * t],
      p: Point = [x + (next[0] - x) * t, z + (next[1] - z) * t],
      rear = (k: number) => [x + u * k + (next[0] + inward[i + 1][0] * k - x - u * k) * t, z + w * k + (next[1] + inward[i + 1][1] * k - z - w * k) * t]
    const [a, b] = rear(cap)
    screen.push({ face: [p[0] + n[0] * fold, level, p[1] + n[1] * fold], rear: [a, level, b], back: n, tip: false })
  }
})

// Across the street the plaza of the old power plant ends at a wall over its
// garage. A stair leads up on to it at the southern end: s runs down the stair,
// and d is to the street's side of the wall.
export const stair = new Frame([-1255.6, 874], [-1258.6, 885.44])
export const terrace = { from: -34, y: 11.35, cap: 11.45, wide: 4.3, end: 12.3 }
/** Its two flights with a landing between them, from the top. */
export const treads: Point[] = [[0, terrace.y], [4.4, 9.95], [7.2, 9.95], [11.8, 8.25]]
export function stairY(s: number) {
  const i = treads.findIndex(([t]) => t >= s),
    j = i < 0 ? treads.length - 1 : Math.max(1, i),
    [[a, y], [b, Y]] = [treads[j - 1], treads[j]]
  return y + (Y - y) * Math.max(0, Math.min(1, (s - a) / (b - a)))
}
const east: Point = [stair.u[1], -stair.u[0]],
  /** A corner of the plaza by its distance down and across the stair. */
  rim = (s: number, d: number): V => {
    const [x, z] = stair.at(s, d)
    return [x, terrace.cap, z]
  }
/** Paving that lies across the wall ends on both sides of it, and none covers the stair. */
export function cutAtTerrace(p: Point[]): Point[][] {
  if (p.every(([x, z]) => x < -1266 || x > -1240 || z < 838 || z > 892)) return [p]
  const { from, wide, end } = terrace,
    /** What of it lies on one side of a line down (0) or across (1) the stair. */
    part = (q: Point[], k: 0 | 1, at: number, way: number) => {
      const out: Point[] = []
      q.forEach((b, i) => {
        const a = q[(i + q.length - 1) % q.length],
          [m, n] = [(a[k] - at) * way, (b[k] - at) * way]
        if (m >= 0 !== n >= 0) out.push([a[0] + ((b[0] - a[0]) * m) / (m - n), a[1] + ((b[1] - a[1]) * m) / (m - n)])
        if (n >= 0) out.push(b)
      })
      return out
    },
    q = p.map(([x, z]) => stair.of(x, z)),
    by = part(part(q, 0, from, 1), 0, 0, -1),
    on = part(part(q, 0, 0, 1), 0, end, -1)
  return [part(q, 0, from - 0.3, -1), part(q, 0, end + 0.2, 1), part(by, 1, 0.04, 1), part(by, 1, -0.04, -1), part(on, 1, 0.3, 1), part(on, 1, -wide - 0.04, -1)]
    .filter((r) => r.length > 2)
    .map((r) => r.map(([s, d]) => stair.at(s, d)))
}

export const holds: Hold[] = [
  { id: 'plaza', fence: false, p: [terrace.from, -27, -20.5, -13.5, -7, 0].map((s) => rim(s, 0)), back: Array(6).fill(east) },
  {
    id: 'stairs',
    fence: false,
    // Its last stretch lies inside the power plant.
    p: [rim(0, -terrace.wide), rim(4, -terrace.wide), rim(terrace.end, -terrace.wide), rim(terrace.end, -12.5)],
    back: [east, east, [(east[0] - stair.u[0]) * Math.SQRT1_2, (east[1] - stair.u[1]) * Math.SQRT1_2], [-stair.u[0], -stair.u[1]]],
  },
  {
    id: 'north',
    fence: true,
    ...across(lake, -1, [[-23.5, 15, 8.9], [-20.5, 10.5, 9.6], [-18.3, 6.5, 11.2], [-17, 2.8, 14], [-17, -4.3, 14], [-17.3, -7.4, 12.2], [-19, -10, 10.4], [-20.7, -12.5, 9]]),
  },
  {
    id: 'south',
    fence: false,
    ...across(lake, 1, [[394, 13.5, 7.2], [391.5, 8, 8.8], [390, 5.3, 10.9], [390, 1.6, 13.95], [390, -4.1, 13.95], [390, -6, 12.8], [390.3, -8.5, 9.8], [391.2, -11, 8.2], [393, -14, 7]]),
  },
  { id: 'above', fence: false, ...across(road, -1, [[-0.6, 4.6, 10.8], [0.6, 3, 11.6], [0.6, 1.1, 12.95], [0.6, -3.6, 12.95], [0.6, -5, 12.3], [-0.6, -6.8, 10.9]]) },
  { id: 'below', fence: false, ...across(road, 1, [[43.6, 5.4, 10.9], [42.6, 3.2, 11.7], [41.3, 1.1, 13.25], [41.3, -3.6, 13.25], [42.6, -5.6, 12.1], [43.6, -7.4, 12]]) },
  { id: 'street', fence: false, p: screen.map((q) => q.face), back: screen.map((q) => q.back) },
]

/** The strips of earth behind the walls, each piece with four corners in turn: along the wall, then back along where the ground takes over. */
export function strips(): { hold: Hold; p: Point[] }[] {
  const out: { hold: Hold; p: Point[] }[] = []
  for (const hold of holds) {
    const line = hold.id === 'street' ? screen.map((q) => q.rear) : hold.p
    for (let i = 1; i < line.length; i++) {
      const [a, b, m, n] = [line[i - 1], line[i], hold.back[i - 1], hold.back[i]]
      out.push({ hold, p: [[a[0], a[2]], [b[0], b[2]], [b[0] + n[0] * depth, b[2] + n[1] * depth], [a[0] + m[0] * depth, a[2] + m[1] * depth]] })
    }
  }
  return out
}

// The middle of the track with the level of its bed, from the laser scan: the
// line on the map lies up to a metre and a half off it.
type Place = [number, number, number]
/** The bed on the deck over North Lamar. */
export const overDeck = crossings[0].y + 0.04
/** The piece there, from the west to the east, with the level of the banks from the street's own plan. */
export const overLamar: Place[] = [-43, -36, -29, -22.5, -16.5, 0, 8, 16.5, 23, 29.5, 36, 43].map((d) => {
  const [rail] = crossings,
    s = 149.6 - 0.085 * d
  return [...crossingAt(rail, 149.6, d), Math.abs(d) < 16.4 ? overDeck : d < 0 ? westBank(s, d) : eastBank(s, d)]
})
// One fair curve through the places of the scan, 0.6 m off them at most and
// 0.3 m by the lake: it leaves the bridge at North Lamar and comes to the great
// girders in their own direction, and turns with a radius of some 140 m between them. As in
// the aerial photograph it still turns on the short span over the street.
const lamar: Place[] = [
  overLamar[overLamar.length - 1],
  [-1398.68, 659.23, 12.74], [-1380.67, 669.31, 12.77], [-1362.66, 679.39, 12.78], [-1345.1, 690.21, 12.8],
  [-1328.79, 702.83, 12.8], [-1314.42, 717.61, 12.82], [-1302.28, 734.29, 12.85], [-1292.56, 752.47, 12.89], [-1285.45, 771.83, 13],
  [-1281.04, 791.97, 13.16], [-1279.5, 812.53, 13.38], [-1280.87, 833.11, 13.65], [-1285.02, 853.31, 13.89],
  [...lake.at(lakeEnds[0], -0.9), lakeDeck - 0.07],
]
const gardens: Place[] = [
  [-1486.8, 1254.3, 13.96], [-1495.8, 1272.1, 13.9], [-1504.8, 1290, 13.8], [-1514, 1307.8, 13.69], [-1523.1, 1325.5, 13.58],
  [-1532.2, 1343.4, 13.47], [-1541.3, 1361.2, 13.38], [-1550.4, 1379, 13.27], [-1559.5, 1396.8, 13.19], [-1568.5, 1414.7, 13.11],
  [-1577.7, 1432.4, 13.04], [-1586.8, 1450.2, 12.98], [-1595.9, 1468, 12.94], [-1605, 1485.9, 12.92], [-1614.1, 1503.7, 12.93],
  [-1623.2, 1521.5, 12.98],
]
const beyond: Place[] = [
  [-1664.2, 1601.8, 13.41], [-1673.3, 1619.6, 13.51], [-1682.4, 1637.4, 13.6], [-1691.5, 1655.2, 13.68], [-1700.6, 1673, 13.76],
  [-1709.7, 1690.8, 13.82],
]
/** On the middle of a bridge, or in line with it. The rails lie lower on its timber than on a tie in the stones. */
const place = (f: Frame, s: number, y: number): Place => [...f.at(s, centre), y - 0.07]
/**
 * A bend laid through places, every four metres or so: a natural spline, so that it turns more and
 * less by degrees and nowhere at once. It comes from a place before them and makes for one behind.
 */
function bend(p: Place[], before?: Place, after?: Place, by = 4): Place[] {
  const q = [...(before ? [before] : []), ...p, ...(after ? [after] : [])],
    n = q.length,
    l = q.slice(1).map((b, i) => Math.hypot(b[0] - q[i][0], b[1] - q[i][1])),
    out: Place[] = [],
    // How fast it turns at each place, along each axis.
    turn = [0, 1, 2].map((j) => {
      const c = [0],
        d = [0],
        m = Array<number>(n).fill(0)
      for (let i = 1; i < n - 1; i++) {
        const w = 2 * (l[i - 1] + l[i]) - l[i - 1] * c[i - 1]
        c[i] = l[i] / w
        d[i] = (6 * ((q[i + 1][j] - q[i][j]) / l[i] - (q[i][j] - q[i - 1][j]) / l[i - 1]) - l[i - 1] * d[i - 1]) / w
      }
      for (let i = n - 2; i > 0; i--) m[i] = d[i] - c[i] * m[i + 1]
      return m
    }),
    first = before ? 1 : 0
  for (let i = first; i < first + p.length - 1; i++) {
    const k = Math.max(1, Math.round(l[i] / by))
    for (let e = 0; e < k; e++) {
      const t = e / k,
        r = 1 - t
      out.push([0, 1, 2].map((j) => q[i][j] * r + q[i + 1][j] * t + ((r ** 3 - r) * turn[j][i] + (t ** 3 - t) * turn[j][i + 1]) * l[i] ** 2 / 6) as Place)
    }
  }
  return [...out, p[p.length - 1]]
}
const abut = lamar[lamar.length - 1],
  girder = place(lake, piers[0], lakeDeck)
/** The three stretches that lie on the ground, each from north to south. */
export const lines: Place[][] = [
  bend(lamar, [...crossingAt(crossings[0], 149.6, 22.4), lamar[0][2]], girder),
  bend([place(lake, lakeEnds[1], lakeDeck), ...gardens, place(road, roadEnds[0], roadDeck(roadEnds[0]))], place(lake, lakeEnds[1] - 20, lakeDeck), place(road, roadEnds[0] + 20, roadDeck(0))),
  bend([place(road, roadEnds[1], roadDeck(roadEnds[1])), ...beyond], place(road, roadEnds[1] - 20, roadDeck(roadEnds[1]))),
]
/** The rails on the span that leads on to the great girders: the last of the bend. */
export const lead: Place[] = bend([abut, girder], lamar[lamar.length - 2], place(lake, piers[0] + 20, lakeDeck), 2.2)
/** The line goes on past the edge of the map, on the ground as it lies there. */
export const distant: Point[][] = [
  // West of North Lamar the map has the siding, up to four metres beside the
  // main track of the photograph: eased on to it over a hundred metres.
  bend(
    [
      overLamar[0], [-1529.8, 594.8, 0], [-1565.7, 579.3, 0], [-1601.9, 564.5, 0], [-1637.8, 549, 0], [-1673.2, 532.5, 0], [-1708.4, 515.3, 0], [-1743.2, 497.4, 0], [-1777.3, 478.3, 0],
      [-1811, 458.4, 0], [-1864, 424.4, 0], [-1918, 390.4, 0], [-1955, 368.4, 0], [-1983, 354.4, 0], [-2022, 335.4, 0], [-2050, 322.4, 0], [-2117, 291.4, 0], [-2187, 259.4, 0],
    ],
    [...crossingAt(crossings[0], 149.6, -5), 0],
    undefined,
    8
  ),
  bend([beyond[beyond.length - 1], [-1819.5, 1905.5, 0], [-1931.5, 2125.5, 0], [-2035, 2328.5, 0]], undefined, undefined, 8),
].map((p) => p.map(([x, z]): Point => [x, z]))
/** The old siding by the station, in the asphalt before its platform. */
export const siding: Point[] = [[-1546, 595.6], [-1604, 568.6], [-1629, 557.2], [-1668, 539.4], [-1700, 523.6]]
/** How far a place is from the middle of the track on the ground, and the level of the bed there. */
export function toTrack(x: number, z: number): { d: number; y: number } {
  let d = Infinity,
    y = 0
  for (const line of lines)
    for (let i = 1; i < line.length; i++) {
      const [a, b, p] = line[i - 1],
        [c, e, q] = line[i],
        [u, w] = [c - a, e - b],
        t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * w) / (u * u + w * w))),
        l = Math.hypot(a + u * t - x, b + w * t - z)
      if (l < d) [d, y] = [l, p + (q - p) * t]
    }
  return { d, y }
}
/** Whether the gravel of the railway lies here, on the ground between its bridges and beside them. */
export const byTrack = (x: number, z: number) => x > -1730 && x < -1265 && z > 640 && z < 1700 && toTrack(x, z).d < 13
/** Whether somebody stands on the timber of one of the bridges, with nothing but air below. */
export function onTies(x: number, z: number, y: number) {
  if (x > -1280 || x < -1670 || z < 860 || z > 1600 || y < roadDeck(0) - 0.6) return false
  const at = (f: Frame, ends: Point, deck: (s: number) => number) => {
    const [s, d] = f.of(x, z)
    return s > ends[0] && s < ends[1] && Math.abs(d - centre) < 3 && Math.abs(y - deck(s)) < 0.6
  }
  return at(lake, lakeEnds, () => lakeDeck) || at(road, roadEnds, roadDeck)
}
/** Whether a trunk here would grow up through one of the bridges. The survey of crowns took the lake bridge for some. */
export const underTrack = (x: number, z: number) =>
  ([[lake, lakeEnds], [road, roadEnds]] as const).some(([f, [from, to]]) => {
    const [s, d] = f.of(x, z)
    return s > from && s < to && Math.abs(d - centre) < 4.6
  })
