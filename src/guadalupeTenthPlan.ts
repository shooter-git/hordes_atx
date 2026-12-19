import { avenue as a } from './avenuePlan'
import type { Building, Point } from './world'
export const office = '633540',
  holt = '652663',
  rusk = '507138',
  ninth = '526673',
  corner = '733659',
  low = '714865'
export function isGuadalupeTenth(id: string) {
  return [office, holt, rusk, ninth, corner, low].includes(id)
}
type Plate = [Point[], number | null, number]
function ring(u: number, v: number, U: number, V: number) {
  return [a(u, v), a(u, V), a(U, V), a(U, v)]
}
function box(u: number, v: number, U: number, V: number, y: number | null, Y: number): Plate {
  return [ring(u, v, U, V), y, Y]
}

export function guadalupeTenthPlates(b: Building): Plate[] {
  const p = b.p
  switch (b.id) {
    case office: {
      const x: Point = [p[1][0] + 0.3961 * (p[2][0] - p[1][0]), p[1][1] + 0.3961 * (p[2][1] - p[1][1])]
      return [
        [[x, p[2], p[3], p[4]], null, 39.28],
        [[x, p[4], p[5], p[6], p[1]], null, 43.71],
        [[p[0], p[1], p[6], ...p.slice(7)], null, 41.04],
        box(-329.84, 250.28, -288.52, 265.75, 41.04, 49.91),
        box(-329.41, 266.55, -295.84, 283.91, 41.04, 41.93),
        box(-322.9, 270.12, -314.36, 279.51, 41.93, 44.16),
        box(-297.19, 259.82, -288.64, 265.42, 49.91, 54.41),
      ]
    }
    case holt:
      return [[p, null, 39.61], box(-365.23, 325.68, -361.21, 331.36, 39.61, 41.29)]
    case rusk:
      return [
        [p, null, 42.18],
        [[p[1], p[2], p[3], p[4], a(-294.57, 379.47), a(-308.09, 379.54), p[0]], 42.18, 43.38],
        box(-315.8, 362.99, -308.21, 379.51, 43.38, 44.28),
        box(-315.76, 379.51, -294.66, 384.69, 43.38, 44.29),
        box(-315.76, 365.73, -312.61, 368.27, 44.28, 46.09),
        box(-297.08, 380.92, -294.76, 384.46, 44.29, 46.02),
      ]
    case corner:
      return [[p, null, 40.04]]
    case ninth:
      return [[p, null, 38.91]]
    case low:
      return [[p, null, 37.1]]
    default:
      return []
  }
}
