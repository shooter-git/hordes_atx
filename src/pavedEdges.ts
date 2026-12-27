import {sideRoads} from './sideStreets'
import { avenue } from './avenuePlan'
import upper from './data/upperCongress.json'
import { seventhCuts, seventhOffset, westSeventh } from './seventhStreet'
import type { Point, Road } from './world'

// Paved Road 1329703 in the City 2023 impervious cover layer. East-west
// stations are u, north v, south v. North-south stations are v, west u,
// east u. Retain the street graph and its signal keys at both endpoints.
type Station = [number, number, number]
// How far the painted middle of the avenue lies from the map's line at the
// south end of a block, and what it gains for each metre north.
const upperLine: Record<number, [number, number]> = {
  735.7: [-0.89, 0.0062],
  635.7: [-0.43, 0.0064],
  531.5: [0.27, 0.0076],
  426.4: [1.03, -0.0047],
  [avenue(-33.05, 348)[1]]: [0.46, -0.0036],
}
function profile(
  name: string,
  start: Point,
  end: Point,
  half: number,
  survey: Station[],
  vertical = false,
  fit?:{width:number,origin:number,skew:number,id?:number}
) {
  const [x, z] = start,
    length = Math.hypot(end[0] - x, end[1] - z)
  const a = (end[0] - x) / length,
    b = (end[1] - z) / length
  const locate = (station: number, d: number): Point => {
    const [X, Z] = vertical ? avenue(d, station) : avenue(station, d)
    return [(X - x) * a + (Z - z) * b, (X - x) * b - (Z - z) * a]
  }
  const width = fit?.width ?? (
    name === 'CONGRESS AVE'
      ? 10
      : name.endsWith('2ND ST') || name.endsWith('4TH ST') || name.endsWith('3RD ST')
        ? 5.5
        : 8)
  // At the split on Seventh the graph runs through the planted bank.
  // Carry the asphalt to the end of each arm without centering on the
  // graph, or the lower pavement climbs the retaining wall.
  const split = fit?.id === 1213 || fit?.id === 1214
  const first = split || fit?.id === 352 || fit?.id === 353 ? 0 : vertical ? 9.4 : 11,
    last = split ? length : length - 9
  // Project the through lanes separately from flared parking and service
  // bays. The Third Street graph runs over the southern cycle refuges.
  const axis = (s: number) => {
    if(fit)return fit.origin+fit.skew*s
    // Fit the through lanes to ordinary sections, away from the hotel
    // drives, Brazos alley flare and the Congress loading bay.
    if (name === 'COLORADO ST' && start[1] === 1213.3) return .84+.006*s
    if (name === 'BRAZOS ST' && start[1] === 1294.6) return .244+.0087*s
    if (name === 'CONGRESS AVE' && start[1] === 1255.5) return -2.35+.0185*s
    // Sixth to Eleventh: the yellow line on the City's aerial of 2025.
    const line = name === 'CONGRESS AVE' && upperLine[start[1]]
    if (line) return line[0] + line[1] * s
    if (name === 'W CESAR CHAVEZ ST' && start[1]===1255.5) return -1.67+.0199*s
    if (name === 'E CESAR CHAVEZ ST' && start[1]===1255.5) return 1.94-.0132*s
    if (name === 'E 2ND ST') return -0.66 + 0.0026 * s
    if (name === 'W 2ND ST') return 0.68 - 0.0065 * s
    if (name === 'BRAZOS ST' && start[1] === 1192.8) return 0.72 + 0.0074 * s
    if (name === 'COLORADO ST' && start[1] === 1111.2) return 0.63 + 0.016 * s
    if (name === 'CONGRESS AVE' && start[1] === 1151.4) return -0.25 - 0.0134 * s
    if (name === 'E 3RD ST') return 5.56 - 0.0196 * s
    if (name === 'W 3RD ST') return -5.78 + 0.007 * s
    if (name === 'BRAZOS ST' && start[1] === 983.2) return 1.36 - 0.024 * s
    if (name === 'COLORADO ST' && start[1] === 901.8) return 0.83 + 0.0051 * s
    if (name === 'E 4TH ST') return -1.32 - 0.007 * s
    if (name === 'W 4TH ST') return 1.21 + 0.001 * s
    if (name === 'BRAZOS ST' && start[1] === 1089.5) return 1.08 + 0.005 * s
    if (name === 'COLORADO ST' && start[1] === 1009.1) return 2.31 - 0.014 * s
  }
  function edge(side: number) {
    const points = survey
      .map(([s, l, r]) => {
        const left = locate(s, l),
          right = locate(s, r)
        return side * (left[1] - right[1]) > 0 ? left : right
      })
      .sort((p, q) => p[0] - q[0])
    // Continue the measured section to the crosswalk before blending
    // into the intersection. Avoid steering stripes into a single knot.
    if (axis(0) != null) {
      const inner = points.filter(([s]) => s > first && s < last)
      const endAt = (s: number, d: number) => [
        s,
        side * Math.max(side * d, side * axis(s)! + half + 0.12),
      ]
      // The terminal survey points can lie several metres into a junction.
      // Sample each edge at its own cut, including oblique corner returns.
      const end = (s: number, i: number) => fit ? [s,at(points,s)] : endAt(s,points[i][1])
      return [end(first,0), ...inner, end(last,points.length-1)]
    }
    return [[first, side * width], ...points, [last, side * width]]
  }
  const low = edge(-1),
    high = edge(1)
  // Corners of the same paving ask for the same stretch over and over.
  // Look first where the last search of this line ended.
  function at(p: number[][] & { last?: number }, s: number) {
    if (s <= p[0][0]) return p[0][1]
    let i = p.last ?? 1
    if (!(s <= p[i][0] && (i === 1 || s > p[i - 1][0]))) {
      for (i = 1; i < p.length && !(s <= p[i][0]); i++);
      if (i === p.length) return p[p.length - 1][1]
      p.last = i
    }
    const a = p[i - 1],
      b = p[i]
    return a[1] + ((b[1] - a[1]) * (s - a[0])) / (b[0] - a[0])
  }
  // Keep paint parallel through parking bays, bending only where a narrower
  // section needs the lane group moved. Interpolate all strips on shared cuts.
  const knots = Array.from(new Set([0, ...low.map((p) => p[0]), ...high.map((p) => p[0]), length])).sort(
    (p, q) => p - q
  )
  const mid = knots.map((s) => {
    const l = at(low, s),
      r = at(high, s)
    // Keep through lanes straight across the two short service insets.
    const center =
      name === 'E 6TH ST'
        ? -0.64 + 0.002 * s
        : name === 'E 7TH ST'
          ? 3.12 - 0.015 * s
          : name === 'E 5TH ST'
            ? 1.98 - 0.008 * s
            : name === 'W 5TH ST'
              ? -2.2 - 0.004 * s
              : name === 'BRAZOS ST' && start[1] === 881
                ? -2.32 + 0.032 * s
                : (l + r) / 2
    const shift = axis(s)
    const terminal = shift == null ? s <= first || s >= last : s <= 0 || s >= length
    return [s, terminal ? 0 : Math.max(l + half + 0.07, Math.min(r - half - 0.07, shift ?? center))]
  })
  function offset(s: number, d: number): number {
    if (first === 0 && s < 0) s = 0
    if (split && s > length) s = length
    if (s < first || s > last) {
      if (axis(0) == null || s <= 0 || s >= length) return d
      const t = s < first ? s / first : (length - s) / (length - last)
      return d + (offset(s < first ? first : last, d) - d) * t
    }
    if (axis(0) == null && (s === first || s === last)) return d
    const side = Math.sign(d),
      curb = at(d < 0 ? low : high, s)
    if (Math.abs(d) >= width) return curb + d - side * width
    // A narrow taper or a parked-car inset moves the whole lane.
    if (first === 0) {
      const lo = at(low, s), hi = at(high, s)
      const midline = (lo + hi) / 2
      const span = Math.min(half, (hi - lo) * 0.465)
      if (Math.abs(d) <= half) return midline + (d * span) / half
      const line = midline + side * span
      return line + ((curb - line) * (Math.abs(d) - half)) / (width - half)
    }
    const center = at(mid, s)
    if (Math.abs(d) <= half) return center + d
    const line = center + half * side
    return line + ((curb - line) * (Math.abs(d) - half)) / (width - half)
  }
  const cuts = [0]
  for (const stop of knots) {
    const prev = cuts[cuts.length - 1]
    // Resolve the short grade breaks at the lower turn and the
    // approach to Eighth. Preserve all measured transverse stations.
    const bend = (fit?.id === 1273 && prev < 94 && stop > 53) || (fit?.id === 330 && stop > 89) || (fit?.id === 52 && prev < 14) ||
      (fit?.id === 1213 && stop > 94) || (fit?.id === 353 && prev < 38) ||
      (fit?.id === 147 && prev < 59) || (fit?.id === 1214 && prev < 84) ||
      (fit?.id === 147 && stop > 89) || (fit?.id === 352 && prev < 11)
    const tight = fit?.id === 359 || fit?.id === 475 || fit?.id === 699 || fit?.id === 974 || fit?.id === 274 || fit?.id === 289 || fit?.id === 273 || fit?.id === 163 || fit?.id === 466 || fit?.id === 828 || fit?.id === 463 || fit?.id === 838 || fit?.id === 100 || fit?.id === 992 || fit?.id === 1053 || fit?.id === 1054 || fit?.id === 49 || fit?.id === 55 || fit?.id === 57 || (fit?.id === 962 && prev < 38 && stop > 26) ||
      (fit?.id === 243 && prev < 69 && stop > 55) ||
      (fit?.id === 419 && prev < 44 && stop > 30) || fit?.id === 390
    const n = Math.ceil((stop - prev) / (bend ? 0.28 : tight || split ? 0.68 : 1.45))
    for (let i = 1; i <= n; i++) cuts.push(prev + ((stop - prev) * i) / n)
  }
  return { width, name, start, end, offset, cuts, first, last }
}
const congress: Point = [-271.3, 735.7],
  colorado: Point = [-397.8, 696.7],
  brazos: Point = [-140.6, 778.1]
const eastSeventh: Point = [-107.5, 676]
const fifth: Point = [-305.8, 840.8],
  westFifth: Point = [-430.7, 801],
  eastFifth: Point = [-177.5, 881]
const fourth: Point = [-337.1, 941.7],
  westFourth: Point = [-463.6, 901.8],
  eastFourth: Point = [-207.6, 983.2]
const third: Point = [-372.8, 1049.2],
  westThird: Point = [-496.8, 1009.1],
  eastThird: Point = [-241.8, 1089.5]
const second: Point = [-404.4, 1151.4],
  westSecond: Point = [-530.9, 1111.2],
  eastSecond: Point = [-276.1, 1192.8]
const cesar:Point=[-440.1,1255.5], westCesar:Point=[-564.1,1213.3], eastCesar:Point=[-309.2,1294.6]
// Back edges of sidewalks 511147 / 578736 and 681997 / 453846.
// Interpolate widths at the same stations as the asphalt and the curb.
const studioSouth = [
  [-22, 4.15],
  [-19.29, 4.97],
  [-9.64, 5.38],
  [-7.11, 3.04],
  [10.57, 3.08],
  [32.79, 2.63],
  [37.93, 2.91],
  [49.7, 2.91],
  [49.84, 2.17],
  [52.8, 2.15],
  [52.99, 3.08],
  [58.5, 3.02],
  [58.65, 3.42],
  [83.74, 3.18],
  [84.29, 3.58],
  [84.33, 5.27],
  [85.12, 5.94],
  [88.56, 5.46],
  [91.91, 4.65],
]
const studioNorth = [
  [-22, 2],
  [-18.3, 2.54],
  [-18.18, 4.65],
  [-6.11, 4.9],
  [-4.1, 3.49],
  [33.62, 3.44],
  [40.93, 4.06],
  [73.1, 3.87],
  [73.26, 2.86],
  [86.31, 2.76],
  [88.03, 4.25],
  [91.91, 3.5],
]
export function studioWidth(s: number, side: number) {
  const rows = side < 0 ? studioSouth : studioNorth
  const u = s - 33.05
  for (let i = 1; i < rows.length; i++) {
    const [b, B] = rows[i]
    if (u <= b) {
      const [a, A] = rows[i - 1]
      return A + (B - A) * Math.max(0, (u - a) / (b - a))
    }
  }
  return rows[rows.length - 1][1]
}

// Underlay the turning lips and the exposed sides of the service
// paving. Follow the grade at metre intervals. The north apron runs
// under two upper links. The alley south of Tenth continues downhill.
export function studioApron(g: import('./mesh').Batch, ground: (x: number, z: number) => number) {
  function patch(u: number, v: number, U: number, V: number, endLeft = u, endRight = U) {
    const n = Math.ceil(V - v),
      m = Math.ceil(Math.max(U - u, endRight - endLeft) / 1.2)
    const base = g.pos.length / 3
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        left = u + (endLeft - u) * t,
        right = U + (endRight - U) * t
      for (let i = 0; i <= m; i++) {
        const a = left + ((right - left) * i) / m,
          b = v + (V - v) * t
        const [x, z] = avenue(a, b)
        g.vertex(x, ground(x, z) + 0.024, z, 0xb5afa2, a, b)
        if (i < m && j < n) {
          const k = base + j * (m + 1) + i
          g.idx.push(k, k + m + 1, k + 1, k + 1, k + m + 1, k + m + 2)
        }
      }
    }
  }
  patch(87.93, 355.53, 92.04, 358.32)
  patch(91.55, 338.32, 94.12, 341.38)
  patch(-23.4, 340.48, -21.87, 341.75)
  // Paving 625831, 625830 and 625829 continues beneath the garage
  // links. Only the low surface joins them, leaving both soffits clear.
  // Meet the surveyed north edge of the transverse parking aisle.
  patch(34.68, 292.02, 39.49, 293.38)
  patch(34.27, 296.74, 39.49, 298.3, 34.26, 40.54)
  patch(34.26, 298.3, 40.54, 306.8, 34.21, 40.44)
  patch(34.21, 306.8, 40.44, 323.7, 34.14, 40.24)
  patch(34.14, 323.7, 40.24, 326.78, 34.21, 40.2)
  patch(34.21, 326.78, 40.2, 337.96, 34.5, 40.08)
  // The existing service slab follows the west edge of 647950 from
  // v405 south. Fill the strip where the alley widens towards Tenth.
  patch(32.59, 360.49, 33.53, 393.32, 32.84, 33.36)
  patch(32.76, 393.32, 33.36, 405, 33.08, 33.27)
  // Back edge of the walks on the Brazos side.
  patch(87.82, 326.8, 88.56, 338.5)
  patch(88.48, 361.68, 89.78, 368.02)
}

// City 1329703. Retain the measured recess in the south curb in front
// of the studio, with separate stations for the alley and north apron.
const studioStart = avenue(-33.05, 348)
export function studioStreet(r: Road) {
  return r.name === 'E 10TH ST' && r.p[0][0] === studioStart[0] && r.p[0][1] === studioStart[1]
}
const studioRoad = profile(
  'E 10TH ST',
  studioStart,
  [-8.7, 362.4],
  3.35,
  [
    [-22, 341.39, 356.973],
    [-20.52, 341.76, 356.35],
    [-19.29, 341.74, 356.16],
    [-18.3, 341.72, 356.12],
    [-9.64, 341.95, 355.73],
    [-7.11, 342.01, 358.04],
    [-6.11, 342.04, 358.05],
    [-4.1, 340.6, 358.06],
    [-1.13, 340.62, 358.08],
    [10.57, 340.69, 357.92],
    [21.86, 340.76, 358],
    [32.79, 340.82, 358.24],
    [33.62, 340.83, 358.25],
    [37.93, 340.85, 358.29],
    [40.93, 340.87, 358.31],
    [49.7, 340.92, 358.39],
    [49.84, 340.92, 358.39],
    [52.8, 340.94, 358.41],
    [52.99, 340.94, 358.41],
    [58.56, 340.97, 358.46],
    [73.1, 341.06, 358.58],
    [73.28, 341.06, 358.58],
    [83.74, 341.13, 358.67],
    [84.07, 341.13, 358.56],
    [84.29, 341.13, 358.26],
    [84.32, 341.13, 356.57],
    [84.4, 341.13, 356.28],
    [84.68, 341.13, 355.99],
    [85.12, 341.13, 355.91],
    [86.31, 341.14, 356.09],
    [88.03, 342.66, 356.36],
    [89.76, 342.21, 356.62],
    [90.81, 341.7, 357.22],
    [91.91, 340.9, 358.16],
  ],
  false,
  { width: 7.9, origin: -1.34, skew: 0.00139 }
)
// The top two are drawn on a line nearer the middle than the map's.
const upperBlocks: [Point, Point, keyof typeof upper.kerbs][] = [
  [congress, [-238.5, 635.7], '600'],
  [[-238.5, 635.7], [-204.1, 531.5], '700'],
  [[-204.1, 531.5], [-169.6, 426.4], '800'],
  [[-169.6, 426.4], avenue(-33.05, 348), '900'],
  [avenue(-33.05, 348), avenue(-32.9, 238.3), '1000'],
]
const sections = [
studioRoad,
...sideRoads.map(r=>profile(r.name,r.start as Point,r.end as Point,
 Math.min(r.width-.32,r.lanes*r.span/2,r.id===888?4.15:Infinity),
 r.curbs as Station[],r.vertical,r)),
profile('COLORADO ST',westCesar,westSecond,3.2,[
[1229, -179.93, -165.95],
[1230.25, -179.92, -166.38],
[1259.25, -179.56, -166.38],
[1270.25, -179.78, -166.37],
[1307.5, -179.96, -166.37],
[1312, -180.17, -166.37]
],true),
profile('CONGRESS AVE',cesar,second,6.4,[
[1229, -47.8, -29.03],
[1230.25, -47.63, -29.39],
[1231.25, -47.63, -29.48],
[1270.5, -47.64, -29.92],
[1276.75, -47.64, -29.97],
[1312.25, -47.93, -30.15],
[1314, -47.94, -29.88]
],true),
profile('W CESAR CHAVEZ ST',cesar,westCesar,0.55,[
[-158, 1318.76, 1337.05],
[-146, 1318.88, 1337.27],
[-144.25, 1318.8, 1337.28],
[-123, 1317.86, 1337.33],
[-110.25, 1317.84, 1337.35],
[-58, 1318.14, 1337.46],
[-57.75, 1318.14, 1338.41],
[-55, 1318.16, 1338.46]
]),
profile('BRAZOS ST',eastCesar,eastSecond,3.2,[
[1230, 87.82, 102.54],
[1230.75, 87.96, 102.18],
[1231.75, 87.95, 101.84],
[1233.75, 87.93, 101.58],
[1234.75, 87.92, 101.58],
[1249.5, 87.55, 101.58],
[1263.5, 88.04, 101.58],
[1281.25, 88.31, 101.58],
[1298.25, 88.42, 101.58],
[1314, 88.2, 101.64]
],true),
profile('E CESAR CHAVEZ ST',cesar,eastCesar,0.55,[
[-24, 1318.24, 1338.81],
[-23, 1318.28, 1337.71],
[-22, 1318.32, 1337.01],
[-21, 1318.35, 1336.56],
[-19.25, 1318.35, 1336.24],
[5, 1318.6, 1336.4],
[18, 1318.73, 1336.6],
[22.25, 1318.73, 1336.67],
[69.5, 1318.68, 1336.48],
[72.75, 1318.67, 1336.51],
[82, 1318.37, 1336.61]
]),

  profile(
    'CONGRESS AVE',
    second,
    third,
    6.4,
    [
      [1124, -47.39, -28.22],
      [1155.75, -47.81, -28.45],
      [1156.5, -47.81, -28.46],
      [1156.75, -47.43, -28.46],
      [1157.25, -47.43, -28.46],
      [1193.5, -47.98, -28.72],
      [1208, -47.85, -28.86],
    ],
    true
  ),
  profile(
    'BRAZOS ST',
    eastSecond,
    eastThird,
    3.2,
    [
      [1124, 89.45, 103.07],
      [1132.25, 88.97, 102.95],
      [1153.25, 88.93, 102.5],
      [1159.75, 88.91, 102.88],
      [1160.5, 88.91, 103.27],
      [1161, 88.91, 103.75],
      [1161.25, 88.91, 104.14],
      [1166.5, 88.9, 103.19],
      [1167, 88.9, 102.58],
      [1167.5, 88.9, 102.32],
      [1184, 88.87, 102.28],
      [1200, 88.84, 102.05],
      [1208, 88.82, 102.13],
    ],
    true
  ),
  profile(
    'COLORADO ST',
    westSecond,
    westThird,
    3.2,
    [
      [1124, -178.78, -165.47],
      [1139.75, -178.9, -165.25],
      [1208, -179.42, -164.8],
    ],
    true
  ),
  profile('E 2ND ST', second, eastSecond, 3.08, [
    [-25, 1215.08, 1225.35],
    [-23.5, 1215.51, 1225.11],
    [-19, 1215.9, 1225.16],
    [-14, 1215.94, 1225.21],
    [-3, 1216.05, 1224.96],
    [13.25, 1216.2, 1225.11],
    [48.5, 1216.54, 1224.73],
    [58.25, 1216.64, 1224.83],
    [70, 1216.65, 1224.88],
    [83, 1216.66, 1225.35],
  ]),
  profile('W 2ND ST', second, westSecond, 3.08, [
    [-158, 1214.91, 1223.89],
    [-100, 1215.39, 1224.53],
    [-81.25, 1215.63, 1224.74],
    [-53.75, 1215.98, 1224.46],
    [-53, 1215.99, 1224.5],
    [-52, 1215.87, 1224.68],
  ]),

  profile(
    'CONGRESS AVE',
    third,
    fourth,
    6.4,
    [
      [1012, -47.22, -28],
      [1012.75, -47.17, -28.2],
      [1014.75, -47.14, -28.32],
      [1016.11, -47.37, -28.33],
      [1025.58, -47.01, -28.35],
      [1030.34, -46.8, -28.37],
      [1039.73, -46.98, -28.33],
      [1042.79, -47.03, -28.25],
      [1051.81, -46.97, -28.05],
      [1058.02, -46.95, -28.12],
      [1067.45, -46.71, -28.22],
      [1095.75, -47.12, -28.53],
      [1097, -47.33, -28.57],
    ],
    true
  ),
  profile(
    'BRAZOS ST',
    eastThird,
    eastFourth,
    3.2,
    [
      [1012, 88.8, 104.2],
      [1013.25, 89.5, 103.66],
      [1014, 89.79, 103.48],
      [1014.5, 89.85, 103.41],
      [1023.75, 89.82, 103.18],
      [1059.25, 89.71, 103.5],
      [1098, 89.61, 103.53],
    ],
    true
  ),
  profile(
    'COLORADO ST',
    westThird,
    westFourth,
    3.2,
    [
      [1012, -178.45, -164.91],
      [1030.75, -178.39, -165.03],
      [1036.5, -178.37, -164.98],
      [1051.25, -178.63, -164.86],
      [1054, -178.64, -164.85],
      [1060.25, -178.66, -165.02],
      [1074.25, -178.7, -165.04],
      [1081, -178.72, -165.15],
      [1096.5, -179.25, -165.41],
      [1098, -179.3, -165.13],
    ],
    true
  ),
  profile('E 3RD ST', third, eastThird, 2.95, [
    [-24, 1101.95, 1117.54],
    [-22.5, 1102.29, 1117.46],
    [-13, 1102.47, 1116.99],
    [34.75, 1103.37, 1117.04],
    [75.5, 1103.55, 1117.08],
    [79.5, 1103.57, 1117.01],
    [83, 1103.41, 1116.95],
  ]),
  profile('W 3RD ST', third, westThird, 2.95, [
    [-157, 1102.21, 1115.47],
    [-115, 1101.92, 1115.82],
    [-101.75, 1102, 1115.92],
    [-67.5, 1102.17, 1115.88],
    [-56.5, 1102.36, 1115.87],
    [-53, 1102.22, 1115.87],
    [-52.5, 1102.13, 1115.87],
    [-52, 1102.01, 1115.91],
    [-51, 1101.63, 1116.12],
  ]),

  profile(
    'CONGRESS AVE',
    fourth,
    fifth,
    6.4,
    [
      [906, -46.29, -27.83],
      [964.5, -46.21, -28.47],
      [970.75, -46.21, -28.39],
      [987.75, -46.26, -28.21],
      [990, -46.3, -27.82],
    ],
    true
  ),
  profile(
    'BRAZOS ST',
    eastFourth,
    eastFifth,
    3.2,
    [
      [906, 90.45, 104.08],
      [926.75, 90.41, 104.09],
      [937.5, 90.36, 103.77],
      [942.25, 90.34, 103.95],
      [944, 90.33, 105.32],
      [944.75, 90.33, 107.64],
      [949.5, 90.31, 108.87],
      [950.25, 90.3, 105.47],
      [951.75, 90.3, 104.11],
      [952.25, 90.3, 104.02],
      [984.5, 90.15, 103.65],
      [990, 90.07, 104.01],
    ],
    true
  ),
  profile(
    'COLORADO ST',
    westFourth,
    westFifth,
    3.2,
    [
      [906, -178.24, -163.81],
      [930, -177.89, -163.85],
      [939, -177.75, -164.08],
      [940.5, -177.86, -164.11],
      [942, -179.11, -164.14],
      [942.75, -180.94, -164.15],
      [947.75, -181.17, -164.23],
      [949.25, -178.84, -164.25],
      [950.75, -177.92, -164.26],
      [987.75, -178.1, -164.37],
      [990, -178.11, -164.09],
    ],
    true
  ),
  profile('E 4TH ST', fourth, eastFourth, 4.5, [
    [-24, 994.05, 1007.99],
    [-22.75, 994.43, 1007.72],
    [-16, 994.46, 1007.52],
    [-13.75, 994.47, 1009.2],
    [-11.25, 992.31, 1009.41],
    [-6, 992.3, 1009.54],
    [-5.75, 991.21, 1009.54],
    [6, 991.26, 1009.82],
    [6.25, 992, 1009.82],
    [15.5, 992.12, 1010.04],
    [15.75, 994.33, 1010.05],
    [31, 994.65, 1010.41],
    [66.25, 994.78, 1010.8],
    [67.5, 992.79, 1010.81],
    [73.5, 992.94, 1010.86],
    [76, 993, 1010.41],
    [79.75, 993.15, 1008.71],
    [80.5, 994.83, 1008.54],
    [81.25, 995.08, 1008.43],
    [84, 995.09, 1008.64],
  ]),
  profile('W 4TH ST', fourth, westFourth, 4.5, [
    [-157, 995.12, 1006.86],
    [-113.75, 995.49, 1006.86],
    [-111.75, 995.09, 1007.44],
    [-111, 994.38, 1007.96],
    [-110.5, 993.47, 1009.13],
    [-110.25, 991.3, 1009.83],
    [-104.25, 991.32, 1009.84],
    [-103.5, 991.36, 1009.84],
    [-68, 991.75, 1009.79],
    [-65.5, 994.35, 1009.79],
    [-63.5, 994.36, 1009.78],
    [-60.25, 994.38, 1007.57],
    [-51, 994.3, 1007.53],
  ]),

  profile('E 5TH ST', fifth, eastFifth, 4.65, [
    [-24, 885.8, 899.5],
    [-22.95, 886.36, 899.33],
    [-22.3, 886.45, 899.23],
    [-21.21, 886.61, 899.22],
    [-11.66, 886.46, 899.1],
    [-8.85, 886.41, 901.11],
    [8.34, 886.14, 901.14],
    [19.1, 885.97, 901.4],
    [19.15, 885.97, 901.4],
    [38.7, 886.12, 901.63],
    [52.68, 886.23, 901.95],
    [59.86, 886.28, 902.02],
    [75.2, 886.36, 902.18],
    [81.74, 886.4, 902.36],
    [82.04, 886.4, 900.38],
    [82.29, 886.4, 900.06],
    [82.98, 886.4, 899.86],
    [83.73, 886.41, 899.8],
    [84.21, 886.41, 899.83],
    [85.2, 886.21, 899.89],
    [85.68, 886.11, 900.02],
    [86.86, 885.69, 900.34],
    [86.9, 885.69, 900.35],
  ]),
  profile('W 5TH ST', fifth, westFifth, 6, [
    [-158.74, 883.94, 897.74],
    [-158.72, 883.94, 897.74],
    [-155.82, 884.38, 897.4],
    [-155.65, 884.39, 897.38],
    [-154.37, 884.49, 897.42],
    [-127, 884.83, 898.18],
    [-126.7, 882.85, 898.19],
    [-113.13, 882.93, 898.57],
    [-111.68, 882.94, 898.86],
    [-110.35, 882.95, 899.53],
    [-109.24, 882.96, 900.51],
    [-108.41, 882.96, 901.75],
    [-108.26, 882.97, 902.09],
    [-103.53, 882.99, 901.74],
    [-94.67, 883.05, 901.81],
    [-65.09, 883.4, 902.03],
    [-63.8, 883.42, 900.83],
    [-61.68, 885.72, 898.87],
    [-61.54, 885.87, 898.87],
    [-52.65, 885.96, 899.17],
    [-50.22, 885.55, 899.26],
    [-50.13, 885.55, 899.26],
  ]),
  profile(
    'COLORADO ST',
    westFifth,
    colorado,
    3.2,
    [
      [793.37, -177.79, -163.13],
      [793.53, -177.79, -163.19],
      [794.47, -177.77, -163.51],
      [798.99, -177.69, -163.78],
      [824.53, -177.22, -163.91],
      [826.67, -177.24, -163.92],
      [845.2, -177.38, -163.81],
      [862.25, -177.35, -163.7],
      [873.89, -177.32, -163.85],
      [875.82, -177.32, -163.83],
      [877.54, -177.39, -163.81],
      [878.98, -177.45, -163.64],
      [879.25, -177.53, -163.61],
      [880.68, -177.96, -163.18],
      [880.87, -177.96, -163.12],
    ],
    true
  ),
  profile(
    'BRAZOS ST',
    eastFifth,
    brazos,
    4.8,
    [
      [793.93, 90.18, 105.28],
      [793.95, 90.19, 105.28],
      [795.52, 90.94, 105.22],
      [797.84, 91.38, 105.14],
      [806.27, 91.29, 104.83],
      [815.9, 91.19, 104.85],
      [818.41, 91.17, 104.86],
      [831.05, 91.09, 104.65],
      [833.68, 91.07, 104.67],
      [835.73, 91.06, 107.21],
      [841.64, 91.02, 107.21],
      [844.71, 91.0, 104.3],
      [872.69, 90.82, 104.2],
      [876.43, 90.69, 104.18],
      [880.32, 90.85, 104.17],
      [881.12, 90.88, 104.35],
      [881.15, 90.88, 104.36],
    ],
    true
  ),
  profile(
    'CONGRESS AVE',
    fifth,
    congress,
    7,
    [
      [793.68, -46.14, -26.75],
      [794.09, -46.14, -26.89],
      [794.62, -46.02, -27.06],
      [795.28, -45.86, -27.12],
      [796.18, -45.79, -27.21],
      [799.23, -45.56, -27.22],
      [815.48, -45.21, -27.25],
      [843.29, -45.55, -27.32],
      [879.51, -45.61, -27.4],
      [880.15, -45.61, -27.33],
      [881.07, -45.85, -27.23],
      [881.1, -45.86, -27.23],
    ],
    true
  ),

  ...upperBlocks.map(([from, to, number]) =>
    profile('CONGRESS AVE', from, to, 6.8, upper.kerbs[number] as Station[], true)
  ),
  profile('W 6TH ST', congress, colorado, 6, [
    [-155, 776.09, 789.3],
    [-124.8, 776.18, 789.37],
    [-79.2, 776.51, 789.47],
    [-55, 776.75, 789.53],
  ]),
  profile('E 6TH ST', congress, brazos, 6, [
    [-19.11, 777.56, 790.16],
    [-15, 777.61, 790.16],
    [-8.24, 777.69, 789.96],
    [-7.62, 777.7, 790.42],
    [-3.02, 775.59, 793.86],
    [-1.9, 775.08, 793.86],
    [13.65, 775.18, 793.81],
    [18.19, 775.21, 793.52],
    [21.41, 777.87, 793.31],
    [24.9, 777.88, 793.08],
    [36.95, 777.9, 792.7],
    [44.09, 777.92, 792.76],
    [47.06, 775.17, 792.78],
    [68.34, 775.42, 792.95],
    [68.65, 775.45, 792.95],
    [68.68, 776.39, 792.95],
    [68.88, 776.92, 792.95],
    [69.22, 777.22, 792.96],
    [69.7, 777.36, 792.96],
    [80.86, 777.85, 793.05],
    [84.95, 777.81, 793.08],
    [85.18, 777.8, 790.97],
    [87.02, 777.78, 791.0],
    [88.3, 777.77, 791.0],
  ]),
  profile('E 7TH ST', [-238.5, 635.7], eastSeventh, 6.12, [
    [-19.95, 669.04, 681.47],
    [-18.78, 668.99, 681.47],
    [-14.19, 668.77, 681.27],
    [-10.88, 668.62, 684.28],
    [-8.81, 668.52, 684.29],
    [-7.16, 666.69, 684.31],
    [21.42, 666.93, 684.5],
    [29.46, 667.06, 684.55],
    [39.04, 667.41, 684.62],
    [52.31, 667.58, 684.71],
    [66.96, 667.45, 684.81],
    [80.87, 667.55, 684.9],
    [82.1, 667.56, 683.34],
    [82.3, 668.54, 683.08],
    [83.23, 668.68, 681.9],
    [83.97, 668.79, 681.92],
    [85.23, 668.72, 681.96],
    [86.46, 668.44, 682.0],
    [87.62, 667.97, 682.04],
    [87.75, 667.89, 682.04],
    [88.7, 667.31, 682.39],
    [88.72, 667.31, 682.4],
    [89.76, 667.31, 683.07],
  ]),
  profile(
    'COLORADO ST',
    colorado,
    [-363.7, 593.4],
    4.8,
    [
      [687, -176.21, -163],
      [723, -176.4, -163.2],
      [764, -176.69, -163.25],
    ],
    true
  ),
  profile(
    'BRAZOS ST',
    brazos,
    eastSeventh,
    3.2,
    [
      [687, 91.68, 105.91],
      [723, 92.37, 105.28],
      [764, 92.48, 104.71],
    ],
    true
  ),
]
const seventh = { cuts: seventhCuts, offset: seventhOffset, first: 10.95, last: 123.15 }
export function paving(r: Road) {
  if (r.foot || r.bridge != null || r.p.length !== 2 || (r.w !== 12.16 && r.w !== 16 && r.w !== 20 && r.w !== 11 && r.w !== 15.8 && r.w !== 20.5)) return
  if (westSeventh(r)) return seventh
  return sections.find(
    (p) =>
      p.width === r.w / 2 &&
      p.name === r.name &&
      p.start[0] === r.p[0][0] &&
      p.start[1] === r.p[0][1] &&
      p.end[0] === r.p[1][0] &&
      p.end[1] === r.p[1][1]
  )
}

// Northwest corner at Sixth and Brazos. The perpendicular runs stop at
// the crosswalks. Meet them with a rounded lip and a lowered concrete
// landing. Positions are the two terminal sections in avenue metres.
export function brazosCorner(g: import('./mesh').Batch, ground: (x: number, z: number) => number) {
  const center: Point = [91.404, 774.843]
  function add(u: number, v: number, y: number, tint: number) {
    const [x, z] = avenue(u, v)
    g.vertex(x, ground(x, z) + y, z, tint, u - center[0], v - center[1])
  }
  const pivot = g.pos.length / 3
  add(...center, 0.137, 0xb8b2a5)
  // The apron under the outer arc continues to the intersection of the
  // two asphalt strips. Sink it just below the stripe height.
  for (const [u, v] of [
    [91.36, 776.2],
    [92.42, 776.27],
    [92.42, 774.81],
    [91.36, 774.81],
  ])
    add(u, v, 0.081, 0x797974)
  g.idx.push(pivot + 1, pivot + 2, pivot + 3, pivot + 1, pivot + 3, pivot + 4)
  const profile = [
    [0, -0.068, 0x48443c],
    [0, 0.154, 0x9a968a],
    [0.036, 0.177, 0xd5ccba],
    [0.234, 0.178, 0xc8c1b5],
    [0.264, 0.156, 0x827c71],
    [0.94, 0.141, 0xb8b2a5],
  ]
  for (let i = 0; i <= 8; i++) {
    const theta = (i * Math.PI) / 16
    const k = g.pos.length / 3
    for (const [d, y, tint] of profile) {
      const u = center[0] + (0.998 - d) * Math.sin(theta) - (0.011 - 0.008 * d) * Math.cos(theta)
      const v = center[1] + (1.398 - d) * Math.cos(theta) + (0.007 - 0.007 * d) * Math.sin(theta)
      add(u, v, y, tint)
    }
    if (!i) continue
    const prev = k - profile.length
    for (let j = 0; j < profile.length - 1; j++)
      g.idx.push(prev + j, k + j, prev + j + 1, k + j, k + j + 1, prev + j + 1)
    g.idx.push(pivot, k - 1, k + profile.length - 1)
  }
}
