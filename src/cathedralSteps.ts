import { inAvenue } from './avenuePlan'
import { cathedralFace } from './brazosTenthPlan'

// Tenth rises towards San Jacinto. Retain a small crossfall in the landing.
// The outer steps turn along the Brazos side of the smaller turret.
export const lowerFlight = {
  run: 0.322,
  rise: 0.158,
  count: 10,
  front: 357.32,
  left: 109.59,
  right: 135.5,
  back: cathedralFace + 10 * 0.322,
}
export const porchFlight = {
  run: 0.297,
  rise: 0.152,
  count: 3,
  front: 360.84,
  left: 119.48,
  right: 123.98,
}
export const landingY = (u: number) => 33.59 + 0.025 * (u - 112.81)
export function cathedralWalk(x: number, z: number, base: number) {
  const [u, v] = inAvenue(x, z)
  const { front, left, right, back, count, rise, run } = lowerFlight
  const d = Math.min(v - front, u - left, right - u, back - v)
  if (d < 0) return base
  const step = Math.min(count, 1 + Math.floor(d / run))
  const porch = porchFlight
  const top =
    u >= porch.left && u <= porch.right && v >= porch.front && v <= cathedralFace
      ? Math.min(porch.count, 1 + Math.floor((v - porch.front) / porch.run)) * porch.rise
      : 0
  return Math.max(base, landingY(u) - (count - step) * rise + top)
}

// The coarse terrain was interpolating the upper landing into the first
// risers. Taper the surrounding walk into the toe, outside the carriageway.
export function approachWeight(x: number, z: number) {
  if (x < -8 || x > 24 || z < 371 || z > 392) return 0
  const [u, v] = inAvenue(x, z)
  const { front, left, right, back } = lowerFlight
  return Math.max(0, Math.min(1, 1 + Math.min(v - front, u - left, right - u, back - v) / 1.89))
}

export function approachBase(x: number, z: number, h: number) {
  const blend = approachWeight(x, z)
  if (!blend) return h
  const [u] = inAvenue(x, z)
  return h + blend * (landingY(u) - lowerFlight.count * lowerFlight.rise - h)
}
