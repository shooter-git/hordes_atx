import { dome, roof } from './lbjPlan'
import type { Building, Point } from './world'
import type { Plates } from './lavacaDetails'
import { stripSites } from './eastAvenuePlan'
import { blanton, museum } from './blantonPlan'
import { clip, inset, outline, round } from './rings'
import { bowl, farBowl, farSouth, southEnd } from './stadiumPlan'

export { clip, inset, outline, round }

// Collision and sight volumes of the buildings that have their own model, and
// the plan geometry the models share. Nothing here may import the renderer.
// "Austin": two barrel vaults crossing at the centre, with a round north end.
export const chapel = { id: '570651', x: 210.6, z: -778.2, turn: 0.0862, half: 3.68, south: 14.3, east: 9.7, west: 9.7, north: 5.8, top: 8.55 }

// The state offices. Lidar has none for the two buildings opened since 2022;
// their storeys come from published floor counts at 4.35 m each.
export const jordan = { id: '463088', high: 98.8, low: 92.4 }
export const bush = { id: '570925', high: 91.5, low: 57 }
const split = (p: Point[], a: Point, b: Point) => [clip(p, a, b), clip(p, b, a)]
export const jordanParts = (b: Building) => split(outline(b), [156.1, -361.3], [136.0 + (174.1 - 136) * 0.66, -430.6 + 11.9 * 0.66])
export const bushParts = (b: Building) => split(outline(b), [226.6, -531.5], [255.5, -620])

// Moody Center: a dark drum behind glass below one tilted oval roof.
export const arena = { id: '726134', high: 62.5, low: 52.5, wall: 51.5, set: 9 }
/** Draw a rounded ring towards its middle by a fixed distance. */
export function shrink(p: Point[], by: number): Point[] {
  const x = p.reduce((s, q) => s + q[0], 0) / p.length,
    z = p.reduce((s, q) => s + q[1], 0) / p.length
  return p.map(([a, b]) => {
    const k = 1 - by / Math.hypot(a - x, b - z)
    return [x + (a - x) * k, z + (b - z) * k]
  })
}
export const library = { id: '590259' }
export const portals = ['615315', '625636', '724584', '552406', '573939', '702962', '531887', '531548', '468112']

export const sites: Record<string, (b: Building, y: number) => Plates> = {
  [blanton.smith]: museum,
  [blanton.michener]: museum,
  [chapel.id]: (b, y) => [[b.p, null, y + 5.2]],
  [jordan.id]: (b) => jordanParts(b).map((p, i) => [p, null, i ? jordan.high : jordan.low]),
  [bush.id]: (b) => bushParts(b).map((p, i) => [p, null, i ? bush.low : bush.high]),
  [bowl]: () => farBowl,
  [southEnd]: () => farSouth,
  [library.id]: (b) => [
    [b.p, null, roof],
    [dome.ring, roof, dome.top],
  ],
  [arena.id]: (b) => {
    const p = outline(b)
    return [
      [shrink(p, arena.set), null, arena.wall],
      [p, arena.wall, arena.low],
    ]
  },
}
export const special = (b: Building, y: number) => (sites[b.id] ?? stripSites[b.id])?.(b, y)
