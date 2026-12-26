import { type Batch, type V } from './mesh'
import type { Point } from './world'

export function towerCrane(
  g: Batch,
  lights: Batch,
  x: number,
  z: number,
  base: number,
  height: number,
  yaw: number,
  near: boolean
) {
  const a = Math.cos(yaw),
    d = Math.sin(yaw),
    concrete = 0xb5ada0
  const at = (t: number, h: number, q = 0): V => [x + a * t - d * q, base + h, z + d * t + a * q]
  const yellow = 0xf3a72d,
    steel = 0x3e464c
  const part = (
    col: number,
    t: number,
    h: number,
    q: number,
    w: number,
    H: number,
    D: number,
    roll = 0
  ) => g.box(col, ...at(t, h, q), w, H, D, -yaw, 0, roll)
  const beam = (l: number, h: number, r: number, H: number, q: number, w: number, color: number) => {
    part(color, (l + r) / 2, (h + H) / 2, q, Math.hypot(r - l, H - h), w, w, Math.atan2(H - h, r - l))
  }
  part(concrete, 0, 3, 0, 6, 2.5, 6)
  for (const j of [-1, 1]) {
    for (const k of [-1, 1]) part(yellow, j, (height + 2) / 2, k, 0.23, height - 2, 0.23)
    const n = Math.round((height - 4) / 3),
      pitch = (height - 4) / n
    for (let i = 0; i < n; i++) {
      const h = 4 + pitch * i
      part(yellow, 0, h, j, 2, 0.13, 0.13)
      part(yellow, j, h, 0, 0.13, 0.13, 2)
      if (near) {
        const sign = i % 2 ? 1 : -1
        beam(sign, h, -sign, h + pitch, j, 0.15, yellow)
        g.box(
          yellow,
          ...at(j, h + pitch / 2, 0),
          0.15,
          Math.hypot(pitch, 2),
          0.15,
          -yaw,
          Math.atan2(sign * 2, pitch)
        )
      }
    }
    part(yellow, 21, height, j * 0.78, 70, 0.32, 0.25)
    beam(-13, height + 1.8, 0, height + 9, j * 0.28, 0.11, steel)
    beam(0, height + 9, 28, height + 1.8, j * 0.28, 0.1, steel)
    beam(0, height + 9, 49, height + 1.8, j * 0.28, 0.1, steel)
  }
  part(yellow, 21, height + 1.8, 0, 70, 0.28, 0.28)
  part(yellow, 0, height + 4.5, 0, 0.54, 9, 0.54)
  part(steel, -11.6, height - 0.9, 0, 4.6, 2.6, 2.2)
  part(0xe3d9c7, 2, height - 1.55, 1.2, 2.2, 2.6, 1.6)
  part(steel, 2, height - 1.31, 1.2, 2.29, 1.58, 1.69)
  for (let i = 0; i < 35; i += 2) part(yellow, i * 2 - 14, height, 0, 0.17, 0.16, 1.7)
  for (let i = 0; i < 35; i++)
    beam(i * 2 - 14, height + (i % 2) * 1.8, i * 2 - 12, height + (1 - (i % 2)) * 1.8, 0, 0.14, yellow)
  part(yellow, 32, height, 0, 0.2, 0.21, 1.7)
  part(steel, 32, height - 10, 0, 0.055, 20, 0.055)
  part(yellow, 32, height - 20, 0, 0.65, 0.85, 0.48)
  for (const t of [-14, 56]) lights.oval(0xff5631, ...at(t, height + 1.84), 0.19, 0.21, 0.19)
}

export function workFence(
  outline: Point[],
  grade: (x: number, z: number) => number,
  g: Batch,
  near: boolean
) {
  // Continuous weathered street hoarding. Use the simulation perimeter so
  // that the closed boundary follows the former lot even on short returns.
  for (let i = 0; i < outline.length; i++) {
    const [x, z] = outline[i],
      [X, Z] = outline[(i + 1) % outline.length]
    const L = Math.hypot(X - x, Z - z),
      n = Math.ceil(L / 2.55)
    const pt = (t: number, h: number, offset = 0): V => {
      const a = x + (X - x) * t,
        d = z + (Z - z) * t
      return [a - ((Z - z) * offset) / L, grade(a, d) + h, d + ((X - x) * offset) / L]
    }
    for (let j = 0; j < n; j++) {
      const a = j / n,
        d = (j + 1) / n
      g.quad(pt(a, -0.8), pt(d, -0.8), pt(d, 2.52), pt(a, 2.52), j % 4 ? 0x425955 : 0x384e4e)
      if (!near) continue
      g.box(0x757f7d, ...pt(a, 1.24), 0.09, 2.79, 0.09)
      for (const h of [0.26, 2.44])
        g.quad(
          pt(a, h, 0.019),
          pt(d, h, 0.019),
          pt(d, h + 0.085, 0.019),
          pt(a, h + 0.085, 0.019),
          0xd3c4a7
        )
      if ((j + i) % 5 === 0 && L > 2) {
        const l = (j + 0.26) / n,
          r = (j + 0.74) / n
        g.quad(pt(l, 1.37, 0.019), pt(r, 1.37, 0.019), pt(r, 1.65, 0.019), pt(l, 1.65, 0.019), 0xf2b442)
      }
    }
  }
}
