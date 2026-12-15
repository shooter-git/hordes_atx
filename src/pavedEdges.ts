import { avenue } from './avenuePlan'
import { seventhCuts, seventhOffset, westSeventh } from './seventhStreet'
import type { Point, Road } from './world'

// Paved Road 1329703 in the City 2023 impervious cover layer. East-west
// stations are u, north v, south v. North-south stations are v, west u,
// east u. Retain the street graph and its signal keys at both endpoints.
type Station = [number, number, number]
function profile(
  name: string,
  start: Point,
  end: Point,
  half: number,
  survey: Station[],
  vertical = false
) {
  const [x, z] = start,
    length = Math.hypot(end[0] - x, end[1] - z)
  const a = (end[0] - x) / length,
    b = (end[1] - z) / length
  const locate = (station: number, d: number): Point => {
    const [X, Z] = vertical ? avenue(d, station) : avenue(station, d)
    return [(X - x) * a + (Z - z) * b, (X - x) * b - (Z - z) * a]
  }
  const width = name === 'CONGRESS AVE' ? 10 : 8
  const first = vertical ? 9.4 : 11,
    last = length - 9
  function edge(side: number) {
    const points = survey
      .map(([s, l, r]) => {
        const left = locate(s, l),
          right = locate(s, r)
        return side * (left[1] - right[1]) > 0 ? left : right
      })
      .sort((p, q) => p[0] - q[0])
    return [[first, side * width], ...points, [last, side * width]]
  }
  const low = edge(-1),
    high = edge(1)
  function at(p: number[][], s: number) {
    if (s <= first) return p[0][1]
    for (let i = 1; i < p.length; i++) {
      const [t, d] = p[i]
      if (s <= t) {
        const [T, D] = p[i - 1]
        return D + ((d - D) * (s - T)) / (t - T)
      }
    }
    return p[p.length - 1][1]
  }
  // Keep paint parallel through parking bays, bending only where a narrower
  // section needs the lane group moved. Interpolate all strips on shared cuts.
  const knots = Array.from(new Set([0, ...low.map((p) => p[0]), ...high.map((p) => p[0]), length])).sort(
    (p, q) => p - q
  )
  const mid = knots.map((s) => {
    const l = at(low, s),
      r = at(high, s)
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
    return [s, s <= first || s >= last ? 0 : Math.max(l + half + 0.07, Math.min(r - half - 0.07, center))]
  })
  function offset(s: number, d: number) {
    if (s <= first || s >= last) return d
    const side = Math.sign(d),
      curb = at(d < 0 ? low : high, s)
    if (Math.abs(d) >= width) return curb + d - side * width
    const center = at(mid, s)
    if (Math.abs(d) <= half) return center + d
    const line = center + half * side
    return line + ((curb - line) * (Math.abs(d) - half)) / (width - half)
  }
  const cuts = [0]
  for (const stop of knots) {
    const prev = cuts[cuts.length - 1]
    const n = Math.ceil((stop - prev) / 1.45)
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
const sections = [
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
  if (r.foot || r.bridge != null || r.p.length !== 2 || (r.w !== 16 && r.w !== 20)) return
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
