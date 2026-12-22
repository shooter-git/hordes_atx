import planting from './data/wooldridgePark.json'
import square from './data/wooldridge.json'
import type { Point } from './world'
export const civicBlock = '677681'
const c = Math.cos(0.306),
  s = Math.sin(0.306)
export const countyPoint = (u: number, v: number): Point => [
  -569.91 + c * u - s * v,
  120.065 + s * u + c * v,
]
// The upper jail follows the street line on Tenth and San Antonio,
// then steps in twice above the common podium.
export const jailRim = [
  [-43.92, 12.7],
  [-43.92, 23.85],
  [-39.7, 23.85],
  [-39.7, 35.18],
  [-43.1, 35.18],
  [-43.1, 48.6],
].map(([u, v]): Point => countyPoint(u, v))
export const recreation = [-33.8, 17.65, -8.1, 33.08, 59.38, 52.81] as const
export const southCrown = [
  [-27.9, 33.08, -21.65, 35.92, 58.36],
  [-41, 13.54, -38, 19.43, 55.43],
  [-6.95, 14, -4.05, 19.86, 55.45],
  [-37.24, 22.24, -34.15, 28.22, 55.49],
  [-7.22, 23.48, -4.25, 26, 55.45],
  [-36.61, 33.6, -34.4, 35.8, 57.09],
] as const
export const inCounty = (x: number, z: number): Point => [
  c * (x + 569.91) + s * (z - 120.065),
  c * (z - 120.065) - s * (x + 569.91),
]
export const byCivic = (x: number, z: number) => x > -610 && x < -456 && z > 130 && z < 330
export const bySquare = (x: number, z: number) => x >= -610 && x <= -460 && z >= 180 && z <= 330
const mix = (a: number, b: number, k: number) => a + Math.max(0, Math.min(1, k)) * (b - a)
export function lawn(u: number, v: number, raw: number) {
  const { origin, step, heights } = square
  const a = (u - origin[0]) / step,
    b = (v - origin[1]) / step
  const i = Math.floor(a),
    j = Math.floor(b)
  const k = Math.min(u - 18, 115 - u, v - 65, 164 - v)
  if (k <= 0) return raw
  const along = (row: number) => mix(heights[row][i], heights[row][i + 1], a - i)
  let y = mix(along(j), along(j + 1), b - j) * 0.01
  // Widen the three-metre rise across the mapped east entrance.
  if (Math.abs(v - 133.6) < 3.5) {
    const stair = u < 108.1 ? mix(30.8, 31.4, (u - 105) / 3.1) : mix(31.4, 32.32, (u - 108.1) / 2.8)
    y = mix(y, stair, Math.min(u - 104, 113 - u, 3.5 - Math.abs(v - 133.6)))
  }
  return mix(raw, y, k / 3.6)
}
export const platform = 28.42
export function bandstand(u: number, v: number, y: number) {
  if ((v < 122.5 || v > 128) && (u < 71.3 || u > 78.4)) return y
  if (v < 121.35 || v > 129.12 || u < 69 || u > 80) return y
  // Stair treads surround an open deck. Closed side edges have rails.
  return mix(y, platform, Math.min((u - 69) / 2.3, (80 - u) / 1.6))
}
export function frontStair(u: number, v: number, raw: number) {
  const radius = Math.abs(v - 5.16)
  if (radius > 5.8 || u < 93 || u > 107) return raw
  const h = u < 97 ? 37.29 : mix(37.29, 35.05, (u - 97) / 6.14)
  return mix(raw, h, Math.min((107 - u) / 3.8, 5.0 - radius))
}
export function civicGrade(x: number, z: number, y: number) {
  const [u, v] = inCounty(x, z)
  if (v < 20) return frontStair(u, v, y)
  return bandstand(u, v, lawn(u, v, y))
}
function rect(id: string, a: number, b: number, x: number, z: number, h: number) {
  return {
    id: 'civic-' + id,
    h,
    p: [
      [a, b],
      [x, b],
      [x, z],
      [a, z],
    ].map(([u, v]) => countyPoint(u, v)),
  }
}
export const flagSites = [
  [13.29, 46.17, 41.08],
  [16.77, 49, 40.95],
  [21.04, 48.97, 40.98],
] as const
export const civicObstacles = [
  ...flagSites.map(([u, v]) => rect('flag', u - 0.096, v - 0.096, u + 0.096, v + 0.096, 11)),
  rect('court-south', 93.85, 8.42, 103.34, 10.39, 3.57),
  rect('court-north', 93.85, -0.075, 103.34, 1.9, 3.57),
  rect('handrail', 98.17, 5.094, 102.61, 5.23, 0.942),
  rect('court-door', 93.8, 2.256, 95.43, 8.06, 5.16),
  rect('side-north', 68.96, 122.28, 80.06, 122.506, 0.14),
  rect('side-south', 68.96, 128.01, 80.06, 128.24, 0.14),
  rect('bench-north', 70.69, 121.376, 78.71, 122.096, 1.76),
  rect('bench-south', 70.69, 128.444, 78.71, 129.195, 1.76),
]
for (const [u, v] of [...planting.crowns, ...planting.courthouse])
  civicObstacles.push(rect('tree', u - 0.164, v - 0.164, u + 0.164, v + 0.164, 2.5))
for (const [u, v] of [
  [44.9, 90.8],
  [65.2, 102.27],
  [86.41, 122.64],
  [42.9, 139.9],
  [66.73, 155.92],
  [104.42, 134.39],
  [67.74, 158.78],
])
  civicObstacles.push(rect('post', u - 0.14, v - 0.14, u + 0.14, v + 0.14, 2))
for (const [u, v] of [
  [40.58, 87.9],
  [40.54, 74.15],
])
  for (const a of [-0.82, 0, 0.82])
    civicObstacles.push(rect('seat', u + a - 0.34, v + a - 0.34, u + a + 0.34, v + a + 0.34, 0.93))
export function justiceTop(u: number, v: number) {
  if (u > 27.8) {
    if (u < 45.1) return 42.25
    if (u > 49.75 && u < 54.81 && v > -20.7 && v < -13) return 63.27
    if (u > 66 && u < 76.4 && v > -2.7 && v < 5.2) return 63.22
    if (
      (v >= -25.5 && v < -7.3 && u > 54.65 && u < 87.28) ||
      (v >= -7.3 && v < 17.1 && u > 57.7 && u < 84.65)
    )
      return 60.16
    if (u > 47.2 && u <= 93.85 && v > -7.33 && v < 17.3) return 54.83
    return 46.86
  }
  if (u < -44.87 && u > -82.5 && v >= -12.2 && v <= 25.82) {
    for (const [center, top] of [
      [-5.426, 74.585],
      [18.976, 69.73],
    ]) {
      const r = v - center
      if (Math.abs(r) < 6.635) return top + Math.sqrt(81 - r * r)
    }
    return v < 1.29 ? 80.68 : u >= -70.4 && u <= -56.9 && v < 18.6 ? 80.63 : 75.82
  }
  // The upper floors overhang the walk on both sides of the south entrance.
  if (u >= -1.65 && u < 2.16 && ((v > 12.66 && v < 24.62) || (v > 36.46 && v < 48.52))) return 52.62
  if (u < -1.65 && v > 12.69) {
    if (u >= -57.56 && u <= -48.5 && v >= 27.8 && v <= 32.5) return 44.83
    for (const [a, b, c, d, y] of southCrown) if (u >= a && u <= c && v >= b && v <= d) return y
    const [left, front, right, back, , deck] = recreation
    if (u >= left && u <= right && v >= front && v <= back) return deck
    if (u >= (v < 23.85 ? -43.92 : v < 35.18 ? -39.7 : -43.1)) return 52.62
  }
  return 41.5
}
