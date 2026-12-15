import type { Building, Point } from './world'

export const norwoodId = '588848'
type Plate = [Point[], number | null, number]

// The north facade of 119 W Eighth is our baseline. Work in local
// metres across and down the block, preserving each original corner.
export function norwoodPlates(b: Building): Plate[] {
  if (b.id !== norwoodId) return []
  const p = b.p,
    [x, z] = p[4]
  const theta = Math.atan2(p[3][1] - z, p[3][0] - x),
    c = Math.cos(theta),
    s = Math.sin(theta)
  const at = (u: number, v: number): Point => [x + u * c - v * s, z + u * s + v * c]
  function split(i: number, j: number, t: number): Point {
    const [a, d] = p[i],
      [h, k] = p[j]
    const f = (t + (a - x) * s - (d - z) * c) / ((k - d) * c - (h - a) * s)
    return [a + (h - a) * f, d + (k - d) * f]
  }
  const nw = split(4, 5, 26.88),
    ne = split(1, 0, 26.88),
    west = split(4, 5, 42.16)
  const a = at(25.04, 57.67),
    e = split(11, 10, 57.67)
  const sw: Point = [p[5][0] + 0.503 * (p[6][0] - p[5][0]), p[5][1] + 0.503 * (p[6][1] - p[5][1])]
  function rect(u: number, v: number, U: number, V: number) {
    return [at(u, v), at(u, V), at(U, V), at(U, v)]
  }
  // Three low roofs and the tower are a partition. No survey ring is
  // redrawn just to make a rectangular plan.
  return [
    [[nw, ne, p[1], p[2], p[3], p[4]], null, 37.55],
    [[west, p[12], p[13], p[0], ne, nw], null, 39.61],
    [[west, p[5], sw, a, e, p[11], p[12]], null, 39.15],
    [[a, sw, p[6], p[7], p[8], p[9], p[10], e], null, 68.35],
    [rect(3.04, 43.72, 20.06, 82.25), 39.15, 45.41],
    // Fourteenth floor. Three central bays on the long axis and four
    // on the short axis continue across the corner terraces.
    [
      [
        at(32.02, 57.67),
        at(32.02, 64.8),
        at(25.04, 64.8),
        at(25.04, 78.06),
        at(32.02, 78.06),
        at(32.02, 84.93),
        at(42.57, 84.93),
        at(42.57, 78.06),
        at(49.39, 78.06),
        at(49.39, 64.8),
        at(42.57, 64.8),
        at(42.57, 57.67),
      ],
      68.35,
      73.73,
    ],
    [rect(32.02, 64.8, 42.57, 78.06), 73.73, 78.66],
    [rect(35.16, 65.27, 39.64, 74.97), 78.66, 81.07],
    [rect(35.44, 80.93, 39.17, 84.93), 73.73, 74.72],
    [rect(36.21, 37.3, 40.91, 42.16), 39.61, 43.31],
  ]
}
