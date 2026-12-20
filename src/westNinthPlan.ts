import type { Building, Point } from './world'

export const rise = '571037',
  office = '719137',
  north = '550197',
  middle = '696587',
  south = '717130',
  corner = '675979',
  uphill = '530392',
  lower = '525659'
export function isWestNinth(id: string) {
  return [rise, office, north, middle, south, corner, uphill, lower].includes(id)
}
// Block-local axes put the origin on the northwest corner of 811 Nueces.
// Heights below are metres above the lake, including the raised parking slabs.
const c = Math.cos(0.312),
  s = Math.sin(0.312)
export function ninth(u: number, v: number): Point {
  return [-702.65 + c * u - s * v, 267.81 + s * u + c * v]
}
export function ninthRect(u: number, v: number, U: number, V: number) {
  return [ninth(u, v), ninth(u, V), ninth(U, V), ninth(U, v)]
}
type Plate = [Point[], number | null, number]
function box(u: number, v: number, U: number, V: number, y: number, Y: number): Plate {
  return [ninthRect(u, v, U, V), y, Y]
}
export function westNinthPlates(b: Building): Plate[] {
  const p = b.p
  switch (b.id) {
    case rise:
      return [
        [p, null, 36.71],
        // The white tower runs east along the alley. Only the lower west
        // pavilion carries the pool. The east wing reaches San Antonio.
        [[p[0], p[1], p[2], p[3], p[4], ninth(19.21, 62.61), p[11]], 36.71, 46.36],
        [[p[11], ninth(19.21, 62.61), p[4], ...p.slice(5, 11)], 36.71, 87.02],
        box(29.5, 44.05, 33.25, 51.83, 87.02, 90.34),
        box(34.44, 44.44, 41.48, 54.68, 87.02, 90.51),
        box(71.27, 44.64, 77.2, 51.32, 87.02, 90.42),
        ...[26.34, 36.2, 46.29, 56.68, 66.53].map((u) => box(u, 55.31, u + 6, 59.12, 87.02, 88.47)),
      ]
    case office:
      return [
        [p, null, 33.36],
        [[p[0], p[1], ninth(40.69, 36.56), ninth(40.69, -3.08)], 33.36, 34.74],
        box(60.03, -2.67, 85.37, 35.88, 33.36, 54.58),
        box(61.52, -0.52, 81.92, 35.87, 54.58, 57.84),
        box(67.58, 14.39, 74.84, 22.65, 57.84, 61.97),
      ]
    case north:
      return [[p, null, 23.14], [p, 23.14, 25.87], box(0, 3.93, 5.1, 9.26, 23.14, 24.32)]
    case middle:
      return [
        [p, null, 22.83],
        [p, 22.83, 25.02],
      ]
    case south:
      return [
        [p, null, 22.76],
        box(0.26, 27.09, 12.1, 36.74, 22.76, 25.08),
        box(10.2, 29.15, 15.15, 36.73, 22.76, 24.46),
      ]
    case lower:
      return [
        [p, null, 29.25],
        [p, 29.25, 31.16],
      ]
    case uphill:
      return [
        [p, null, 34.32],
        [p, 34.32, 36.5],
      ]
    case corner:
      return [
        [p, null, 37.91],
        box(60.08, 73.55, 73.03, 81.91, 37.91, 40.24),
        box(68.98, 71.52, 78.34, 84.74, 37.91, 40.83),
        box(60.71, 71.48, 64.55, 77.31, 37.91, 39.62),
        box(76.92, 72.2, 80.1, 79.24, 37.91, 39.23),
      ]
    default:
      return []
  }
}
