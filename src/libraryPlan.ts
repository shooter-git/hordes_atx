import canopy from './data/speedwayTrees.json'
import type { Point } from './world'
export const stacks = '652349'
export const rotation = 0.0815
const c = Math.cos(rotation),
  s = Math.sin(rotation)
export function campusLibrary(u: number, v: number): Point {
  return [96.97 + c * u - s * v, -973.55 + s * u + c * v]
}
export function inLibrary(x: number, z: number): Point {
  const a = x - 96.97,
    b = z + 973.55
  return [a * c + b * s, b * c - a * s]
}
export const court: Point[] = [
  [53.1, 20.7],
  [42.2, 20.7],
  [42.1, 31.7],
  [39.4, 33.9],
  [39.4, 41.35],
  [37.1, 41.35],
  [37.1, 51.9],
  [53.1, 51.9],
]
export const towers = [
  [35.55, 45.9, 37.1, 98.1],
  [53.3, 0.4, 54.6, 59.7],
  [81.95, 109.9, 83.35, 144.6],
  [128.5, 39.9, 130, 98.6],
]
export const plantRoom: Point[] = [
  [88.7, 75.8],
  [102.4, 89.8],
  [93.6, 98],
  [80.4, 84.5],
]
export const schoolRoof = 56.45,
  libraryRoof = 57.49
export const topOfStack = (u: number, v: number) => {
  if (u > 79 && u < 103 && Math.abs(u + v - 175) < 14 && Math.abs(u - v - 7) < 10) return 61.77
  for (const [a, b, c, d] of towers) if (u > a && v > b && u < c && v < d) return 61.03
  if (u < 35.25 || (u < 53 && v < 52)) return schoolRoof
  if ((u - v > 48.9 && u < 95) || (u + v > 223.44 && v > 93)) return 59.19
  return libraryRoof
}
// Coarser terrain can otherwise protrude through the lower entrance
// where the apron meets a neighbouring terrain tile.
export function refineLibrary(x: number, z: number) {
  return (x >= 120 && x <= 210 && z >= -990 && z <= -900) || (x === 200 && z === -870)
}
export const atPlaza = (x: number, z: number) => x > 139 && x < 240 && z > -982 && z < -856
// The upper west pavement flattens into the main entrance plaza. Along
// the diagonal, a protected light well drops below the elevated walk.
export function plazaGrade(x: number, z: number, height: number) {
  const [u, v] = inLibrary(x, z)
  if (v > 74 && v < 101 && u > 130 && u < 141) {
    const t = Math.min(1, (v - 74) / 5, (101 - v) / 5, (u - 130) / 2, (141 - u) / 5)
    return height + Math.max(0, 31.4 - height) * t
  }
  const weight = Math.max(
    0,
    Math.min(1, (u - 51) / 7, (137 - u) / 7, (v + 5) / 13, (51 - v) / 9, (u - v - 45) / 6)
  )
  const walk = Math.max(34.82 - 0.0068 * (u - 95), 36.76 - 0.051 * (u - 55))
  return height + weight * Math.max(0, walk - height)
}
export const lightWell = {
  id: 'library-retaining-wall',
  h: 1.1,
  p: [
    [69.65, 49.4],
    [69.65, 62.14],
    [95.11, 62.14],
    [95.11, 49.4],
  ].map(([u, t]) => campusLibrary(u, u - t)),
}
export const piers = [-4.95, -23.45].map((v) => ({
  id: 'link-pier',
  h: 5.1,
  p: Array.from({ length: 12 }, (_, j) =>
    campusLibrary(42.33 + 0.524 * Math.cos((j * Math.PI) / 6), v + 0.524 * Math.sin((j * Math.PI) / 6))
  ),
}))
// Small fixtures share their plan with collision and save recovery.
export const lamps = [65, 75, 86, 98, 124].map((u) => [u, u === 65 ? -1.9 : u > 90 ? 21 : u - 68])
export const bollards = [99, 102.45, 105.9, 109.35, 112.8, 116.25, 119.7]
// Seven mapped street trees followed by twelve projected crown centers.
export const libraryTrees = canopy.map(([u, v, h]): [number, number, number, number, number] => {
  const [x, z] = campusLibrary(u, v)
  return [x, z, h, h * 0.42, 0]
})
export const studyTables = [
  [100.7, 20.43],
  [105.2, 24.71],
  [115.15, 20.58],
  [123.14, 23.6],
]
function solid(x: number, z: number, w: number, d: number, h: number) {
  return {
    id: 'link-pier',
    h,
    p: [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([a, b]) => campusLibrary(x + a * w * 0.5, z + b * d * 0.5)),
  }
}
piers.push(solid(42.575, -32.45, 1.79, 6, 2.64))
for (const [a, b, c, d] of towers) piers.push(solid((a + c) / 2, (b + d) / 2, c - a, d - b, 26))
for (let i = 0; i < 8; i++) piers.push(solid(129.87 - i * 3.91, 42.04, 0.54, 1.69, 4.19))
for (const [x, z] of lamps) piers.push(solid(x, z, 0.312, 0.312, 4.13))
for (const x of bollards) piers.push(solid(x, 32.3, 0.21, 0.21, 0.88))
for (const v of [94.3, 80.21]) piers.push(solid(135.16, v, 0.124, 0.127, 4.32))

for (const [x, z] of studyTables) piers.push(solid(x, z, 1.84, 1.84, 1.1))
for (const [x, z] of canopy) piers.push(solid(x, z, 0.34, 0.34, 2.35))
piers.push(solid(101.72, 38.74, 1.45, 0.86, 1.26))
