import { avenue } from './avenuePlan'
import type { BrazosPlate } from './brazosPairPlan'
import { wall, type Face } from './frontage'
import type { Batch } from './mesh'
import { display } from './shopGlass'
import { windowBand } from './windowGrid'

export type Ground = (x: number, z: number) => number
export const dark = 0x24262d,
  iron = 0x42474b,
  steel = 0x979fa2,
  pale = 0xe6dfcf,
  white = 0xf4f1e7,
  concrete = 0xb5b4ab,
  clay = 0x985439,
  brick = 0x824534,
  bronze = 0x805739,
  wood = 0xb06a3c,
  tan = 0xc39979,
  sand = 0xd3c3a8,
  blue = 0x375372,
  blueGrey = 0x4a697c,
  glass = 0x23374c,
  teal = 0x227e8c,
  night = 0x151a24,
  amber = 0xffdda1

export function side(g: Batch, p: BrazosPlate, i: number) {
  const ring = p[0]
  return wall(g, ring[i], ring[(i + 1) % ring.length], 0)
}
export function face(g: Batch, u: number, v: number, U: number, V: number) {
  return wall(g, avenue(u, v), avenue(U, V), 0)
}
export function textured(
  f: Face,
  c: number,
  t: number,
  lo: number,
  hi: number,
  d: number,
  w: number,
  isBrick = false
) {
  f.plate(c, t, (lo + hi) / 2, d, w, hi - lo)
  const a = isBrick ? 1000 : 3000,
    b = a + w / (isBrick ? 0.227 : 1.25),
    y = lo / (isBrick ? 0.082 : 0.58),
    Y = hi / (isBrick ? 0.082 : 0.58)
  f.g.uv.splice(-8, 8, a, y, b, y, b, Y, a, Y)
}
export function shell(g: Batch, p: BrazosPlate, c: number, roof: number = concrete, brickwork = false) {
  for (let i = 0; i < p[0].length; i++) {
    const f = side(g, p, i)
    textured(f, c, f.m, p[1] ?? 10, p[2], 0, f.length, brickwork)
  }
  g.cap(p[0], p[2], roof)
}
export function pane(
  f: Face,
  c: number,
  t: number,
  y: number,
  d: number,
  w: number,
  h: number,
  n: number,
  phase: number
) {
  f.plate(c, t, y, d, w, h)
  windowBand(f.g, n, Math.floor(y / 3.58), phase)
}
// A shallow projected pier, open at the covered top and back.
export function pier(f: Face, c: number, t: number, y: number, Y: number, d: number, w: number) {
  f.plate(c, t, (y + Y) / 2, d, w, Y - y)
  for (const s of [-1, 1]) {
    const x = t + (s * w) / 2
    f.g.quad(f.at(x, y, d), f.at(x, Y, d), f.at(x, Y, 0), f.at(x, y, 0), c)
  }
}
export function ledge(f: Face, c: number, y: number, d: number, w: number, near: boolean) {
  f.plate(c, f.m, y, d, f.length, w)
  if (near)
    for (const h of [y - w / 2, y + w / 2])
      f.g.quad(f.at(0, h, 0), f.at(f.length, h, 0), f.at(f.length, h, d), f.at(0, h, d), c)
}
export function lamp(f: Face, l: Batch | undefined, x: number, y: number, d: number, w: number) {
  f.plate(amber, x, y, d, w, 0.082, l)
}

// Same bay cuts in the opaque and interior batches. The black reveals
// remain visible even when the reflected panes are distant.
export function storefront(near: boolean, windows: boolean, l?: Batch) {
  function row(f: Face, base: number, top: number, n: number, kind: number, trim: number, hood = 0) {
    const pitch = f.length / n,
      h = top - base
    if (!windows) {
      f.plate(iron, f.m, base + h * 0.5, 0.045, f.length, h)
      ledge(f, trim, top + 0.17, 0.24, 0.34, near)
      ledge(f, trim, base - 0.16, 0.13, 0.32, near)
      if (near && hood) {
        f.box(trim, f.m, top - 0.09, hood / 2, f.length, 0.148, hood)
        for (let i = 0; i < n; i += 2) lamp(f, l, (i + 0.5) * pitch, top - 0.234, hood * 0.82, 1.06)
      }
    }
    for (let i = 0; i < n; i++) {
      const t = pitch * (i + 0.5),
        w = pitch - 0.29
      if (windows) {
        f.plate(0x6b8496, t, base + 0.405 * h, 0.083, w, 0.78 * h)
        display(f.g, kind, w, i + Math.floor(f.length))
      } else {
        pane(f, glass, t, base + 0.5 * h, 0.062, w, h - 0.064, 2, 23 + i * 3)
        if (near) {
          pier(f, trim, t - 0.5 * pitch + 0.05, base - 0.35, top + 0.33, 0.226, 0.18)
          f.plate(dark, t, base + 0.818 * h, 0.115, w, 0.072)
          f.plate(dark, t, base + 0.5 * h, 0.112, 0.063, h)
          f.plate(steel, t, base + 0.05, 0.121, w, 0.082)
        }
      }
    }
  }
  return row
}
export function recess(f: Face, depth: number, bottom: number, top: number, near: boolean, l?: Batch) {
  // Enclosed soffit over the doorway, black end shutter and angled cheek stripes.
  const end = -depth
  f.g.quad(f.at(0, top, 0), f.at(f.length, top, 0), f.at(f.length, top, end), f.at(0, top, end), iron)
  f.plate(night, f.m, (bottom + top) / 2, end + 0.015, f.length - 0.11, top - bottom)
  for (let i = 0; i < 2; i++) {
    const x = i ? f.length - 0.018 : 0.018
    f.g.quad(
      f.at(x, bottom, 0),
      f.at(x, bottom, end),
      f.at(x, top, end),
      f.at(x, top, 0),
      i ? 0x4d5052 : 0x616369
    )
    if (near) {
      const a = i ? f.length - 0.034 : 0.034
      for (const y of [bottom + 1.31, bottom + 1.58]) {
        f.g.quad(
          f.at(a, y, 0),
          f.at(a, y, end),
          f.at(a, y + 0.15, end),
          f.at(a, y + 0.15, 0),
          y < bottom + 1.4 ? 0xbc9c55 : dark
        )
      }
    }
  }
  f.box(dark, f.m, top - 0.058, 0.091, f.length + 0.16, 0.28, 0.36)
  if (!near) return
  for (let y = bottom + 0.28; y < top - 0.4; y += 0.24)
    f.plate(iron, f.m, y, end + 0.025, f.length - 0.16, 0.03)
  for (const d of [-0.62, end * 0.48, end + 0.63]) {
    f.box(dark, f.m, top - 0.097, d, f.length - 0.076, 0.18, 0.22)
    for (const t of [0.235, 0.765]) lamp(f, l, t * f.length, top - 0.189, d + 0.076, 1.26)
  }
}

export function poolDeck(p: BrazosPlate, g: Batch, near: boolean) {
  shell(g, p, white, teal)
  for (let i = 0; i < 4; i++) {
    const f = side(g, p, i)
    f.box(pale, f.m, p[2] + 0.024, 0.08, f.length + 0.24, 0.14, 0.31)
    if (near) f.plate(0x4fc2c7, f.m, p[2] + 0.029, -0.087, f.length, 0.046)
  }
}
export function balconies(
  f: Face,
  lo: number,
  hi: number,
  n: number,
  t: number,
  w: number,
  near: boolean
) {
  const pitch = (hi - lo) / n
  for (let j = 0; j < n; j++) {
    const y = lo + j * pitch
    f.plate(pale, t, y, 1.13, w, 0.203)
    f.g.quad(
      f.at(t - w / 2, y - 0.1, 0.07),
      f.at(t + w / 2, y - 0.1, 0.07),
      f.at(t + w / 2, y - 0.1, 1.13),
      f.at(t - w / 2, y - 0.1, 1.13),
      0xa39f97
    )
    f.plate(0x42545e, t, y + 0.53, 1.088, w - 0.09, 0.87)
    if (near) {
      f.plate(steel, t, y + 1.04, 1.12, w, 0.055)
      for (const a of [-1, 1]) {
        const x = t + (a * w) / 2
        f.g.quad(
          f.at(x, y, 0.08),
          f.at(x, y, 1.115),
          f.at(x, y + 1.03, 1.115),
          f.at(x, y + 1.03, 0.08),
          blueGrey
        )
      }
    }
  }
}
// Repeated recessed guest windows. Group the panes into continuous floor
// strips and put the masonry back in front between adjacent guest rooms.
export function rooms(
  f: Face,
  lo: number,
  hi: number,
  n: number,
  c: number,
  near: boolean,
  modern: boolean,
  seed: number
) {
  const count = Math.max(2, Math.round(f.length / 3.48)),
    pitch = f.length / count,
    rise = (hi - lo) / n
  const fill = modern ? 0.66 : 0.526
  for (let j = 0; j < n; j++) {
    const y = lo + (j + 0.546) * rise
    f.plate(iron, f.m, y, 0.032, f.length - 0.29, rise * fill + 0.124)
    pane(f, modern ? blue : glass, f.m, y, 0.068, f.length - 0.36, rise * fill, count * 2, seed)
    if (near) f.plate(modern ? 0x708696 : steel, f.m, y + 0.22 * rise, 0.091, f.length - 0.36, 0.05)
  }
  for (let j = 0; j <= count; j++) {
    const t = j === 0 ? 0.21 : j === count ? f.length - 0.21 : j * pitch
    const w = j === 0 || j === count ? 0.415 : pitch * (modern ? 0.212 : 0.327)
    if (near) pier(f, c, t, lo, hi, 0.244, w)
    else f.plate(c, t, (lo + hi) / 2, 0.16, w, hi - lo)
    if (modern && near && j % 3 === 0) f.plate(pale, t, (hi + lo) / 2, 0.248, 0.093, hi - lo)
  }
  for (const y of [lo + 0.2, hi - 0.26]) ledge(f, modern ? tan : white, y, 0.302, 0.35, near)
}
