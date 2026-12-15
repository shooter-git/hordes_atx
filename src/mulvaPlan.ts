import type { Building, Point } from './world'

// South campus streets rotate just over five degrees from the map axes.
// All elevations are in the game's local lake-relative datum.
export const dobieGarage = '718615'
export const campusAngle = 0.09
const c = Math.cos(campusAngle),
  s = Math.sin(campusAngle)
export function campusPoint(east: number, south: number): Point {
  return [-75.4 + c * east - s * south, -1003.5 + s * east + c * south]
}
const ring = (points: Point[]) => points.map((p) => campusPoint(...p)).reverse()
const rectangle = (left: number, top: number, right: number, bottom: number) =>
  ring([
    [left, top],
    [right, top],
    [right, bottom],
    [left, bottom],
  ])
export const perimeter = ring([
  [11.8, 34],
  [50.5, 34],
  [50.5, 58],
  [89, 58],
  [89, 118],
  [11.8, 118],
])
export const podium = rectangle(14, 61, 83, 116)
export const classrooms = rectangle(14, 61, 71, 116)
export const tower = ring([
  [53, 61],
  [71, 61],
  [71, 105],
  [67, 116],
  [45, 116],
  [45, 78],
])
export const slabs = [
  41.4, 47.1, 52.35, 57.6, 62.6, 67.6, 72.6, 77.6, 82.12, 86.64, 91.16, 95.68, 100.2, 104.72, 109.24,
  113.76, 118.28,
]
export const plate = (level: number) => (level <= 3 ? podium : level <= 7 ? classrooms : tower)
// Reserve the public apron outside the hoarding. Above the fence each
// volume stops at its own slab instead of occluding the entire block.
export const mulvaVolumes: Building[] = [
  { id: dobieGarage, p: perimeter, h: 2.52 },
  { id: dobieGarage, p: podium, h: slabs[3] },
  { id: dobieGarage, p: classrooms, h: slabs[7] },
  { id: dobieGarage, p: tower, h: slabs.at(-1)! },
]
export function mulvaTop(b: Building, grade: number) {
  return b.p === perimeter ? grade + b.h : b.h
}
