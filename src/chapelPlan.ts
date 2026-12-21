import { campusPoint } from './mulvaPlan'
import type { Point } from './world'

export const catholicCenter = '699919'
// Footprint includes the overhanging hipped roof. Bring the doors and
// glazed return inside the edge, leaving a public entrance alcove.
const plan: Point[] = [
  [54.7, 12.62],
  [88, 12.62],
  [88, 21],
  [92.6, 21],
  [92.6, 55.3],
  [54.7, 55.3],
]
export const chapelWalls = plan.map((p) => campusPoint(...p)).reverse()
export function chapelRoof(u: number, v: number) {
  const side = Math.min(u - 53.15, 94.22 - u)
  const back = 55.48 - v
  if (side < 4.2 || v < 15.08) return 48.75 + 0.48 * Math.min(4.2, side, v - 10.88, back)
  if (v >= 36.25) return 53.55 - 0.497 * Math.abs(v - 45.75)
  if (v > 31) return 48.3
  return 49.27 - 0.019 * (v - 15.08)
}
export const equipment = [
  [70.5, 18.9, 3, 6.3, 51.62],
  [60.6, 23.4, 2.8, 3, 51.89],
  [64.9, 28, 3, 3.4, 50.7],
  [83.5, 27.5, 3, 3.8, 50.7],
  [87.1, 27.9, 3.6, 3.7, 50.81],
  [60.3, 33.1, 4, 3.5, 50.04],
]
const origin = campusPoint(0, 0),
  axis = campusPoint(1, 0)
const dx = axis[0] - origin[0],
  dz = axis[1] - origin[1]
export function chapelTop(x: number, z: number) {
  const a = x - origin[0],
    b = z - origin[1]
  const u = dx * a + dz * b,
    v = dx * b - dz * a
  let h = Math.max(48.75, chapelRoof(u, v))
  if (Math.abs(u - 74.56) < 1.35 && Math.abs(v - 45.73) < 1.35) h = 56.55
  if (u >= 67.8 && u <= 80.6 && v >= 24 && v <= 31) h = 50.7 - (Math.abs(v - 27.5) * 1.15) / 3.5
  for (const [x, z, w, d, y] of equipment)
    if (Math.abs(x - u) < w / 2 && Math.abs(z - v) < d / 2) h = Math.max(h, y)
  return h
}
// Two existing shade trees visible on opposite sides of the north wing.
// Estimate the trunks inside the walk/curb clearances.
export const chapelOaks = [campusPoint(95.3, 26), campusPoint(56, 7.8)]
