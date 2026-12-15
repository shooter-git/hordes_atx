import { Batch, type V } from './mesh'
import type { Building, Point } from './world'

export const westgate = '507192'
export const union24 = '470235'

// The City ring defines the full podium. Fractional insets only affect
// the upper floors. Dimensions of courts and terraces are estimates.
export function housingPlan(p: Point[]) {
  const [a, b, , d] = p
  const at = (u: number, v: number): Point => [
    a[0] + (b[0] - a[0]) * u + (d[0] - a[0]) * v,
    a[1] + (b[1] - a[1]) * u + (d[1] - a[1]) * v,
  ]
  const h = [
    [0.04, 0.04],
    [0.34, 0.04],
    [0.34, 0.33],
    [0.66, 0.33],
    [0.66, 0.04],
    [0.96, 0.04],
    [0.96, 0.96],
    [0.66, 0.96],
    [0.66, 0.67],
    [0.34, 0.67],
    [0.34, 0.96],
    [0.04, 0.96],
  ]
  return { ring: h.map(([u, v]) => at(u, v)), at }
}

export function campusTower(
  b: Building,
  y: number,
  ground: (x: number, z: number) => number,
  near: boolean,
  walls: Batch,
  trim: Batch,
  parcels: number[],
  probe: number
) {
  const isWest = b.id === westgate
  const deck = isWest ? 0 : (b.h * 5) / 29
  const top = y + b.h
  const shell = (
    p: Point[],
    bottom: number,
    roof: number,
    floors: number,
    style: number,
    color: number
  ) => {
    for (let i = 0; i < p.length; i++) {
      const [x, z] = p[i],
        [a, d] = p[(i + 1) % p.length]
      const length = Math.hypot(a - x, d - z),
        u = (a - x) / length,
        v = (d - z) / length
      const cols = isWest && length > 20 ? 10 : Math.max(1, Math.round(length / 2.8))
      const phase = 23.17 + i * 1.221
      for (let j = 0; j < 4; j++) parcels.push(phase, probe)
      walls.quad(
        [x, bottom, z],
        [a, bottom, d],
        [a, roof, d],
        [x, roof, z],
        color,
        cols,
        floors,
        0.76,
        style * 256
      )
      if (bottom === y) {
        const foot = Math.min(y - 1, ground(x, z) - 0.9, ground(a, d) - 0.9)
        trim.quad([x, foot, z], [a, foot, d], [a, y, d], [x, y, z], 0x6f665c)
      }
      if (!near) continue
      const yaw = -Math.atan2(v, u)
      const pt = (t: number, h: number, off: number): V => [x + t * u - v * off, h, z + t * v + u * off]
      const box = (
        t: number,
        h: number,
        off: number,
        w: number,
        height: number,
        depth: number,
        c: number
      ) => trim.box(c, ...pt(t, h, off), w, height, depth, yaw)
      const pitch = length / cols,
        level = (roof - bottom) / floors
      if (isWest) {
        // Ten vertical brick piers and small repeated balcony fronts.
        for (let j = 0; j <= cols; j++) {
          const t = pitch * j
          box(t, bottom + (roof - bottom) * 0.5, 0.05, 0.44, roof - bottom, 0.46, 0xae795d)
          box(t, bottom + (roof - bottom) * 0.5, 0.28, 0.22, roof - bottom, 0.065, 0xd0a280)
        }
        if (length > 20)
          for (let k = 3; k < floors - 1; k++) {
            const floor = bottom + level * k
            for (let j = 0; j < cols; j++) {
              const t = (j + 0.5) * pitch,
                half = pitch * 0.36
              trim.quad(
                pt(t - half, floor, 0.015),
                pt(t + half, floor, 0.015),
                pt(t + half, floor, 0.69),
                pt(t - half, floor, 0.69),
                0xb9a28b
              )
              trim.quad(
                pt(t - half, floor - 0.135, 0.69),
                pt(t + half, floor - 0.135, 0.69),
                pt(t + half, floor, 0.69),
                pt(t - half, floor, 0.69),
                0xdfc6a3
              )
              trim.quad(
                pt(t - half, floor + 0.11, 0.67),
                pt(t + half, floor + 0.11, 0.67),
                pt(t + half, floor + 0.87, 0.67),
                pt(t - half, floor + 0.87, 0.67),
                0x594e44,
                1,
                1,
                0.48
              )
              trim.quad(
                pt(t - half, floor + 0.87, 0.67),
                pt(t + half, floor + 0.87, 0.67),
                pt(t + half, floor + 0.94, 0.67),
                pt(t - half, floor + 0.94, 0.67),
                0xd2be9a
              )
            }
          }
        for (const k of [1, 3, floors - 1])
          box(length / 2, bottom + level * k, 0.13, length + 0.34, 0.34, 0.76, 0xc39b7e)
        box(length / 2, roof - 0.21, 0.16, length + 0.44, 0.42, 0.75, 0xdbc3a0)
      } else if (style === 5) {
        for (let k = 1; k < floors; k++)
          box(length / 2, bottom + level * k, 0.04, length, 0.39, 0.44, 0xa8a8a0)
        for (let j = 0; j <= cols; j += 2)
          box(pitch * j, (bottom + roof) / 2, 0.07, 0.56, roof - bottom, 0.48, 0x787b77)
      } else {
        // Perpendicular fins cast a thin highlight on the folded metal skin.
        for (let j = 0; j <= cols; j++)
          box(
            pitch * j,
            (bottom + roof) / 2,
            0.12,
            0.12,
            roof - bottom,
            0.41,
            j % 2 ? 0x626465 : 0x808282
          )
        box(length / 2, roof - 0.32, 0.08, length + 0.2, 0.62, 0.26, 0x81827e)
      }
    }
    trim.cap(p, roof, 0x797975)
  }
  if (isWest) shell(b.p, y, top, 26, 11, 0xb57c5b)
  else {
    const { ring, at } = housingPlan(b.p)
    shell(b.p, y, y + deck, 5, 5, 0x817e78)
    shell(ring, y + deck, top, 24, 12, 0x555d60)
    if (near) {
      const strip = (u: number, v: number, w: number, h: number, height: number, c: number) => {
        const corners = [
          [u, v],
          [u + w, v],
          [u + w, v + h],
          [u, v + h],
        ].map(([a, d]) => at(a, d))
        trim.cap(corners, height, c)
      }
      strip(0.096, 0.38, 0.14, 0.27, top + 0.012, 0xc9bead)
      strip(0.114, 0.397, 0.104, 0.236, top + 0.023, 0x448387)
      for (const z of [0.14, 0.78]) {
        strip(0.38, z, 0.24, 0.08, y + deck + 0.01, 0xaf9f83)
        strip(0.39, z + 0.01, 0.22, 0.06, y + deck + 0.023, 0x576641)
      }
    }
  }
}
