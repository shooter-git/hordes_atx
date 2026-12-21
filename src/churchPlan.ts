import { campusPoint } from './mulvaPlan'
import type { Point, Building } from './world'
export const churchId = '610756'
export const churchAngle = 0.0798
const c = Math.cos(churchAngle),
  s = Math.sin(churchAngle)
export function churchPoint(u: number, v: number): Point {
  return [51.43 + c * u - s * v, -966.42 + s * u + c * v]
}
export const belfry = [22.36, 11.43] as const
// Ridge centre, half span, first and last station, ridge elevation, pitch.
// East-west ridges exchange the two axes.
export const gables = [
  { east: false, center: 30.55, r: 6.74, a: -14.05, b: 23.8, h: 55.9, m: 0.56 },
  { east: true, center: 17.42, r: 6.24, a: -0.52, b: 31, h: 55.89, m: 0.51 },
  { east: false, center: 8.25, r: 5.44, a: 17.42, b: 27.71, h: 55.85, m: 0.51 },
  { east: false, center: 3.42, r: 3.46, a: -0.06, b: 11.38, h: 49.8, m: 0.5 },
  { east: true, center: -9.9, r: 3.31, a: 18.55, b: 24.61, h: 49.15, m: 0.5 },
]
export function churchTop(x: number, z: number) {
  const u = (x - 51.43) * c + (z + 966.42) * s,
    v = (z + 966.42) * c - (x - 51.43) * s
  let y = v > 23.45 ? 49.92 : 46.2
  for (const { east, center, r, a, b, h, m } of gables) {
    const delta = Math.abs((east ? v : u) - center),
      t = east ? u : v
    if (delta <= r && a <= t && t <= b) y = Math.max(y, h - delta * m)
  }
  const i = Math.abs(u - belfry[0]),
    j = Math.abs(v - belfry[1])
  if (i <= 2.6 && j <= 2.25) y = Math.max(65.31 - 0.86 * Math.min(i, j), 75.45 - 5.65 * Math.hypot(i, j))
  return y
}

export const porches: Building[] = [
  [18.02, -12.46, 18.65, -8.62],
  [7.91, 0.67, 8.56, 4.47],
  [23.81, -14.05, 24.65, -13.16],
  [2.81, 27.29, 13.69, 27.71],
].map(([a, b, c, d]) => ({
  id: 'mall-fixture',
  h: 4.44,
  p: [churchPoint(a, b), churchPoint(a, d), churchPoint(c, d), churchPoint(c, b)],
}))

export const cornerTrees = [
  [125.5, 25.34],
  [125.66, 31.86],
  [125.6, 40.93],
  [125.75, 46.15],
  [144.36, 20.73],
  [138.25, -10.52],
  [146.16, -19.38],
  [138.26, -24.91],
  [76.77, -9.85],
  [74.89, -19.29],
  [82.08, -27.98],
].map(([u, v]) => campusPoint(u, v))
export const shelter: Building = {
  id: 'mall-fixture',
  h: 2.67,
  p: [
    [126.19, 18.5],
    [126.19, 22.05],
    [126.94, 22.05],
    [126.94, 18.5],
  ].map(([u, v]) => campusPoint(u, v)),
}
