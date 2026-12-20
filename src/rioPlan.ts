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
// Locations in the local street grid, constrained by strips 1150 and 1151.
const plantScreen = [
  [-692.08, 691.27],
  [-692.18, 712.71],
  [-669.28, 712.91],
  [-653.33, 696.71],
  [-653.33, 691.61],
]
function sevenWall(west: number, north: number) {
  return [
    a(west, north),
    a(west, 718.21),
    a(-668.74, 718.17),
    a(-664.74, 714.59),
    a(-661.99, 710.68),
    a(-658.07, 706.59),
    a(-655.44, 703.02),
    a(-651.33, 698.92),
    a(-648.64, 695.32),
    a(-645.02, 691.79),
    a(-642.31, 687.95),
    a(-647.13, 683.98),
    a(-650.05, 683.31),
    a(-658.52, 686.08),
    a(-658.54, north + 0.17),
  ]
}
export const ranchSlope = (v: number) => 24.944 + (v - 705.83) * 0.165
export const ranchArc = (u: number) => 25.96 - 0.203 * (u + 621.24) ** 2 - 0.008 * (u + 621.24) ** 4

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
      // Lower roof and upper cornice have different returns on both
      // street elevations. Keep the long diagonal's four projecting bays.
      const shaft = sevenWall(-699.23, 686.52)
      const penthouse = sevenWall(-697.47, 688.42)
      q.push([shaft, y, 85.93], [penthouse, 85.93, 92.31])
      layer(-679.59, 701.68, -674.72, 703.22, 94.47, 92.31)
      layer(-676.02, 697.8, -673.61, 705.67, 93.91, 92.31)
      layer(-680.22, 700.21, -677.48, 702.04, 93.68, 92.31)
      layer(-673.05, 693.21, -668.48, 695.86, 93.14, 92.31)
      // Tall, very narrow bands surround the plant. Only these screen
      // strips intercept a ray, leaving the roof within them accessible.
      for (let i = 0; i < plantScreen.length; i++) {
        const [x, z] = plantScreen[i],
          [u, v] = plantScreen[(i + 1) % plantScreen.length]
        const d = 0.122 / Math.hypot(u - x, v - z),
          dx = (v - z) * d,
          dz = (x - u) * d
        q.push([
          [a(x - dx, z - dz), a(u - dx, v - dz), a(u + dx, v + dz), a(x + dx, z + dz)],
          92.31,
          94.42,
        ])
      }
      break
    }
    case ranch:
      layer(-635.56, 682.91, -624.82, 703.29, 21.94)
      // Barrel roof along Nueces, stepped for collision only.
      for (let i = 0; i < 8; i++) {
        const x = -624.76 + i * 0.88
        layer(x, 688.23, x + 0.88, 699.47, ranchArc(x + 0.44))
      }
      layer(-643.84, 702.99, -624.41, 705.83, 24.19)
      for (let i = 0; i < 8; i++) {
        const z = 705.83 + i * 1.8325
        layer(-643.84, z, i < 5 ? -624.41 : -624.98, z + 1.8325, ranchSlope(z + 0.91625))
      }
      break
    case corner:
      layer(-630.9, 731.45, -617.92, 748.08, 19.12)
      layer(-630.83, 727.94, -626.14, 731.45, 19.15)
      layer(-626.09, 750.96, -624.88, 753.36, 19.37)
      layer(-621.99, 750.78, -621.31, 759.89, 19.11)
      layer(-629.92, 757.07, -628.22, 757.93, 19.41)
      layer(-625.92, 757.4, -625.24, 764.11, 19.1)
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
      layer(-701.84, 728.91, -684.09, 734.85, 27.41)
      layer(-701.72, 734.85, -697.34, 747.27, 27.03)
      layer(-690.84, 734.85, -684.12, 763.89, 27.31)
      layer(-693.95, 739.94, -692.19, 749.94, 29.39)
      layer(-701.72, 747.27, -697.27, 750.09, 28.51)
      layer(-701.72, 750.09, -697.23, 761.27, 27.27)
      layer(-689.31, 763.89, -684.12, 766.22, 27.04)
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
