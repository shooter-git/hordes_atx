import { avenue as a } from './avenuePlan'
import type { Building, Point } from './world'
export const residence = '551321',
  cottage = '698282',
  carriage = '487267',
  shed = '549738',
  garage = '502598',
  county = '504304'
export function isGuadalupeEighth(id: string) {
  return [residence, cottage, carriage, shed, garage, county].includes(id)
}
type Plate = [Point[], number | null, number]
function ring(u: number, v: number, U: number, V: number) {
  return [a(u, v), a(u, V), a(U, V), a(U, v)]
}
function box(u: number, v: number, U: number, V: number, y: number | null, Y: number): Plate {
  return [ring(u, v, U, V), y, Y]
}

export function guadalupeEighthPlates(b: Building): Plate[] {
  const p = b.p
  switch (b.id) {
    case county:
      return [
        [p, null, 39.48],
        [[p[0], p[3], a(-360.14, 635.74), a(-330.24, 635.92), p[10], p[11]], 39.48, 85.69],
        box(-329.16, 599.38, -313.59, 611.63, 85.69, 90.84),
        box(-338.36, 612.32, -327.34, 624.47, 85.69, 88.14),
        box(-336.14, 615.69, -330.32, 619.41, 88.14, 93.06),
      ]
    case garage:
      return [
        [p, null, 56.26],
        box(-373.79, 513.62, -361.75, 550.4, 56.26, 57.11),
        box(-361.75, 532.03, -343.39, 550.42, 56.26, 57.93),
        box(-343.39, 513.46, -325.24, 550.68, 56.26, 58.82),
        box(-325.24, 513.62, -291.55, 532.25, 56.26, 57.79),
        box(-307.59, 532.25, -291.64, 550.79, 56.26, 57.05),
        box(-334.95, 546.14, -328.04, 550.5, 58.82, 63.24),
        box(-295.16, 514.26, -291.63, 519.78, 57.79, 60.08),
      ]
    case residence:
      return [
        [p, null, 35.04],
        // The three-sided gallery is open below the balustraded deck.
        [p, 38.92, 39.32],
        box(-313.21, 475.66, -299.36, 488.83, 35.04, 44.12),
        box(-317.97, 486.24, -312.28, 495.83, 35.04, 42.3),
        box(-313.21, 475.66, -299.36, 488.83, 44.12, 47.22),
        box(-317.97, 486.24, -312.28, 495.83, 42.3, 43.91),
      ]
    case cottage:
      return [
        [p, null, 37.87],
        box(-339.21, 476.66, -324.6, 486.78, 37.87, 40.54),
        box(-339.04, 472.69, -332.38, 479.72, 37.87, 40.71),
        box(-338.02, 486.78, -330.91, 494.36, 37.87, 38.92),
      ]
    case carriage:
      return [
        [p, null, 38.71],
        [p, 38.71, 40.51],
      ]
    case shed:
      return [
        [p, null, 37.16],
        [p, 37.16, 37.83],
      ]
    default:
      return []
  }
}
