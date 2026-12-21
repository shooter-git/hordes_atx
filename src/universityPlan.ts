import plan from './data/university.json'
import type { Building, Point } from './world'

export function universityPoint(dx: number, dz: number, x = plan.origin[0], z = plan.origin[1]): Point {
  const u = Math.cos(plan.angle),
    v = Math.sin(plan.angle)
  return [x + u * dx - v * dz, z + v * dx + u * dz]
}
export const courts = plan.courts.map((ring) => ring.map(([x, z]) => universityPoint(x, z)))
// Ground-level collision follows the trim, independent of the surveyed
// footprint. The usable east entry is on the opposite side of the building.
export const arcade: Building[] = [
  [-20.3, 26.7, 19.62, 28.17],
  [-36.14, 40.4, -19.36, 42.21],
  [-20.6, 27, -19.36, 41.3],
  [18.46, 27, 20, 41.3],
  [18.46, 40.4, 35.02, 42.21],
].map(([x, z, X, Z], i) => ({
  id: 'mall-trim-' + i,
  h: 8,
  p: [universityPoint(x, z), universityPoint(X, z), universityPoint(X, Z), universityPoint(x, Z)],
}))
export const steps = {
  north: plan.stairs.p[2][1],
  south: plan.stairs.p[0][1],
  center: plan.stairs.p[1][0],
  count: 5,
}
export const stepDepth = (steps.south - steps.north) / steps.count
export function mallRise(x: number, z: number) {
  if (x < 36 || x > 74 || z < -1213 || z > -1200) return 0
  const a = x - plan.origin[0],
    b = z - plan.origin[1],
    c = Math.cos(plan.angle),
    s = Math.sin(plan.angle)
  const u = c * a + s * b,
    v = c * b - s * a
  if (Math.abs(u - steps.center) < 15 && v >= steps.north && v <= steps.south) return 0.15
  return 0
}
export const clockHeight = 76.06
// Each clock faces out from one of the four projecting walls. Retain the
// small differences between the lengths in the export.
export const dials = [9, 4, 0, 14].map((i) => {
  const p = plan.clock.p,
    [x, z] = p[i],
    [X, Z] = p[(i + 1) % p.length]
  const angle = (Math.round((Math.atan2(Z - z, x - X) * 2) / Math.PI) * Math.PI) / 2
  return { x: (x + X) / 2, z: (z + Z) / 2, angle }
})
export const shaftCenter = [0, 1].map((i) => plan.shaft.p.reduce((s, p) => s + p[i], 0) / 4) as Point
