import { avenue, inAvenue } from './avenuePlan'
import type { Building, Point } from './world'

export const brazosId = '622577'
export const brazosColumns = Array.from({ length: 6 }, (_, i) => avenue(39.87 + i * 3.747, 450.68))

// Split the City ring at the street wall behind the two-level portico.
// The gallery slab projects past the municipal outline over public paving.
function cut(a: Point, b: Point, v: number): Point {
  const A = inAvenue(...a)[1],
    B = inAvenue(...b)[1],
    t = (v - A) / (B - A)
  return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]
}
export function brazosWall(b: Building): Point[] {
  const p = b.p
  return [...p.slice(0, 9), cut(p[8], p[9], 447.83), cut(p[10], p[11], 447.83), ...p.slice(11)]
}

// The gabled hall is represented at eave level for conservative occlusion.
// The roof skins follow the measured transverse pitch in brazos.ts.
export function brazosPlates(b: Building): [Point[], number | null, number][] {
  const p = brazosWall(b)
  const n = cut(p[2], p[11], 405.99),
    N = cut(p[13], p[12], 405.99)
  const s = cut(p[2], p[11], 426.4),
    S = cut(p[13], p[12], 426.4)
  const end = cut(p[2], p[11], 436.82)
  return [
    [[p[2], p[3], p[4], p[5], p[6], n], null, 29.02],
    [[p[6], p[7], end, n], null, 35.1],
    [[p[7], p[8], p[9], p[10], p[11], end], null, 36.65],
    [[p[0], p[1], p[2], n, N, p[13]], null, 38.4],
    [[n, s, S, N], null, 42.04],
    [[s, p[11], p[12], S], null, 40.54],
    [
      [avenue(59.63, 426.51), avenue(59.63, 430.61), avenue(63.65, 430.61), avenue(63.65, 426.51)],
      40.54,
      44.68,
    ],
    [
      [avenue(39.43, 447.83), avenue(39.43, 450.95), avenue(58.98, 450.95), avenue(58.98, 447.83)],
      28.59,
      28.97,
    ],
    [
      [avenue(39.43, 447.83), avenue(39.43, 450.95), avenue(58.98, 450.95), avenue(58.98, 447.83)],
      32.08,
      32.81,
    ],
  ]
}
