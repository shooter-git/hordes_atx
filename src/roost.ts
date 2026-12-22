import districts from './data/districts.json'
import type { Volume } from './northPlan'
import type { Point } from './world'

// The Roost: the Grackle's pad on the roof of Sixth and Guadalupe, the tallest
// tower in the middle of downtown. The pad is at config.grackle; the aircraft
// faces off the roof to the south-east, over Congress Avenue and the lake.
// Everything that stands there is behind it or to its sides, so that way out
// is clear. The stair is the one the building's lobby already leads to.
const { x, z, yaw, roof } = districts.grackle
export const roost = { id: roof, x, z, yaw }
const sin = Math.sin(yaw),
  cos = Math.cos(yaw)
/** Ahead of and to the right of the parked aircraft, on the map. */
export const roostPoint = (ahead: number, right: number): Point => [x + ahead * sin + right * cos, z - ahead * cos + right * sin]
/** And back: how far ahead and to the right a place on the map is. */
export const inRoost = (a: number, b: number): Point => [(a - x) * sin - (b - z) * cos, (a - x) * cos + (b - z) * sin]

// Radius of the painted circle.
export const circle = 6.75
// What stands on the roof, as boxes: middle ahead and right, length ahead,
// width across and height.
export type Fixture = { name: string; u: number; v: number; l: number; w: number; h: number }
export const fixtures: Fixture[] = [
  { name: 'charger', u: -2.4, v: -7.1, l: 0.62, w: 0.42, h: 1.5 },
  { name: 'cells', u: -4.6, v: -7.3, l: 1.9, w: 0.74, h: 1.32 },
  { name: 'generator', u: -7.7, v: -5.6, l: 2.5, w: 1.15, h: 1.5 },
  { name: 'bench', u: -7.4, v: 6.3, l: 0.86, w: 2.3, h: 0.95 },
  { name: 'mast', u: -5.2, v: 8.3, l: 0.18, w: 0.18, h: 4.6 },
]
// The stair's own frame: its landing, where the lobby lets a visitor out, and
// the way from there to the pad. The stairhouse stands behind the landing.
export const landing = { x: -641.23, z: 561.2 }
export const way = Math.atan2(x - landing.x, landing.z - z)
const stairs = { back: 2.75, l: 2.5, w: 3.3, h: 2.75 }
export const stairhouse = { ...stairs, x: landing.x - stairs.back * Math.sin(way), z: landing.z + stairs.back * Math.cos(way) }

// The building's own plant, square to its walls, west of the stair.
export const square = 0.3128
export const units = [
  { x: -657.5, z: 569, l: 5.2, w: 2.3, h: 2.1 },
  { x: -653.6, z: 570.3, l: 5.2, w: 2.3, h: 2.1 },
  { x: -646.5, z: 572.5, l: 2.2, w: 3.4, h: 1.25 },
]

const box = (cx: number, cz: number, turn: number, l: number, w: number): Point[] => {
  const s = Math.sin(turn),
    c = Math.cos(turn)
  return ([[1, 1], [1, -1], [-1, -1], [-1, 1]] as const).map(([a, b]): Point => [cx + (a * l * s) / 2 + (b * w * c) / 2, cz - (a * l * c) / 2 + (b * w * s) / 2])
}
/** The same things for walkers, rounds and rotors to meet, on a roof at y. */
export const roostVolumes = (y: number): Volume[] => [
  ...fixtures.map((f) => ({ id: 'roost-' + f.name, p: box(...roostPoint(f.u, f.v), yaw, f.l, f.w), h: y + f.h, underside: y - 0.05 })),
  ...units.map((f, i) => ({ id: 'roost-unit' + i, p: box(f.x, f.z, square, f.l, f.w), h: y + f.h, underside: y - 0.05 })),
  { id: 'roost-stairs', p: box(stairhouse.x, stairhouse.z, way, stairhouse.l, stairhouse.w), h: y + stairhouse.h, underside: y - 0.05 },
]
