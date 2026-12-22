import type { Point } from './world'
import { countyPoint } from './civicGrade'

// San Antonio plaza, looking west. The footprint of 677392 is offset from the
// surveyed roof. Preserve the length and use the actual eaves and ridge.
export const west = -17.35,
  east = 3.6,
  ridge = 7.08,
  half = 3.425
export const stations = [-16.55, -11.65, -6.75, -1.85, 3.05]
export const lamps = [-14.3, -7.8, 0.45]
export const bins = [
  [-12.7, 2.68],
  [-5.1, 10.98],
]
export const seats = [
  [-9, 2.58, 1],
  [-2.65, 2.58, 1],
  [1.13, 2.58, 1],
  [-9.45, 10.98, -1],
  [-2.7, 10.98, -1],
]
/** Round white columns, thicker than a person is wide (width estimated by eye). */
export const column = { v: 3.32, r: 0.3 }
function footprint(id: string, u: number, v: number, w: number, d: number, h: number) {
  const p: Point[] = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([a, b]) => countyPoint(u + (a * w) / 2, v + (b * d) / 2))
  return { id: 'civic-plaza-' + id, p, h }
}
export const plazaFixtures = [
  footprint('glazing', west + 0.09, 7.25, 0.18, 10.86, 4.28),
  footprint('planting', -6.9, 12.04, 20.3, 0.99, 0.53),
  ...stations.flatMap((u, i) =>
    [-1, 1].map((side) =>
      footprint('column-' + i + '-' + (side < 0 ? 'n' : 's'), u, ridge + side * column.v, 0.52, 0.52, 4.14)
    )
  ),
  ...lamps.map((u, i) => footprint('lamp-' + i, u, 11.42, 0.19, 0.19, 3.4)),
  ...bins.map(([u, v], i) => footprint('bin-' + i, u, v, 0.58, 0.58, 0.86)),
  ...seats.map(([u, v], i) => footprint('bench-' + i, u, v, 2.05, 0.68, 0.91)),
]

// Model the canopy as parallel roof slices above the pavement, preserving
// the sloping envelope even when the line of sight is above street level.
export function plazaRoof() {
  return Array.from({ length: 14 }, (_, i) => {
    const v = ridge + half * (i / 7 - 1),
      end = v + half / 7
    const top = (a: number) => 34.49 - (1.09 * Math.abs(a - ridge)) / half
    return {
      id: '677392',
      p: [countyPoint(west, v), countyPoint(east, v), countyPoint(east, end), countyPoint(west, end)],
      underside: Math.min(top(v), top(end)) - 0.2,
      h: Math.max(top(v), top(end)) + 0.05,
    }
  })
}
