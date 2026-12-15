import type { Point } from './world'

export const countyGarage = '568150'
const c = Math.cos(0.312),
  s = Math.sin(0.312)
export const garagePoint = (u: number, v: number): Point => [
  -625.655 + c * u - s * v,
  196.45 + s * u + c * v,
]
export const inGarage = (x: number, z: number): Point => [
  c * (x + 625.655) + s * (z - 196.45),
  c * (z - 196.45) - s * (x + 625.655),
]

// The flight and the municipal ring differ slightly on the north and
// south. Keep the wall against the registered footprint and use the
// surveyed split, intermediate heights and turnarounds inside it.
export const halfWidth = 31.44,
  halfLength = 19.75,
  split = 1.18,
  turn = -18.1,
  upperEdge = 28.25
export const lampU = [-18, -9, 9.4, 18.5],
  lampY = [46.24, 46.83, 47.97, 48.55]
export const cores = [
  { a: -1.37, b: 1.84, n: -3.2, s: 5.2, y: 44.81 },
  { a: 1.84, b: 4.4, n: -3.2, s: 2, y: 43.96 },
  { a: 28.41, b: halfWidth, n: -17.93, s: -11.17, y: 45.46 },
]
export const stations = [-halfWidth, turn, -15.5, 15.5, 18.25, upperEdge, halfWidth]
// City Impervious Cover 2023. Each pair gives the ends of the
// paved driveway where it touches the registered exterior. The following
// points trace its two flared edges at the curb, in the same local axes.
export const driveCuts = [
  { id: 459645, north: true, a: -25.27, b: -18.05, mouth: [-27.74, -16.77], neck: [-25.82, -17.86] },
  { id: 580811, north: true, a: -7.84, b: -1.55, mouth: [-10.1, 0.48], neck: [-7.7, -1.26] },
  { id: 525055, north: false, a: -3.71, b: -0.16, mouth: [-4.38, 1.12], neck: [-3.63, 0.02] },
  { id: 607975, north: false, a: 5.11, b: 9.03, mouth: [3.9, 9.87], neck: [5.04, 9.13] },
] as const
// An interaction point in the mapped approach, independent of any
// pedestrian door. The entrance location has no street-photo confirmation.
export const garageAccess = garagePoint((driveCuts[1].a + driveCuts[1].b) / 2, -21.4)
// San Antonio is nearly level across the two cuts. Ease into the
// surrounding terrain at both corners, away from the West 10th profile.
export function garageGrade(x: number, z: number, base: number) {
  if (x < -608 || x > -573 || z < 183 || z > 231) return base
  const [u, v] = inGarage(x, z)
  const w = Math.max(0, Math.min(1, (u - 26) / 5, (42 - u) / 4.38, (19 - Math.abs(v)) / 8))
  const t = Math.max(0, Math.min(1, (u - 32.5) / 5.12))
  const y = 30.57 - 0.0047 * (v + 1.5) - t * (0.07 + 0.01765 * (v + 1.5))
  return base + (y - base) * w
}
export const westY = 41.29
export const landing = garagePoint(-25, 0)
export function slab(u: number, south: boolean) {
  if (u <= turn) return westY
  if (u >= 18.25) return south ? 42.77 : 39.77
  const h = (x: number) => (south ? 42.094 + 0.04092 * x : 40.5905 - 0.04326 * x)
  if (u < -15.5) return westY + ((h(-15.5) - westY) * (u - turn)) / 2.6
  // Short transitions join the independently fitted lines to the flat ends.
  const end = south ? 42.77 : 39.77
  return h(u) + (end - h(18.25)) * Math.max(0, (u - 15.5) / 2.75)
}
export function garageFloor(u: number, v: number) {
  return slab(u, v >= split || (u >= upperEdge && v >= -11.17))
}
export function garageWalk(x: number, z: number) {
  const [u, v] = inGarage(x, z)
  if (Math.abs(u) > halfWidth - 0.58 || Math.abs(v) > halfLength - 0.58) return
  if (u >= turn - 0.44 && Math.abs(v - split) < 0.58) return
  if (v < split && u >= upperEdge - 0.55) return
  if (cores.some((b) => u > b.a - 0.4 && u < b.b + 0.4 && v > b.n - 0.4 && v < b.s + 0.4)) return
  if (Math.abs(v - 1.7) < 0.52 && lampU.some((a) => Math.abs(u - a) < 0.52)) return
  // Leave toe clearance at the wheel stops along the outer rows.
  if (Math.abs(Math.abs(v) - (halfLength - 1.16)) < 0.39) {
    const bay = (u + 19.23) / 2.68
    if (bay >= 0 && bay < 15 && Math.abs(bay - Math.floor(bay) - 0.5) * 2.68 < 1.13) return
  }
  return garageFloor(u, v)
}
export function garageTop(x: number, z: number) {
  const [u, v] = inGarage(x, z)
  for (const b of cores) if (u >= b.a && u <= b.b && v >= b.n && v <= b.s) return b.y
  if (Math.abs(v - 1.7) < 0.14) {
    const i = lampU.findIndex((a) => Math.abs(u - a) < 0.14)
    if (i >= 0) return lampY[i]
  }
  if (u > halfWidth - 0.23) return 43.82
  const barrier = Math.abs(u) > halfWidth - 0.21 || Math.abs(v) > halfLength - 0.21
  if (u >= turn && v >= split && v <= split + 0.204) return slab(u, true) + 1.05
  if (Math.abs(u - upperEdge) < 0.12 && v >= -11.17 && v <= split) return slab(u, true) + 1.05
  return garageFloor(u, v) + (barrier ? 1.05 : 0)
}
