import { avenue } from './avenuePlan'
import type { Building, Point } from './world'

export const brazosPlaceId = '508060'
type Plate = [Point[], number | null, number]

function between(a: Point, b: Point, t: number): Point {
  return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]
}
function rectangle(u: number, v: number, U: number, V: number) {
  return [avenue(u, v), avenue(u, V), avenue(U, V), avenue(U, v)]
}

// Absolute roof levels in the project datum. Keep the City outline around
// the Ninth Street notch and the short projecting corner on Brazos. Shared
// edges intentionally reuse the same endpoints in opposite directions.
export function brazosPlacePlates(b: Building): Plate[] {
  if (b.id !== brazosPlaceId) return []
  const p = b.p
  const a = avenue(69.45, 519.42),
    bend = between(p[17], p[16], 0.147)
  const b1 = avenue(69.34, 527.53),
    c = avenue(69.09, 540.73),
    d = avenue(61.65, 540.56)
  const e = avenue(62.91, 520.12),
    f = avenue(62.79, 527.41)
  const q = between(p[2], p[1], 0.34),
    r = between(p[2], p[1], 0.67)
  const Q = between(p[4], e, 0.43),
    R = between(p[4], e, 0.85)
  return [
    [[p[0], p[1], ...p.slice(19)], null, 38.59],
    [[p[1], a, bend, p[17], p[18], p[19]], null, 56.48],
    [[a, b1, c, d, ...p.slice(7, 17), bend], null, 59.59],
    [[p[4], p[5], p[6], p[7], d, c, b1, f, e, R, Q], null, 34.77],
    // The roof at the alley rises gradually east. Three shallow steps
    // approximate the ramp so each game occluder has a constant level.
    [[p[2], p[3], p[4], Q, q], null, 40.73],
    [[q, Q, R, r], null, 41.22],
    [[r, R, e, f, b1, a, p[1]], null, 41.94],
    [rectangle(70.01, 509.17, 84.49, 519.28), 56.48, 59.19],
    [rectangle(74.51, 498.72, 81.72, 502.67), 56.48, 59.08],
    [rectangle(71.78, 527.62, 84.56, 551.31), 59.59, 62.93],
    [rectangle(78.37, 521.02, 84.46, 527.46), 59.59, 67.26],
    [rectangle(66.18, 541.42, 71.69, 547.13), 59.59, 65.58],
    [rectangle(71.78, 541.42, 76.37, 547.13), 62.93, 65.58],
    [rectangle(56.97, 532.31, 64.88, 538.97), 34.77, 42.91],
    [rectangle(50.03, 520.32, 62.53, 527.34), 34.77, 36.16],
  ]
}
