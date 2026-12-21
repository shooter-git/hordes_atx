import type { Point } from './world'
import { avenue as a } from './avenuePlan'
import { height, stairPoint, type Flight } from './ninthNorthPlan'
export type Landings = Record<string, [number, number, number, number]>
export function landingHeight(approaches: Flight[], landings: Landings, u: number, v: number, h: number) {
  for (const s of approaches) {
    const [l, n, r, b] = landings[s.id]
    if (u >= l && u <= r && v >= n && v <= b) return s.top
    const x = u - s.u,
      z = v - s.v,
      d = x * s.dx + z * s.dz
    if (d >= 0 && d < s.run && Math.abs(x * s.dz - z * s.dx) < s.w / 2)
      return height(s, Math.floor((d * s.n) / s.run))
  }
  return h
}
// Guard the exposed sides all the way to the wall. The front rail
// terminates at the outer strings of the stairs, leaving a clear approach.
export function landingRails(landings: Landings, s: Flight) {
  const [l, n, r, b] = landings[s.id]
  const segments: [Point, Point][] = []
  for (const side of [-1, 1]) {
    const u = s.dz ? (side < 0 ? l : r) : s.u,
      v = s.dx ? (side < 0 ? n : b) : s.v
    const depth = s.dx ? r - l : b - n
    const corner = a(u, v)
    segments.push(
      [corner, a(u - s.dx * depth, v - s.dz * depth)],
      [corner, stairPoint(s, ((s.dz ? -s.dz : s.dx) * side * s.w) / 2, 0)]
    )
  }
  return segments
}
