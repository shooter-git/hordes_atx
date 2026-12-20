import { avenue as a } from './avenuePlan'
import type { Building, Point } from './world'
import type { Plates } from './lavacaDetails'

export const office408 = '567624',
  lowHouse = '589406',
  apartments1100 = '590676',
  outbuilding = '657123',
  centralChristian = '732323'
export function isGuadalupeWest(id: string) {
  return (
    id === office408 ||
    id === lowHouse ||
    id === apartments1100 ||
    id === outbuilding ||
    id === centralChristian
  )
}
function between(p: Point, q: Point, t: number): Point {
  return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]
}
function box(u: number, v: number, U: number, V: number, y: number, Y: number): Plates[number] {
  return [[a(u, v), a(u, V), a(U, V), a(U, v)], y, Y]
}

// Cut the mapped wall runs at the two clerestory lines. Both the nave
// and hall run east–west. The lower connecting wing encloses the court.
function sanctuary(p: Point[]): Plates {
  const n = between(p[2], p[3], 0.086),
    s = between(p[2], p[3], 0.956)
  const N = between(p[23], p[22], 0.24),
    S = between(p[23], p[22], 0.742)
  const join = between(p[19], p[18], 0.322),
    rear = between(p[19], p[18], 0.988)
  return [
    [[p[0], p[1], p[2], n, N, ...p.slice(23)], null, 44.3],
    [[n, s, S, N], null, 51.15],
    [[s, ...p.slice(3, 8), join, ...p.slice(19, 23), S], null, 44.3],
    [[p[7], p[8], p[9], rear, join], null, 46.08],
    [[p[9], ...p.slice(10, 18), p[18], rear], null, 49.98],
    box(-431.02, 128.07, -398, 135.55, 51.15, 52.71),
    box(-430.85, 130.48, -398, 133.11, 52.71, 54.13),
    box(-433.64, 157.66, -408.05, 167.45, 49.98, 51.18),
    box(-433.05, 145.33, -422.1, 155.48, 46.08, 47.87),
    box(-426.95, 137.18, -422.32, 141.47, 44.3, 51.81),
  ]
}
export function guadalupeWestPlates(b: Building): Plates {
  const p = b.p
  if (b.id === centralChristian) return sanctuary(p)
  if (b.id === office408)
    return [
      [p, null, 55.85],
      box(-431.18, 202.96, -429.96, 205.4, 55.85, 57.89),
      box(-433.51, 210.46, -429.03, 212.67, 55.85, 57.6),
      [
        [
          a(-438.46, 214.92),
          a(-438.46, 222.85),
          a(-433.81, 222.85),
          a(-433.81, 220.28),
          a(-435.26, 220.28),
          a(-435.26, 214.92),
        ],
        55.85,
        58.54,
      ],
    ]
  if (b.id === apartments1100)
    return [
      [p, null, 43.08],
      box(-410.95, 202.13, -401, 219.45, 43.08, 44.89),
      box(-407.93, 205.52, -404.32, 216.36, 44.89, 46.72),
    ]
  if (b.id === lowHouse) return [[p, null, 39.83], box(-421.09, 202.03, -416.95, 219.43, 39.83, 41.39)]
  if (b.id === outbuilding) return [[p, null, 39.54], box(-448.37, 159.92, -444.7, 166.22, 39.54, 40.36)]
  return []
}
