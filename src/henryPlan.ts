import { avenue } from './avenuePlan'
import type { Building, Point } from './world'

export const hallId = '528638',
  hotelId = '594752'
export const isHenry = (id: string) => id === hallId || id === hotelId
type Plate = [Point[], number | null, number]
export const peak = avenue(-148.45, 750.7)
export const apex = 44.43

export function between(a: Point, b: Point, t: number): Point {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
}

function hall(p: Point[]): Plate[] {
  const center = [p[2], p[3], p[12], p[13]]
  // The west loggia has a raised stone base across the recessed wall in
  // the City polygon. Its edge is the chord between the two projecting wings.
  const q: Plate[] = [
    [[p[0], p[1], p[2], p[13], p[14], p[15]], null, 37.36],
    [[p[4], p[5], p[6], p[9], p[10], p[11], p[12], p[3]], null, 37.32],
    [center, null, 39.8],
    [[p[1], p[4], p[3], p[2]], null, 32.91],
    [[p[6], p[7], p[8], p[9]], null, 32.87],
  ]
  // Horizontal slices for the lighting bake. The exterior uses four
  // continuous pitched faces from the inset eave to the same high point.
  for (let i = 0; i < 6; i++) {
    const rise = (apex - 39.8) / 6
    q.push([
      center.map((a) => between(a, peak, 0.055 + (0.945 * i) / 6)),
      39.8 + rise * i,
      39.8 + rise * (i + 1),
    ])
  }
  q.push([
    [avenue(-144.7, 755.95), avenue(-144.7, 757.06), avenue(-143.6, 757.06), avenue(-143.6, 755.95)],
    39.8,
    43.28,
  ])
  return q
}
function hotel(p: Point[]): Plate[] {
  // The 2017 survey predates this tower. These secondary setbacks are
  // fitted to built photographs, within the six-corner City perimeter.
  const a = between(p[0], p[5], 0.266),
    b = between(p[1], p[2], 0.322),
    c = between(p[0], p[5], 0.51),
    d = between(p[1], p[2], 0.618),
    e = between(c, d, 0.55),
    f = between(c, d, 0.87),
    k = between(p[3], p[2], 0.71)
  return [
    [[p[0], p[1], b, a], null, 78.7],
    [[a, b, d, f, e, c], null, 85.41],
    [[c, e, p[3], p[4], p[5]], null, 85.41],
    [[e, f, k, p[3]], null, 37.1],
    [[f, d, p[2], k], null, 34.2],
  ]
}
export function henryPlates(b: Building): Plate[] {
  if (b.id === hallId) return hall(b.p)
  if (b.id === hotelId) return hotel(b.p)
  return []
}
