import type { Building, Point } from './world'
import { avenue as a } from './avenuePlan'
import type { Plates } from './lavacaDetails'

// West Sixth to Eighth, Rio Grande to Nueces. Absolute heights relative
// to the game lake. 701 Rio and the hotel replaced the 2017 roof returns.
export const sayers = '675245',
  office = '588988',
  gilfillan = '588017',
  carriage = '486167',
  martin = '568273',
  rio = '506563',
  seven = '735287',
  ranch = '587544',
  trailer = '462908',
  corner = '487808',
  hotel = '530377',
  club = '569049'
const terrace: Record<string, number> = {
  [sayers]: 27.52,
  [office]: 25.48,
  [gilfillan]: 29.34,
  [carriage]: 25.94,
  [martin]: 30.12,
  [rio]: 38.99,
  [seven]: 35.79,
  [ranch]: 20.42,
  [trailer]: 18.79,
  [corner]: 18.3,
  [hotel]: 19.72,
  [club]: 24.17,
}
export const isRio = (id: string) => Object.hasOwn(terrace, id)
export function rect(u: number, v: number, U: number, V: number): Point[] {
  return [a(u, v), a(u, V), a(U, V), a(U, v)]
}
export function rioPlates(b: Building): Plates {
  const y = terrace[b.id]
  if (!y) return []
  const q: Plates = [[b.p, null, y]]
  function layer(u: number, v: number, U: number, V: number, Y: number, h = y) {
    q.push([rect(u, v, U, V), h, Y])
  }
  switch (b.id) {
    case sayers:
      layer(-688.12, 572.32, -672.57, 587.96, 30.52)
      layer(-687.62, 577.46, -683.75, 582.71, 30.38)
      layer(-686.02, 573.41, -684.94, 574.42, 32.32)
      break
    case office:
      layer(-686.9, 592.84, -683.31, 594.95, 26.69)
      break
    case gilfillan:
      layer(-648.93, 581.83, -628.89, 600.97, 33.41)
      layer(-649.1, 581.57, -628.74, 601.16, 36.62, 33.41)
      layer(-648.97, 599.47, -639.93, 604.87, 34.24)
      layer(-654.26, 585.73, -648.93, 591.21, 30.17)
      break
    case martin:
      layer(-636.98, 641.31, -622.78, 650.69, 33.05)
      layer(-632.65, 636.35, -621.44, 642.86, 32.49)
      layer(-631.38, 629.34, -623.35, 636.46, 31.86)
      layer(-628.06, 644.6, -626.95, 645.58, 34.96)
      break
    case carriage:
      layer(-621.27, 619.83, -615.59, 629.08, 26.79)
      break
    case rio:
      layer(-676.41, 628.33, -655.14, 643.81, 41.18)
      break
    case seven: {
      // The south-east wall crosses the plan diagonally. The return-free
      // slot beside it is the open pool, not part of the residential shaft.
      const crown = [
        a(-697.61, 687.45),
        a(-697.54, 719.42),
        a(-668.41, 719.29),
        a(-641.79, 687.89),
        a(-646.79, 682.65),
        a(-650.04, 682.41),
        a(-659.45, 685.4),
        a(-659.47, 687.47),
      ]
      q.push([crown, y, 92.31])
      layer(-681.43, 698.52, -675.02, 705.56, 94.47, 92.31)
      layer(-673.05, 693.21, -665.11, 696.09, 93.48, 92.31)
      break
    }
    case ranch:
      layer(-635.56, 682.91, -624.15, 702.24, 21.94)
      layer(-623.91, 688.19, -618.1, 699.04, 25.88)
      layer(-643.85, 702.63, -624.93, 715.36, 25.14)
      layer(-643.84, 715.36, -624.93, 720.41, 27.12)
      break
    case corner:
      layer(-630.9, 731.45, -617.92, 748.08, 19.12)
      layer(-630.83, 727.94, -626.14, 731.45, 19.15)
      break
    case hotel:
      // South courtyard between two brick wings. The pool pavilion rises
      // above the restaurant but stays well below the hotel rooms.
      layer(-680.51, 727.51, -633.72, 742.9, 34.28)
      layer(-680.43, 742.9, -665.24, 765.48, 37.73)
      layer(-646.84, 742.9, -633.91, 765.43, 37.73)
      layer(-667.84, 754.21, -658.36, 765.47, 23.73)
      layer(-667.03, 729.17, -651.18, 739.24, 37.58, 34.28)
      break
    case club:
      layer(-701.84, 728.91, -684.09, 734.88, 27.41)
      layer(-699.98, 734.88, -695.87, 761.48, 27.27)
      layer(-690.87, 734.88, -684.12, 765.29, 27.31)
      layer(-694.49, 741.18, -692.83, 750.29, 29.39)
  }
  return q
}

// Top center, top elevation, width, run, outward unit direction and
// lower landing. The stairs and pedestrian grade share the same limits.
export const rioPorches = {
  [sayers]: [-690.28, 580.18, 20.38, 2.59, 2.94, -1, 0, 18.92],
  [martin]: [-630.25, 650.71, 23.48, 2.59, 3.83, 0, 1, 21.88],
  [gilfillan]: [-640.83, 579.1, 25.51, 2.9, 3.23, 0, -1, 24.23],
} as const
// The two cantilevered porches project beyond the collision outlines.
// Their full slabs are walkable behind the top riser, including the
// corners outside the stair width. Martin's gallery is inside its ring.
const paths = [
  [rioPorches[sayers], 2.39, 6.83, 0.32],
  [rioPorches[gilfillan], 2.78, 5.41, 0.106],
  [rioPorches[martin], 0.35, 2.59, 0],
] as const
export function rioWalk(u: number, v: number, h: number) {
  if (u < -694 || u > -628 || v < 575 || v > 655) return h
  for (const [[x, z, y, w, n, a, b, toe], depth, width, lip] of paths) {
    const run = (u - x) * a + (v - z) * b,
      d = Math.abs((u - x) * b - (v - z) * a)
    if (run < -depth || run > n + 0.35 || d > width / 2 + 0.16) continue
    if (run <= lip && depth > 1) {
      const cover = Math.min(1, (run + depth) / 0.16, (width / 2 + 0.16 - d) / 0.16)
      return h + cover * (y - h)
    }
    if (d > w / 2 + 0.16) continue
    const q = Math.min(1, (run + 0.35) / 0.35, (n + 0.35 - run) / 0.35, (w / 2 + 0.16 - d) / 0.19)
    return h + q * (y + (toe - y) * Math.max(0, Math.min(1, run / n)) - h)
  }
  return h
}
