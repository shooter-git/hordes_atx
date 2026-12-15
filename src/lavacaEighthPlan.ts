import { avenue as a, inAvenue } from './avenuePlan'
import type { Building, Point } from './world'
export const administration = '507924',
  brown = '570316',
  probate = '527540',
  travis = '654017'
export function isLavacaEighth(id: string) {
  return [administration, brown, probate, travis].includes(id)
}
type Plate = [Point[], number | null, number]
function cut(p: Point, q: Point, u: number, axis = 0): Point {
  const x = inAvenue(...p)[axis],
    f = (u - x) / (inAvenue(...q)[axis] - x)
  return [p[0] + f * (q[0] - p[0]), p[1] + f * (q[1] - p[1])]
}
function box(u: number, v: number, U: number, V: number, h: number, H: number): Plate {
  return [[a(u, v), a(u, V), a(U, V), a(U, v)], h, H]
}
export function lavacaEighthPlates(b: Building): Plate[] {
  const p = b.p
  switch (b.id) {
    case administration:
      return [
        [p, null, 101.41],
        box(-249.41, 635.31, -201.14, 649.67, 101.41, 107.44),
        box(-261.85, 626.54, -253.37, 654.67, 101.41, 104.61),
        box(-242.81, 643.83, -229.25, 649.07, 107.44, 108.22),
      ]
    case brown: {
      const n = cut(p[0], p[1], -209.43),
        s = cut(p[8], p[9], -209.64)
      // The light well opens to the west from the second floor up.
      return [
        [[n, ...p.slice(1, 9), s], null, 38.52],
        [[p[0], n, s, p[9]], null, 34.56],
        [
          [
            p[0],
            n,
            a(-209.48, 593.97),
            a(-198.61, 594.1),
            a(-198.7, 600.32),
            a(-209.56, 600.29),
            s,
            p[9],
          ],
          34.56,
          65.36,
        ],
        box(-197.84, 589.91, -190.43, 603.43, 65.36, 69.91),
        box(-191.94, 609.02, -189.12, 614.24, 65.36, 70.42),
        box(-263.12, 576.36, -251.28, 614.38, 38.52, 40.25),
      ]
    }
    case probate: {
      const west = p[13],
        east = cut(p[0], p[20], 524.94, 1)
      const c = p[7],
        d = a(-211.88, 520.83)
      const v = a(-211.94, 524.84)
      return [
        [[west, ...p.slice(14), east, v, p[8]], null, 48.88],
        [[p[8], v, d, c], null, 44.93],
        [[c, d, v, east, ...p.slice(0, 7)], null, 36.09],
        [[p[8], p[9], p[10], p[11], p[12], west], null, 48.72],
        box(-229.28, 537.4, -216.58, 546.85, 48.88, 53.22),
        box(-226.57, 537.53, -218.59, 544.01, 53.22, 54.04),
      ]
    }
    case travis: {
      const n = cut(p[2], p[3], -224.83),
        s = cut(p[4], p[5], -225.24)
      return [
        [[n, p[3], p[4], s], null, 42.79],
        [[p[0], p[1], p[2], n, s, p[5], p[6], p[7]], null, 58.98],
        box(-254.19, 481.01, -232.08, 489.87, 42.79, 45.27),
        box(-222.12, 467.28, -210.16, 477.23, 58.98, 65.03),
      ]
    }
    default:
      return []
  }
}
export function eighthWalk(x: number, z: number, base: number) {
  if (x < -390 || x > -363 || z < 443 || z > 464) return base
  const [u, v] = inAvenue(x, z)
  if (u < -228.06 || u > -217.98 || v < 546.72 || v > 552.36) return base
  const t = Math.min(1, Math.max(0, (v - 548.75) / 1.72))
  const y = v <= 550.47 ? 32.604 - t * 0.994 : 31.61 - 0.147 * (v - 550.47)
  return Math.max(base, y)
}
