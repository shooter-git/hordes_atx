import { avenue } from './avenuePlan'
import type { Point } from './world'
import type { Plates } from './lavacaDetails'

export const deckY = 17.14
// City Impervious Cover 2023, 578704. The coping curves around a
// planted bed. Points in the rotated street frame, west to east.
export const basin: Point[] = [
  [-549.96, 703.32],
  [-548.36, 703.44],
  [-548.17, 703.58],
  [-548.03, 703.81],
  [-547.91, 704.06],
  [-547.82, 704.33],
  [-547.75, 704.6],
  [-547.7, 704.87],
  [-547.7, 705.14],
  [-547.8, 710.08],
  [-542.44, 710],
  [-542.35, 701.26],
  [-549.93, 701.06],
]
export const planRing = (points: Point[]) => points.map(([u, v]) => avenue(u, v))
export const jet: Point = [-538.8, 717.48]
export const octagon = (r: number) =>
  Array.from({ length: 8 }, (_, i): Point => [
    jet[0] + r * Math.cos((i * Math.PI) / 4),
    jet[1] - r * Math.sin((i * Math.PI) / 4),
  ])
export const trees: Point[] = [
  [-528.45, 703.03],
  [-533.71, 702.48],
  [-529.46, 709.22],
]
export const tables: Point[] = Array.from({ length: 4 }, (_, i) => [
  -533.2 + (i % 2) * 3.65,
  715.64 + Math.floor(i / 2) * 5.66,
])
export const boxes: [number, number, number, number, number][] = [
  ...trees.map(([u, v]): [number, number, number, number, number] => [
    u - 0.09,
    v - 0.09,
    u + 0.09,
    v + 0.09,
    20.38,
  ]),
  ...tables.map(([u, v]): [number, number, number, number, number] => [
    u - 1.11,
    v - 0.5,
    u + 1.11,
    v + 0.5,
    17.98,
  ]),
  [-550.37, 727.72, -527.09, 728.63, 21.75],
  [-550.03, 710.35, -541.85, 710.46, 18.24],
  [-542.09, 701.14, -541.98, 710.36, 18.24],
  [-550.08, 703.41, -547.71, 710.34, 17.91],
  [-547.06, 725.19, -546.26, 726.02, 17.96],
  [-531.35, 725.42, -530.55, 726.25, 17.96],
]
export const passage = [-540.08, -536.12] as const
// West Seventh runs 0.77 degrees off the local frame. Use the exact
// points along that edge and the opposite side of the stair tower.
export function portalEnd(p: Point[], j: number, side: number) {
  const a = p[j],
    b = p[j + 1]
  const t = 0.5 + (((side ? 1 : -1) * 1.98) / Math.hypot(b[0] - a[0], b[1] - a[1])) * (j === 0 ? -1 : 1)
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] as Point
}
export function posadaPlates(p: Point[], h: number): Plates {
  const a = portalEnd(p, 0, 0),
    b = portalEnd(p, 0, 1),
    c = portalEnd(p, 10, 0),
    d = portalEnd(p, 10, 1)
  return [
    [[a, ...p.slice(1, 11), c], null, h],
    [[b, d, ...p.slice(11), p[0]], null, h],
    [[a, c, d, b], 19.86, h],
    [
      planRing([
        [-541.19, 682.45],
        [-541.19, 700.78],
        [-535.25, 700.78],
        [-535.25, 682.45],
      ]),
      h,
      28.22,
    ],
    [planRing(octagon(1.88)), null, 17.85],
    [planRing(octagon(0.166)), 17.85, 19.38],
    [planRing(basin), null, 17.18],
    ...boxes.map(([u, v, U, V, H]): Plates[number] => [
      planRing([
        [u, v],
        [u, V],
        [U, V],
        [U, v],
      ]),
      null,
      H,
    ]),
  ]
}
export function posadaGrade(u: number, v: number, ground: number) {
  if (u < -551 || u > -526 || v < 682.26 || v > 729) return ground
  if (v < 697.8) {
    if (u < -540.6 || u > -535.5) return ground
    return 16.705 + Math.min(1, Math.max(0, (v - 682.37) / 15.4)) * (deckY - 16.705)
  }
  if (v > 728.42) return ground
  return deckY + Math.min(1, Math.max(0, (v - 724.56) / 1.79)) * 0.62
}
