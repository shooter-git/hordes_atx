import { avenue, inAvenue } from './avenuePlan'
import type { Building, Point } from './world'
export const perryBrooksId = '613259'
type Plate = [Point[], number | null, number]
// In the avenue frame the four municipal corners run from NE to NW,
// then SW and SE. Keep all points on the original edges at the cuts.
export function perryBrooksPlates(b: Building): Plate[] {
  if (b.id !== perryBrooksId) return []
  const p = b.p
  function cut(i: number, j: number, axis: number, value: number): Point {
    const a = p[i],
      d = p[j],
      lo = inAvenue(...a)[axis]
    const t = (value - lo) / (inAvenue(...d)[axis] - lo)
    return [a[0] + (d[0] - a[0]) * t, a[1] + (d[1] - a[1]) * t]
  }
  const v = 593.87,
    w = cut(1, 2, 1, v),
    e = cut(0, 3, 1, v)
  const n = cut(1, 0, 0, 50.52),
    m = avenue(50.52, v)
  // The east deck runs slightly diagonally to a short westward return on Seventh.
  const seam = avenue(63.17, v),
    bend = avenue(62.41, 654.92),
    turn = avenue(58.97, 654.92),
    s = cut(2, 3, 0, 58.97)
  function roof(u: number, t: number, x: number, z: number): Point[] {
    return [avenue(u, t), avenue(u, z), avenue(x, z), avenue(x, t)]
  }
  return [
    [[p[1], w, m, n], null, 29.99],
    [[n, m, e, p[0]], null, 64.82],
    [[w, p[2], s, turn, bend, seam], null, 39.73],
    [[seam, bend, turn, s, p[3], e], null, 50.59],
    [roof(74.89, 583.47, 81.79, v), 64.82, 70.58],
    [roof(81.79, 587.45, 84.56, v), 64.82, 67.86],
    [roof(58.61, 584.51, 62.76, 587.53), 64.82, 68.79],
    [roof(59.5, v, 63.09, 599.67), 39.73, 64.32],
    [roof(73.77, 607.38, 76.98, 617.95), 50.59, 53.18],
    [roof(70.43, 628.09, 75.54, 634.89), 50.59, 54.78],
    [roof(78.97, 627.83, 82.05, 637.46), 50.59, 53.2],
    [roof(64.84, 654.07, 68.9, 655.59), 50.59, 53.04],
    [roof(67.23, 655.59, 68.9, 658.58), 50.59, 53.04],
  ]
}
