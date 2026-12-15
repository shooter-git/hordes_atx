import { avenue } from './avenuePlan'
import type { Building, Point } from './world'

export const gazebo = '464701',
  northRoof = '591121',
  sideRoof = '700443',
  smallRoof = '733184'
export const halfSpan = 8.146 / 2,
  halfDepth = 3.366 / 2,
  porchHalf = 1.17,
  porchEnd = 3.44
// The mapped 12 m square is the garden plot. Use the design dimensions
// for the much smaller glasshouse, with an approximate central cross gable.
function garden(x: number, z: number): Point {
  return avenue(-229.95 + x * 0.99976 - z * 0.022, 258.5 + x * 0.022 + z * 0.99976)
}
export const westGreenhouse: Building = {
  id: 'west-greenhouse',
  h: 3.707,
  p: [
    garden(-halfSpan, -halfDepth),
    garden(-halfSpan, halfDepth),
    garden(-porchHalf, halfDepth),
    garden(-porchHalf, porchEnd),
    garden(porchHalf, porchEnd),
    garden(porchHalf, halfDepth),
    garden(halfSpan, halfDepth),
    garden(halfSpan, -halfDepth),
  ],
}
export const isWestYard = (id: string) =>
  id === gazebo || id === northRoof || id === sideRoof || id === smallRoof || id === westGreenhouse.id

type Plate = [Point[], number | null, number]
export function centre(p: Point[]): Point {
  let x = 0,
    z = 0
  for (const [a, b] of p) {
    x += a
    z += b
  }
  return [x / p.length, z / p.length]
}
export function inset(p: Point[], scale: number) {
  const [x, z] = centre(p)
  return p.map(([a, b]): Point => [x + scale * (a - x), z + scale * (b - z)])
}

// Class 6 returns just beyond the short City edges agree with the
// broader eaves of OSM 379166269. Keep all overhang above the walls.
export function sideEaves(p: Point[]): Point[] {
  const [x, z] = centre(p)
  return [
    [3, -3.09],
    [-3.22, -3.09],
    [-3.22, 4],
    [3, 4],
  ].map(([u, v]) => {
    const [a, b] = avenue(u, v)
    return [x + a, z + b]
  })
}
// Absolute Y above the lake. Use a low shell and an inset step to
// approximate each sloping roof for the light bake only.
export function westYardPlates(b: Building): Plate[] {
  const p = b.p
  switch (b.id) {
    case gazebo:
      return [
        [p, null, 36.7],
        [p, 39.39, 39.86],
        [inset(p, 0.54), 39.86, 40.41],
      ]
    case northRoof:
      return [
        [p, null, 39.84],
        [inset(p, 0.56), 39.84, 40.6],
      ]
    case sideRoof:
      return [
        [p, null, 37.02],
        [sideEaves(p), 36.84, 37.02],
        [inset(p, 0.68), 37.02, 37.4],
      ]
    case smallRoof:
      return [
        [p, null, 39.84],
        [inset(p, 0.59), 39.84, 40.46],
      ]
    case westGreenhouse.id:
      return [
        [p, null, 39.04],
        [
          [
            garden(-halfSpan, -0.88),
            garden(-halfSpan, 0.88),
            garden(halfSpan, 0.88),
            garden(halfSpan, -0.88),
          ],
          39.04,
          40.597,
        ],
      ]
    default:
      return []
  }
}
