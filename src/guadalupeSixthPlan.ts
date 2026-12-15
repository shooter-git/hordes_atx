import { avenue as a, inAvenue } from './avenuePlan'
import { setbacks } from './roofPlan'
import type { Building, Point } from './world'
export const atx = 'osm-55932534',
  ironworks = '675486',
  lodge = '633858',
  vault = '734506'
export function isGuadalupeSixth(id: string) {
  return [atx, ironworks, lodge, vault].includes(id)
}
type Plate = [Point[], number | null, number]
function cut(p: Point, q: Point, u: number, axis = 0): Point {
  const x = inAvenue(...p)[axis],
    f = (u - x) / (inAvenue(...q)[axis] - x)
  return [p[0] + f * (q[0] - p[0]), p[1] + f * (q[1] - p[1])]
}
function ring(u: number, v: number, U: number, V: number) {
  return [a(u, v), a(u, V), a(U, V), a(U, v)]
}
function box(u: number, v: number, U: number, V: number, y: number | null, Y: number): Plate {
  return [ring(u, v, U, V), y, Y]
}

export function guadalupeSixthPlates(b: Building): Plate[] {
  const p = b.p
  if (b.id === vault) {
    const layers = setbacks[b.id]
    return [
      ...layers.map(({ p: r, top, parent }): Plate => [
        r ?? p,
        parent < 0 ? null : layers[parent].top,
        top,
      ]),
      box(-375.45, 686.61, -371.61, 695.31, 46.27, 49.66),
      box(-328.06, 686.74, -323.57, 694.44, 46.27, 49.29),
    ]
  }
  if (b.id === lodge)
    return [
      [p, null, 37.16],
      box(-318.22, 685.74, -293.8, 694.88, 37.16, 39.02),
      box(-319.36, 686.16, -311.67, 692.93, 39.02, 41.77),
    ]
  if (b.id === ironworks) {
    const x = cut(p[0], p[1], -310.09),
      y = cut(p[6], p[7], -310.48)
    const n = cut(p[11], p[12], -297.53),
      a1 = cut(p[9], p[10], 813.66, 1),
      r = a(-297.98, 813.49),
      t = a(-310.39, 813.24)
    return [
      [[x, ...p.slice(1, 7), y, t], null, 24.97],
      [[p[0], x, t, r, n, p[12]], null, 29.38],
      [[n, r, a1, p[10], p[11]], null, 26.19],
      [[t, y, p[7], p[8], p[9], a1, r], null, 26.56],
    ]
  }
  if (b.id === atx)
    return [
      [p, null, 57.77],
      box(-375.46, 794.71, -327.29, 829.31, 57.77, 96.24),
      box(-373.18, 798.39, -329.66, 825.93, 96.24, 101.84),
      box(-370.27, 795.19, -332.24, 829.06, 101.84, 221.33),
      box(-367.23, 795.83, -335.49, 828.42, 221.33, 225.88),
    ]
  return []
}
