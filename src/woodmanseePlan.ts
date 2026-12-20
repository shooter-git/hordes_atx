import { countyPoint as p } from './civicGrade'
import type { Point } from './world'

// Ground-class medians in county axes, west to east. Cut the flat bays
// back into the slope below the courthouse. Retain the street elevation
// on Tenth and the original grade at the canopy.
const rows = [
  [19, 29.32, 29.15, 29.22, 29.54, 29.87, 30.24, 30.61, 31.16, 31.74, 32.33, 32.45, 32.53],
  [21, 29.36, 29.19, 29.33, 29.5, 29.7, 30.15, 30.44, 30.84, 31.38, 32.02, 32.35, 32.45],
  [24, 29.51, 29.28, 29.35, 29.6, 29.69, 29.77, 29.78, 30.57, 31.03, 31.58, 32.07, 32.24],
  [27, 29.55, 29.36, 29.31, 29.47, 29.62, 29.73, 29.77, 30.6, 30.99, 31.44, 31.88, 31.95],
  [30, 29.55, 29.42, 29.42, 29.57, 29.8, 29.81, 29.79, 29.77, 30.78, 31.38, 31.68, 31.86],
  [33.5, 29.55, 29.49, 29.53, 29.61, 29.68, 29.75, 29.78, 30.51, 30.67, 31.23, 31.44, 31.62],
  [37, 29.6, 29.53, 29.61, 29.67, 29.71, 29.74, 29.77, 29.79, 30.57, 31, 31.18, 31.28],
  [40, 29.67, 29.57, 29.65, 29.7, 29.74, 29.77, 29.79, 30.49, 30.68, 30.91, 30.94, 31.08],
  [42, 29.68, 29.6, 29.69, 29.73, 29.78, 29.79, 30.37, 30.54, 30.74, 30.89, 30.92, 31.11],
  [44, 29.7, 29.56, 29.73, 29.79, 29.84, 30.07, 30.36, 30.48, 30.69, 30.79, 30.87, 31.02],
  [46, 29.67, 29.64, 29.76, 29.83, 29.9, 29.99, 30.22, 30.38, 30.53, 30.66, 30.8, 31.02],
  [49, 29.47, 29.65, 29.76, 29.89, 29.99, 30.07, 30.21, 30.35, 30.49, 30.63, 30.8, 31.03],
  [51, 29.39, 29.63, 29.78, 29.94, 30.06, 30.15, 30.3, 30.45, 30.55, 30.69, 30.83, 31.04],
]
const axis = [4, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 28]
export function memorialGrade(u: number, v: number, base: number) {
  const weight = Math.min(1, (u - 1) / 4, (28 - u) / 5, (v - 19) / 4, (51 - v) / 4)
  if (weight <= 0) return base
  let i = 1,
    j = 1
  while (axis[i] < u) i++
  while (rows[j][0] < v) j++
  const t = Math.max(0, (u - axis[i - 1]) / (axis[i] - axis[i - 1]))
  const at = (r: number[]) => r[i] + t * (r[i + 1] - r[i])
  const a = rows[j - 1],
    b = rows[j]
  let height = at(a) + ((at(b) - at(a)) * (v - a[0])) / (b[0] - a[0])
  if (v >= 24 && v <= 41.7 && u > 15) {
    const limit = 20.63 - Math.min(Math.abs(v - 30.17), Math.abs(v - 36.97))
    const f = Math.max(
      0,
      Math.min(1, (limit + 0.52 - u) / 0.55, (u - 15) / 1.3, (v - 24) / 2, (41.7 - v) / 1.5)
    )
    height += f * (29.78 - height)
  }
  return base + (height - base) * weight
}
// The caps, angle changes and circular paving are survey fits. Bench
// ends, planting details and plaque dimensions are approximations.
export const edge: Point[] = [
  [12.1, 21.1],
  [17.3, 26.7],
  [20.6, 30.17],
  [17.3, 33.5],
  [20.6, 36.97],
  [15.4, 42.04],
  [13.51, 42.66],
  [15.96, 45.17],
  [17.08, 45.53],
  [21.32, 45.55],
]
export const tops = [30.53, 30.27, 30.24, 30.24, 30.24, 30.55, 31.17, 31.46, 31.46, 31.46]
export const seating = [1, 2, 4]
export const stand: Point[] = [
  [11.55, 42.03],
  [12.86, 43.27],
]
export const oaks = [
  [18.95, 42.34, 9.1, 4.82, 0],
  [15.61, 43.11, 5.28, 2.18, 1],
  [21.34, 33.18, 8.3, 4.22, 0],
  [22.28, 25.42, 9.2, 4.81, 0],
  [14.44, 19.54, 8.7, 4.4, 0],
  [10.96, -6.6, 9.55, 4.44, 0],
].map(([u, v, h, r, k]): [number, number, number, number, number] => [...p(u, v), h, r, k])
function solid(id: string, a: Point, b: Point, d: number, h: number) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  const q = ([u, v]: Point, w: number) => p(u + ((a[1] - b[1]) * w) / len, v + ((b[0] - a[0]) * w) / len)
  return { id: 'woodmansee-' + id, h, p: [q(a, d), q(b, d), q(b, -0.19), q(a, -0.19)] }
}
export const memorialFixtures = [
  ...edge
    .slice(1)
    .map((b, i) =>
      solid('wall-' + i, edge[i], b, seating.includes(i) ? 0.76 : 0.21, i < 5 ? 0.69 : 1.16)
    ),
  solid('directory', stand[0], stand[1], 0.17, 1.8),
  ...oaks.map(([x, z], i) => ({
    id: 'woodmansee-oak-' + i,
    h: 3.4,
    p: [
      [x - 0.16, z - 0.16],
      [x - 0.16, z + 0.16],
      [x + 0.16, z + 0.16],
      [x + 0.16, z - 0.16],
    ] as Point[],
  })),
]
