import type { Point } from './world'

type Box = { left: number; right: number; top: number; bottom: number }

// A strip or parcel can extend far outside its owning tile. Keep one
// authoritative batch for crossings, bridge joints and paint continuity.
// Only outliers require extra checks. The 120 m bias leaves at least
// 55 m of lead distance at the smallest detail radius on Low.
const bias = 120
export class StreamRange {
  private spill: Box[] = []
  constructor(
    readonly x: number,
    readonly z: number
  ) {}
  add(points: Point[], margin: number) {
    let left = Infinity,
      right = -Infinity,
      top = Infinity,
      bottom = -Infinity
    for (const [x, z] of points) {
      left = Math.min(left, x - margin)
      right = Math.max(right, x + margin)
      top = Math.min(top, z - margin)
      bottom = Math.max(bottom, z + margin)
    }
    const dx = Math.max(this.x - left, right - this.x)
    const dz = Math.max(this.z - top, bottom - this.z)
    if (dx * dx + dz * dz > bias * bias) this.spill.push({ left, right, top, bottom })
  }
  distance(x: number, z: number) {
    const center = Math.hypot(this.x - x, this.z - z)
    if (center <= bias) return center
    let closest = (center - bias) ** 2
    for (const box of this.spill) {
      const dx = Math.max(box.left - x, x - box.right, 0)
      const dz = Math.max(box.top - z, z - box.bottom, 0)
      closest = Math.min(closest, dx * dx + dz * dz)
      if (!closest) return bias
    }
    return Math.sqrt(closest) + bias
  }
}
