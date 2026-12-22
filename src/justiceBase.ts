import { woodmansee } from './woodmansee'
import { justiceCourt } from './justiceCourt'
import { bay, bays } from './justiceCourtPlan'
import { skywalk } from './skywalk'
import { countyFlags } from './countyFlags'
import { type Batch } from './mesh'
import { wall, type Face } from './frontage'
import { jailRim, countyPoint, inCounty } from './civicGrade'
import type { Point } from './world'
import { windowBand } from './windowGrid'
import { curtain } from './justiceTower'

const sand = 0xcebda2,
  pier = 0xb9a68a,
  shade = 0x77695a,
  pale = 0xe2dbce,
  iron = 0x353733
const base = 41.5
type Grade = (x: number, z: number) => number

// Long strips of recessed, dark glazing carry across the common plinth.
// Each run stops at the projecting ends of the concrete casting.
function strips(f: Face, runs: number, near: boolean, podium = true) {
  const { length: l, plate, box } = f
  const w = l / runs
  for (let j = 0; j < runs; j++) {
    const t = (j + 0.5) * w,
      opening = w - 2.36
    for (let k = 0; k < 6; k++) {
      const y = 36.74 + k * 2.83
      plate(0x281f19, t, y, 0.085, opening + 0.09, 0.836)
      plate(k % 3 ? 0x182426 : 0x212e30, t, y, 0.1, opening, 0.69)
      // No residential blinds or office lighting across these slit windows.
      if (!near) continue
      plate(shade, t, y + 0.33, 0.123, opening, 0.057)
      box(0xd3c5ac, t, y - 0.416, 0.145, opening + 0.1, 0.085, 0.21)
      const n = Math.round(opening / 1.37)
      for (let i = 1; i < n; i++) plate(iron, t + opening * (i / n - 0.5), y, 0.128, 0.054, 0.71)
      for (const side of [-1, 1]) plate(0xaf9d85, t + (side * opening) / 2, y, 0.068, 0.031, 2.83)
    }
    if (j) {
      plate(shade, t - w / 2, 43.7, 0.08, 1.47, 18.83)
      for (const s of [-1, 1]) box(pier, t - w / 2 + s * 0.612, 43.66, 0.21, 0.39, 19.29, 0.48)
    }
    if (!podium) continue
    plate(iron, t, 32.06, 0.099, opening, 5.41)
    plate(0x243637, t, 32.06, 0.11, opening - 0.22, 5.16)
    windowBand(f.g, Math.round(opening / 1.9), 0, 4600 + j * 16)
    for (const dy of [-1.5, 0.45, 1.99]) plate(iron, t, 32.06 + dy, 0.153, opening, 0.11)
  }
  for (let k = 0; k <= 6; k++) plate(0x998772, f.m, 35.32 + k * 2.83, 0.045, l, 0.048)
}
function frontage(f: Face, near: boolean) {
  const { plate, box, m, length: l } = f
  for (let k = 0; k < 3; k++) {
    const y = 37.86 + k * 5.62
    plate(shade, m, y, 0.062, l - 0.44, 3.81)
    plate(0x283231, m, y, 0.076, l - 1, 3.21)
    windowBand(f.g, 4, k, 4658)
    const pt = (i: number, outer: boolean) =>
      f.at(
        m + [1, 1, -1, -1][i % 4] * (l / 2 - (outer ? 0.12 : 0.5)),
        y + [-1, 1, 1, -1][i % 4] * (outer ? 1.99 : 1.61),
        outer ? 0.48 : 0.099
      )
    for (let i = 0; i < 4; i++)
      f.g.quad(
        pt(i, false),
        pt(i + 1, false),
        pt(i + 1, true),
        pt(i, true),
        [0x91806d, 0x71685c, 0xb3a38f, 0xd6c6ae][i]
      )
    for (const s of [-1, 1]) box(sand, m, y + s * 2.26, 0.203, l - 0.34, 0.54, 0.55)
    for (let j = 1; j < 4; j++) plate(iron, m + ((j - 2) * (l - 1)) / 4, y, 0.092, 0.068, 3.21)
    for (const h of [-0.55, 0.55]) plate(iron, m, y + h, 0.095, l - 0.91, 0.09)
  }
  plate(0x1d302e, m, 31.88, 0.082, l - 0.5, 4.92)
  windowBand(f.g, 4, 0, 4684)
  for (const s of [-1, 1]) {
    box(pier, m + s * (m - 0.17), 40.88, 0.26, 0.34, 24, 0.68)
    if (near) {
      for (const a of [0.07, 1.17, 2.31]) box(iron, m + s * a, 31.79, 0.11, 0.077, 4.97, 0.103)
      box(0x897662, m + s * 0.23, 30.64, 0.235, 0.034, 0.52, 0.062)
    }
  }
  for (const h of [29.51, 31.92, 33.32, 34.16]) plate(iron, m, h, 0.15, l - 0.55, 0.082)
}
function glass(f: Face, t: number, w: number, h: number, height: number, n: number, near: boolean) {
  f.plate(0x26383a, t, h, 0.047, w, height)
  windowBand(f.g, n, Math.round(h / 3), Math.round(t * 4))
  if (!near) return
  for (let j = 1; j < n; j++) f.plate(iron, t + w * (j / n - 0.5), h, 0.073, 0.069, height)
  f.plate(iron, t, h + 0.34, 0.079, w, 0.076)
}
function concrete(f: Face, lo: number, hi: number, color: number) {
  f.plate(color, f.m, (lo + hi) / 2, 0, f.length, hi - lo)
  const u = 11000,
    w = f.length,
    h = hi - lo
  f.g.uv.splice(-8, 8, u, -h, u + w, -h, u + w, 0, u, 0)
}
function plinth(f: Face, grade: number, near: boolean) {
  const { plate, box, m, length: l } = f
  const n = Math.round(l / 3.05),
    step = l / n
  // Tall fins on the west and south edge. Carry the glazing down the slope.
  for (let j = 0; j < 5; j++) {
    const y = 26.39 + j * 3.05
    if (y - 1.21 < grade) continue
    glass(f, m, l - 0.84, y, 2.46, n * 2, near)
    plate(0xa7b4ae, m, y - 1.23, 0.068, l - 0.79, 0.09)
  }
  for (let i = 0; i <= n; i++) {
    const w = i === 0 || i === n ? 0.85 : 0.64
    const t = Math.min(l - w / 2, Math.max(w / 2, i * step))
    box(pale, t, 32.2, 0.226, w, 18.56, 0.55)
    if (near) plate(0xf2eada, t - 0.19, 32.2, 0.51, 0.115, 18.54)
  }
  box(0xdbd4c5, m, 40.74, 0.24, l, 1.44, 0.58)
}
function annex(f: Face, near: boolean, low: number, plaza = false) {
  const { m, length: l, box, plate } = f
  const n = Math.round(l / 7.6)
  for (const y of [30.97, 34.87, 38.77]) {
    if (plaza) {
      for (let j = 0; j < 4; j++) {
        const t = ((j + 0.5) * l) / 4
        const w = l / 4 - 0.49
        if (j % 2 === 0 || y > 31) {
          plate(0x252927, t, y, 0.048, w, 2.63)
          windowBand(f.g, 3, Math.round(y / 4), 4700 + j * 4)
          plate(0x262623, t, y + 0.27, 0.071, w, 0.094)
        }
        if (near) {
          box(0xbba88f, t - w / 2 - 0.19, y, 0.14, 0.37, 2.78, 0.34)
          box(0x776654, t, y + 1.27, 0.083, w, 0.14, 0.23)
        }
      }
    } else glass(f, m, l - 0.43, y, 2.41, n * 3, near)
    plate(0x37342c, m, y + 1.24, 0.053, l - 0.42, 0.17)
    box(0xc0ae98, m, y + 1.98, 0.19, l, 1.35, 0.43)
  }
  const foot = Math.min(29.18, low)
  if (!plaza)
    for (let j = 0; j <= n; j++)
      box(
        0xcbbb9e,
        Math.min(l - 0.21, Math.max(0.21, (j * l) / n)),
        (41.5 + foot) / 2,
        0.145,
        0.42,
        41.5 - foot,
        0.36
      )
  for (let y = 28.84; y > foot; y -= 1.19) plate(0xa99984, m, y, 0.042, l, 0.047)
}
// The walk's west side: deep spandrels and piers in rough concrete, dark
// ribbon windows a metre behind them and plain panels at the walk. Ledges
// at 29.5, 33.5, 37.4 and 41.7 m and the metre of depth are in the 2017 flight.
function precast(f: Face, near: boolean, low: number) {
  const { m, length: l, box, plate, g } = f
  const first = g.pos.length / 3
  plate(0xd9c9a6, m, (low + 32.4) / 2, 0.05, l, 32.4 - low)
  box(0xb4a994, m, (low + 29.5) / 2, 0.58, l, 29.5 - low, 1.1)
  for (const [lo, hi] of [
    [32.35, 33.48],
    [36.3, 37.42],
    [40.25, 41.75],
  ]) {
    box(0xb7ab96, m, (lo + hi) / 2, 0.55, l, hi - lo, 1.08)
    if (near) box(0x7e7566, m, lo + 0.03, 1.08, l, 0.06, 0.05)
  }
  const n = Math.max(2, Math.round(l / 5.4))
  for (let i = 0; i <= n; i++) {
    const t = Math.min(l - 0.4, Math.max(0.4, (l * i) / n))
    box(0xbfb39e, t, 35.4, 0.5, 0.78, 12.2, 0.96)
  }
  concreteSkin(f, first)
  for (const y of [34.89, 38.84]) {
    plate(0x20262a, m, y, 0.09, l, 2.84)
    windowBand(g, Math.round(l / 1.35), Math.round(y / 4), 4610 + Math.round(y))
    if (!near) continue
    const k = Math.round(l / 1.35)
    for (let i = 0; i <= k; i++) box(0x3a332b, (l * i) / k, y, 0.14, 0.075, 2.84, 0.09)
    for (const h of [-1.38, 1.38]) box(0x3a332b, m, y + h, 0.14, l, 0.07, 0.1)
  }
  if (near)
    for (let t = 1.4; t < l; t += 2.45) plate(0xa89873, t, (low + 32.3) / 2, 0.062, 0.022, 32.3 - low)
}
function concreteSkin(f: Face, first: number) {
  const { pos, uv } = f.g
  for (let i = first; i < pos.length / 3; i++) {
    uv[2 * i] = 11050 + pos[3 * i] + 560 + pos[3 * i + 2] - 120
    uv[2 * i + 1] = pos[3 * i + 1]
  }
}
export function justiceBase(
  g: Batch,
  light: Batch,
  ring: Point[],
  grade: Grade,
  near: boolean,
  inset: Point[][]
) {
  countyFlags(g, grade, near)
  woodmansee(g, grade, near)
  justiceCourt(g, light, grade, near)
  // The south wing rises continuously from the street. Terminate the
  // shared plinth at its wall so that no ledge cuts across the windows.
  const outer = jailRim[jailRim.length - 1]
  const leg = wall(g, ring[3], outer, 0)
  concrete(leg, grade(...ring[3]) - 1, base, pale)
  leg.box(pale, leg.m, 41.66, 0.05, leg.length, 0.34, 0.22)
  const west = [...ring.slice(47), ...ring.slice(0, 16)]
  const center = [ring[15], ring[16], ring[17], ring[42], ...ring.slice(43, 48)]
  g.cap(west, base, 0x8d8983, inset)
  g.cap(center, base, 0x85817a)
  for (const i of [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51,
  ]) {
    const a = i === 3 ? outer : ring[i],
      b = ring[(i + 1) % ring.length],
      f = wall(g, a, b, 0)
    const low = Math.min(grade(...a), grade(...b)) - 1.31
    const high = i >= 3 && i <= 13
    const color = high ? sand : i <= 1 || i > 46 ? pale : 0xc8baa4
    // Two faces of the jail stop above the glass, 3.9 m behind the floors over it.
    const under = i === 4 || i === 12
    concrete(f, low, high ? (under ? bay.soffit : 53.67) : base, color)
    if (under) {
      const { v0, v1 } = bays[i === 12 ? 0 : 1]
      const front = wall(g, countyPoint(bay.front, v1), countyPoint(bay.front, v0), 0)
      concrete(front, bay.soffit, bay.top, color)
      strips(front, 1, near, false)
      for (const v of [v0, v1]) {
        const side = [countyPoint(bay.back, v), countyPoint(bay.front, v)]
        if (v === v0) side.reverse()
        concrete(wall(g, side[0], side[1], 0), bay.soffit, bay.top, color)
      }
      front.box(0xe2d9c5, front.m, 53.63, -0.1, front.length + 0.04, 0.08, 0.29)
      front.box(0xd9d2c4, front.m, bay.soffit + 0.16, 0.04, front.length, 0.34, 0.12)
    } else if (high) {
      if (i === 3) strips(f, 3, near)
      if (i === 13) strips(f, 1, near, false)
      if (i === 13) {
        // South side of the public walk. A concrete cheek and a short
        // dark return replace the glazing that used to wrap the corner.
        f.plate(0x998775, f.m, 29.63, 0.043, f.length, 0.26)
        f.box(0xb6a590, f.length - 2.1, 31.88, 0.084, 4.16, 5.58, 0.175)
        for (const y of [30.8, 32.17, 33.56]) {
          f.plate(iron, f.length - 2.16, y, 0.185, 2.43, 0.87)
          if (near)
            for (let j = 0; j < 8; j++)
              f.plate(shade, f.length - 2.16, y - 0.39 + j * 0.11, 0.198, 2.41, 0.034)
        }
        if (near) for (let j = 0; j < 4; j++) f.plate(0x9d8a72, 2 + j * 3, 31.94, 0.02, 0.024, 5.48)
      }
      if (i === 8) frontage(f, near)
      if (i === 6 || i === 10)
        for (let j = 0; j < 6; j++) f.plate(0x363631, f.m, 36.93 + j * 2.83, 0.056, f.length - 0.37, 1.8)
    } else if (i === 0 || i === 1) plinth(f, low + 1.31, near)
    else if (i === 16 || i === 42) precast(f, near, low)
    else if (i === 15 || i === 43) annex(f, near, low, i === 15)
    else if (i === 50 || i === 51)
      curtain(f, near, f.m, 25.38, f.length - 0.14, Math.round(f.length / 3), 4, 3.96)
    else if (i !== 14 && f.length > 4) annex(f, near, low, i === 15)
    if (!high) f.box(0xd1cabc, f.m, 41.66, 0.05, f.length, 0.34, 0.22)
  }
  const outline = [outer, ...ring.slice(4, 14), ...jailRim.slice(0, -1)]
  const start = g.uv.length
  g.cap(outline, 52.62, 0xa39c8d)
  for (let j = 0; j < outline.length; j++) {
    const [u, v] = inCounty(...outline[j])
    g.uv[start + 2 * j] = 11100 + u
    g.uv[start + 2 * j + 1] = v
  }
  for (let j = 0; j < outline.length; j++) {
    const f = wall(g, outline[j], outline[(j + 1) % outline.length], 0)
    if (j >= 10) {
      concrete(f, 41.49, 53.67, sand)
      if (f.length > 10) strips(f, Math.max(1, Math.round(f.length / 13)), near, false)
    }
    // The parapet runs out round the two overhanging bays.
    if (j === 1 || j === 9) continue
    f.box(pier, f.m, 53.13, -0.108, f.length, 1.04, 0.22)
    f.box(0xe2d9c5, f.m, 53.63, -0.1, f.length + 0.04, 0.08, 0.29)
  }
  // Close the recess above and below the elevated crossing.
  const end = wall(g, ring[17], ring[42], 0)
  concrete(end, grade(...ring[17]) - 1.5, base, 0xc8baa4)
  for (const y of [31, 33.96, 40.79]) end.plate(shade, end.m, y, 0.032, end.length, 0.042)
  skywalk(g, near)
}
