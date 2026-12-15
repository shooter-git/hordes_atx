import { wall, type Face } from './frontage'
import { greer, greerPlates } from './greerPlan'
import type { Batch } from './mesh'
import { windowBand, probeWindows } from './windowGrid'
import type { Building, Point } from './world'
type Ground = (x: number, z: number) => number

const ashlar = 0xd9ccb2,
  pale = 0xe6d9be,
  inset = 0xaa987f,
  granite = 0x987467,
  bronze = 0x423b34,
  glass = 0x344349
const middle = (p: Point[], i: number, j: number): Point => [
  (p[i][0] + p[j][0]) / 2,
  (p[i][1] + p[j][1]) / 2,
]
function stone(f: Face, low: number, high: number, color: number, d = 0) {
  f.plate(color, f.m, (low + high) * 0.5, d, f.length, high - low)
  const x = 3000 + f.length / 1.17
  f.g.uv.splice(-8, 8, 3000, low / 0.64, x, low / 0.64, x, high / 0.64, 3000, high / 0.64)
}

// Upright stone piers and serrated crowns. The centre of each long wall
// rises an extra storey. Build the teeth only on the exposed roof edges.
function pier(f: Face, t: number, base: number, top: number, cap: number, near: boolean) {
  if (!near && cap === 0) return
  const height = top + cap - base
  const high = top + cap
  const h = near ? height : cap
  f.plate(pale, t, high - h / 2, 0.214, 0.43, h)
  if (!near) return
  for (const s of [-1, 1]) {
    const x = t + s * 0.215
    f.g.quad(
      f.at(x, high - h, 0.01),
      f.at(x, high - h, 0.214),
      f.at(x, high, 0.214),
      f.at(x, high, 0.01),
      inset
    )
  }
  if (cap > 0) {
    f.g.quad(
      f.at(t - 0.215, high, 0.214),
      f.at(t + 0.215, high, 0.214),
      f.at(t + 0.215, high, 0.01),
      f.at(t - 0.215, high, 0.01),
      pale
    )
    f.plate(inset, t, high - 0.45, 0.228, 0.109, 0.54)
  }
}

function bays(
  f: Face,
  count: number,
  base: number,
  top: number,
  floors: number,
  phase: number,
  near: boolean,
  cap: (t: number) => number,
  entry = false
) {
  // Each short tower wall has seven recessed windows, separated by 2.43 m.
  const short = base >= 41.4 && count === 7
  const step = short ? 2.43 : f.length / count,
    margin = (f.length - step * count) / 2,
    pitch = (top - base) / floors
  const width = Math.min(1.51, step * 0.605)
  for (let j = 0; j < count; j++) {
    const x = margin + (j + 0.5) * step
    if (entry && Math.abs(x - f.m) < 3.15) continue
    const rise = cap(x)
    f.plate(inset, x, (base + top) / 2, 0.041, width + 0.16, top - base)
    for (let r = 0; r < floors; r++) {
      const y = base + (r + 0.54) * pitch
      f.plate(glass, x, y, 0.063, width, pitch * 0.644)
      windowBand(f.g, 1, r, phase + j)
      if (near) f.plate(bronze, x, y + 0.15, 0.086, width, 0.065)
    }
    if (near) {
      for (const s of [-1, 1])
        f.plate(ashlar, x + s * (width / 2 + 0.055), (base + top) / 2, 0.11, 0.074, top - base)
    }
    if (rise > 0) f.plate(ashlar, x, top + rise * 0.36, 0.075, step, rise * 0.72)
  }
  for (let j = short ? 0 : 1; j < (short ? count + 1 : count); j++) {
    const x = margin + j * step
    if (!entry || Math.abs(x - f.m) > 3.15) pier(f, x, base, top, cap(x), near)
  }
}

// A shallow, non-interactive portal at the centre of the Eleventh Street
// recess. Use geometric facets for relief, omitting inscriptions and seals.
function portal(f: Face, y: number, near: boolean) {
  const x = f.m
  f.plate(bronze, x, y + 2.3, 0.137, 5.03, 5.28)
  for (const s of [-1, 1]) {
    f.box(pale, x + s * 2.89, y + 3.64, 0.266, 0.85, 8.34, 0.63)
    f.plate(glass, x + s * 0.804, y + 1.54, 0.17, 1.52, 3.14)
    windowBand(f.g, 1, 0, s < 0 ? 410 : 411)
    if (near) {
      f.plate(0xa38557, x + s * 0.185, y + 1.15, 0.216, 0.054, 0.81)
      for (let k = -2; k <= 2; k++) f.plate(inset, x + s * 2.89 + k * 0.152, y + 3.56, 0.594, 0.057, 7.79)
      f.box(ashlar, x + s * 2.89, y + 7.73, 0.359, 1.05, 0.43, 0.89)
    }
  }
  f.box(ashlar, x, y + 5.83, 0.186, 4.96, 2.25, 0.4)
  if (!near) return
  for (let k = -3; k <= 3; k++) {
    const t = x + k * 0.66
    f.g.quad(
      f.at(t - 0.31, y + 5.41, 0.397),
      f.at(t, y + 5.19, 0.51),
      f.at(t + 0.31, y + 6.32, 0.397),
      f.at(t, y + 6.56, 0.51),
      k % 2 ? pale : inset
    )
  }
  f.plate(inset, x, y + 7.26, 0.101, 4.76, 0.19)
  for (let k = -4; k <= 4; k++) f.plate(ashlar, x + k * 0.48, y + 3.9, 0.186, 0.044, 1.54)
}

export function greerExterior(b: Building, g: Batch, ground: Ground, near: boolean, probe = 0.5) {
  const start = g.uv.length
  const plates = greerPlates(b)
  for (const [i, [p, bottom, top]] of plates.entries()) {
    g.cap(p, top, 0x9a9589)
    for (let j = 0; j < p.length; j++) {
      if (i === 1 && j === 3) continue
      const a = p[j],
        d = p[(j + 1) % p.length]
      const f = wall(g, a, d, 0),
        base = bottom ?? Math.min(ground(...a), ground(...d)) - 1
      if (b.id !== greer) {
        f.plate(0x948a7c, f.m, (base + top) * 0.5, 0, f.length, top - base)
        if (near) f.plate(0xc3b9a3, f.m, top - 0.15, 0.029, f.length, 0.21)
        continue
      }
      stone(f, base, top, i === 4 ? 0xc3b59c : ashlar)
      const phase = 50 + 70 * i + Math.floor(f.length) + j * 17
      if (i === 0) {
        const sill = j === 9 ? 35.24 : 30.78
        if (j !== 9) stone(f, base, Math.max(31.6, base + 1.86), granite, 0.027)
        if (f.length > 6) {
          const entry = j === p.length - 1
          const n = Math.round(f.length / 2.55)
          bays(f, n, sill, top, j === 9 ? 2 : 3, phase, near, () => 0, entry)
          if (entry) portal(f, ground(...middle(p, j, 0)), near)
        }
        f.box(pale, f.m, 41.38, 0.056, f.length, 0.218, 0.455)
      } else if (i === 1) {
        stone(f, base, top - 0.21, granite, 0.026)
        f.box(pale, f.m, top - 0.093, 0.102, f.length, 0.186, 0.346)
      } else if (i === 2) {
        const long = j % 2 === 0
        bays(f, long ? 15 : 7, base, top, 5, phase, near, (t) =>
          long && Math.abs(t - f.m) < 13.59 ? 0 : 1.12
        )
      } else if (i === 3) {
        bays(f, j % 2 ? 7 : 11, base, top, 1, phase, near, (t) =>
          j % 2 === 0 && Math.abs(t - f.m) < 8.51 ? 1.96 : 1.19
        )
      } else {
        f.plate(inset, f.m, top - 0.52, 0.032, f.length, 0.215)
        const n = Math.round(f.length / 2)
        if (near)
          for (let k = 0; k < n; k++)
            f.plate(pale, ((k + 0.5) * f.length) / n, top - 2.87, 0.053, 0.235, 4.48)
      }
    }
    if (i === 4) {
      const [x, z] = middle(p, 0, 2)
      // A few sparse high returns align over the crown, not a full floor.
      g.box(0x8d8980, x, 72.62, z, 0.093, 10.39, 0.093)
    }
  }
  probeWindows(g, start, probe)
}
