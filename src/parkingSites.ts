import records from './data/parkingSites.json'
import { avenue } from './avenuePlan'
import type { Point } from './world'

// The local v axis points into the building. The local u axis follows
// the front edge. All distances use metres and all heights use lake zero.
export type ParkingSite = {
  id: string
  // A single footprint may enclose multiple independent structures.
  building?: string
  x: number
  z: number
  dx: number
  dz: number
  width: number
  length: number
  gate: number
  span: number
  base: number
  rise: number
  levels: number
  // Sentries, when the count differs from what the number of decks implies.
  crew?: number
  // Deck indices run from the lowest slab to the highest.
  entryLevel?: number
  apron?: number
}
export function parkingPoint(p: ParkingSite, u: number, v: number): Point {
  return [p.x + p.dz * u + p.dx * v, p.z - p.dx * u + p.dz * v]
}
export function parkingLocal(p: ParkingSite, x: number, z: number): Point {
  const X = x - p.x,
    Z = z - p.z
  return [p.dz * X - p.dx * Z, p.dx * X + p.dz * Z]
}
function bay(
  id: string,
  u: number,
  v: number,
  heading: number,
  width: number,
  length: number,
  gate: number,
  span: number,
  base: number,
  rise: number,
  levels: number,
  apron = 3
): ParkingSite {
  const [x, z] = avenue(u, v),
    [dx, dz] = avenue(Math.sin(heading), Math.cos(heading))
  return { id, x, z, dx, dz, width, length, gate, span, base, rise, levels, apron }
}
export const parkingSites: ParkingSite[] = [
  bay('734506', -290.31, 715.94, -Math.PI / 2 - 0.006, 18.74, 84.6, -3.14, 5.92, 24.82, 3.53, 6),
  bay('735287', -699.46, 702.04, Math.PI / 2 - 0.004, 30.34, 54, -6.96, 7.6, 15.74, 2.85, 7),
  bay('503676', -508.43, 711.8, -Math.PI / 2 - 0.013, 31, 54, 7.15, 5.9, 14.02, 2.91, 1, 8),
  ...records.map((p) => {
    const norm = Math.hypot(p.dx, p.dz)
    return { ...p, dx: p.dx / norm, dz: p.dz / norm }
  }),
]
