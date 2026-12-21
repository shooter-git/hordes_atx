import { Batch, type V } from './mesh'
import type { Building, Point } from './world'

export const monarch = '271967'
export const colorado = '463431'
export const shoal = '490441'

// Section boundaries are in stories, not equal partitions of total height.
// Preserve the entire source outline at grade. No occupied decks here.
type Tier = [number, number, number, number, number]
export function marketTower(
  b: Building,
  y: number,
  ground: (x: number, z: number) => number,
  near: boolean,
  walls: Batch,
  trim: Batch,
  parcels: number[],
  probe: number
) {
  const apartments = b.id === monarch
  const dark = b.id === colorado
  const base = b.p
  const center = base.reduce<Point>(
    (v, p) => [v[0] + p[0] / base.length, v[1] + p[1] / base.length],
    [0, 0]
  )
  const top = y + b.h
  const ring = (scale: number) =>
    base.map<Point>(([x, z]) => [
      center[0] + (x - center[0]) * scale,
      center[1] + (z - center[1]) * scale,
    ])
  const tiers: Tier[] = apartments
    ? [
        [1, 0.112, 3, 1, 0xac9b84],
        [0.965, 0.89, 23, 12, 0xcbbca7],
        [0.874, 1, 3, 3, 0x859ca2],
      ]
    : dark
      ? [
          [1, 0.063, 2, 3, 0x514d4a],
          [1, 0.402, 13, 5, 0x404954],
          [0.863, 0.455, 1, 2, 0x485767],
          [0.967, 1, 16, 2, 0x365673],
        ]
      : [
          [1, 0.044, 1, 3, 0x81766b],
          [1, 0.41, 13, 5, 0x5f6669],
          [0.915, 0.965, 14, 10, 0x728d99],
          [0.82, 1, 1, 10, 0x768e92],
        ]
  let bottom = y
  for (const [scale, ratio, levels, style, color] of tiers) {
    const points = scale === 1 ? base : ring(scale)
    const roof = y + ratio * b.h
    const step = (roof - bottom) / levels
    for (let j = 0; j < points.length; j++) {
      const [x, z] = points[j],
        [X, Z] = points[(j + 1) % points.length]
      const length = Math.hypot(X - x, Z - z)
      if (length < 0.01) continue
      const dx = (X - x) / length,
        dz = (Z - z) / length
      const bays = Math.max(1, Math.round(length / (apartments ? 3.18 : 2.37)))
      const pt = (t: number, height: number, offset = 0): V => [
        x + dx * t - dz * offset,
        height,
        z + dz * t + dx * offset,
      ]
      const face = (t: number, w: number, a: number, b: number, off: number, c: number) => {
        trim.quad(pt(t, a, off), pt(t + w, a, off), pt(t + w, b, off), pt(t, b, off), c)
      }
      for (let k = 0; k < 4; k++) parcels.push(17.29 + j * 1.739, probe)
      walls.quad(
        pt(0, bottom),
        pt(length, bottom),
        pt(length, roof),
        pt(0, roof),
        color,
        bays,
        levels,
        0.81,
        style * 256
      )
      if (bottom === y) face(0, length, Math.min(y, ground(x, z), ground(X, Z)) - 1, y, 0, 0x79766f)
      if (!near) continue
      face(0, length, roof - 0.19, roof, 0.025, apartments ? 0xd7ccb7 : 0xabb8bd)
      if (length < 3) continue
      const pitch = length / bays
      if (style === 5) {
        // Screen the parking floors with fins and horizontal slab breaks.
        for (let k = 0; k < bays; k++)
          face(k * pitch, 0.14, bottom, roof, 0.065, dark ? 0x30363e : 0xb3b2a9)
        for (let k = 1; k < levels; k++)
          face(0, length, bottom + k * step - 0.14, bottom + k * step, 0.037, 0x909893)
      } else if (bottom === y) {
        for (let k = 0; k < bays; k++) face(k * pitch, 0.19, bottom, roof, 0.06, 0x464548)
        if (length > 13)
          trim.quad(
            pt(1, y + 3.7),
            pt(length - 1, y + 3.7),
            pt(length - 1, y + 3.7, 1.4),
            pt(1, y + 3.7, 1.4),
            0x383d41
          )
      } else if (levels > 1) {
        for (let k = 0; k < bays; k += apartments ? 3 : 1) {
          face(
            k * pitch,
            apartments ? 0.24 : 0.095,
            bottom,
            roof,
            0.05,
            apartments ? 0xe1d6c7 : dark ? 0x35404b : 0xc8d1d6
          )
        }
        for (let k = 0; k < levels; k++) {
          const h = bottom + step * k
          face(0, length, h, h + 0.138, 0.04, apartments ? 0xdfcfbf : dark ? 0x2c3944 : 0xbec5c4)
          const south = dx > 0.74
          const terrace = apartments
            ? length > 5 && Math.abs(dz) > 0.55
            : !dark && south && j === 2 && k < 11
          if (!terrace) continue
          const wide = apartments ? Math.min(length * 0.72, 5.4) : Math.min(length * 0.26, 14)
          const d = apartments ? 1.12 : 1.42
          const start = apartments ? (length - wide) * 0.52 : length * 0.18
          const end = start + wide
          trim.quad(pt(start, h), pt(end, h), pt(end, h, d), pt(start, h, d), 0x8f8e81)
          face(start, wide, h - 0.16, h, d, 0xe1d7c5)
          face(start, wide, h + 0.05, h + 0.91, d, 0x5c7783)
          face(start, wide, h + 0.91, h + 0.99, d, 0xcbd3ce)
          for (const t of [start, end])
            trim.quad(pt(t, h), pt(t, h, d), pt(t, h + 0.97, d), pt(t, h + 0.97), 0x789198)
        }
      }
    }
    trim.cap(points, roof, roof === top ? 0x949491 : 0x817e72)
    bottom = roof
  }
}
