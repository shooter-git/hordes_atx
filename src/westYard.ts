import { wall } from './frontage'
import type { Batch, V } from './mesh'
import {
  centre,
  gazebo,
  halfDepth,
  halfSpan,
  inset,
  northRoof,
  porchEnd,
  porchHalf,
  sideEaves,
  sideRoof,
  smallRoof,
  westGreenhouse,
  westYardPlates,
} from './westYardPlan'
import { windowBand, probeWindows } from './windowGrid'
import type { Building, Point } from './world'

type Ground = (x: number, z: number) => number
const cream = 0xe4ddc8,
  trim = 0xb8b198,
  iron = 0x403d36
function level([x, z]: Point, y: number): V {
  return [x, y, z]
}
function band(g: Batch, p: Point[], y: number, h: number, c: number) {
  for (let i = 0; i < p.length; i++) {
    const f = wall(g, p[i], p[(i + 1) % p.length], 0)
    f.plate(c, f.m, y - h / 2, 0, f.length, h)
  }
}
function crown(g: Batch, p: Point[], eave: number, peak: number, scale: number, near: boolean) {
  const top = inset(p, scale)
  for (let i = 0; i < p.length; i++) {
    const j = (i + 1) % p.length
    g.quad(
      level(p[i], eave),
      level(p[j], eave),
      level(top[j], peak),
      level(top[i], peak),
      [0x646866, 0x696e6b, 0x626663][i % 3]
    )
    if (near) {
      const edge = wall(g, p[i], p[j], 0),
        ridge = wall(g, top[i], top[j], 0)
      const n = Math.ceil(edge.length / 0.57)
      for (let k = 0; k < n; k++) {
        const a = (edge.length * k) / n,
          b = (ridge.length * k) / n
        g.quad(
          edge.at(a, eave + 0.009, 0),
          edge.at(a + 0.024, eave + 0.009, 0),
          ridge.at(b + 0.017, peak + 0.009, 0),
          ridge.at(b, peak + 0.009, 0),
          0x484e4d
        )
      }
    }
  }
  g.cap(top, peak, 0x646965)
}
function pavilion(g: Batch, p: Point[], ground: Ground, near: boolean) {
  const deck = 36.7,
    eave = 39.86,
    feet = inset(p, 0.91)
  g.cap(feet, deck, 0xa18c72)
  g.cap(p, eave - 0.23, 0xa69b84)
  band(g, p, eave, 0.23, cream)
  band(g, p, eave - 0.23, 0.07, trim)
  crown(g, p, eave, 40.62, 0.09, near)
  for (let i = 0; i < 8; i++) {
    const a = feet[i],
      b = feet[(i + 1) % 8],
      f = wall(g, a, b, deck)
    const h = deck - Math.min(ground(...a), ground(...b)) + 0.22
    f.plate(0xb09b82, f.m, -h / 2, 0, f.length, h)
    f.box(cream, 0, 1.47, 0, 0.19, 2.94, 0.19)
    f.box(cream, f.m, 0.91, 0, f.length, 0.094, 0.12)
    f.box(trim, f.m, 0.18, 0, f.length, 0.09, 0.085)
    if (!near) continue
    f.box(cream, 0, 0.175, 0, 0.27, 0.35, 0.27)
    f.box(cream, 0, 2.76, 0, 0.32, 0.18, 0.32)
    for (let j = 1; j < 12; j++) {
      const t = (j * f.length) / 12
      f.plate(cream, t, 0.545, 0, 0.058, 0.664)
      f.plate(trim, t, 0.527, 0.008, 0.084, 0.166)
    }
    for (const s of [-1, 1]) {
      const t = f.m * (1 - s)
      g.quad(
        f.at(t, 2.14, 0.028),
        f.at(t + s * 0.69, 2.85, 0.028),
        f.at(t + s * 0.48, 2.85, 0.028),
        f.at(t, 2.36, 0.028),
        cream
      )
    }
  }
}

// Restrict the planting to the end of OSM shrubbery 1021326441
// adjoining the small roof. Height and colour are artistic estimates.
function hedge(g: Batch, p: Point[], ground: Ground, near: boolean) {
  const [x, z] = centre(p)
  for (let i = 0; i < 5; i++) {
    const a = x - 0.38 - i * 0.274,
      b = z + 2.19 + i * 0.51,
      y = ground(a, b)
    g.oval(i % 2 ? 0x59643d : 0x465936, a, y + 0.51, b, 0.68, 0.72, 0.64, 0, i, 0.2, true)
    if (near)
      g.oval(
        i % 2 ? 0x697343 : 0x637342,
        a + 0.37,
        y + 0.73,
        b + 0.18,
        0.52,
        0.47,
        0.64,
        0.17,
        i,
        0,
        true
      )
  }
}

function lowRoof(g: Batch, b: Building, ground: Ground, near: boolean) {
  const p = b.p
  const side = b.id === sideRoof,
    north = b.id === northRoof
  const eave = westYardPlates(b)[0][2]
  for (let i = 0; i < p.length; i++) {
    const a = p[i],
      d = p[(i + 1) % p.length],
      f = wall(g, a, d, 0)
    const low = Math.min(ground(...a), ground(...d)) - 0.28
    f.plate(north ? 0xb5aa93 : 0xbeb7a6, f.m, (eave + low) / 2, 0, f.length, eave - low)
    f.plate(0x777369, f.m, eave - 0.36, 0.009, f.length, 0.28)
    f.plate(cream, f.m, eave - 0.226, 0.02, f.length, 0.103)
    if (near) {
      f.box(trim, 0.066, (eave + low - 0.24) / 2, 0.027, 0.13, eave - low - 0.24, 0.08)
      f.plate(trim, f.m, eave - 0.51, 0.022, f.length, 0.068)
      f.plate(0x948b77, f.m, low + 0.445, 0.013, f.length, 0.89)
    }
  }
  const roof = inset(p, 1.045)
  band(g, roof, eave, 0.2, cream)
  g.cap(roof, eave - 0.2, 0x8a8376)
  if (side) {
    const outer = sideEaves(p)
    band(g, outer, eave, 0.18, trim)
    g.cap(outer, eave - 0.18, 0x938d7e)
    g.cap(outer, eave, 0x737875)
  }
  crown(g, roof, eave, side ? 37.42 : north ? 40.68 : 40.56, side ? 0.13 : north ? 0.29 : 0.085, near)
  if (b.id === smallRoof) hedge(g, p, ground, near)
}

function glasshouse(g: Batch, p: Point[], ground: Ground, near: boolean, probe: number) {
  const first = g.uv.length
  const eave = 39.04,
    high = 40.597,
    low = 37.57
  const pitch = (high - eave) / halfDepth
  const front = wall(g, p[1], p[6], 0)
  const at = (x: number, z: number, y: number) => front.at(halfSpan + x, y, z - halfDepth)
  const cross = porchHalf * pitch + eave
  const frame = 0x3c423c
  for (let i = 0; i < p.length; i++) {
    const a = p[i],
      d = p[(i + 1) % p.length],
      f = wall(g, a, d, 0)
    const foot = Math.min(ground(...a), ground(...d)) - 0.25
    f.plate(cream, f.m, (low + foot) / 2, 0, f.length, low - foot)
    const u = 1000 + f.length / 0.24,
      v = (low - foot) / 0.086
    g.uv.splice(-8, 8, 1000, 0, u, 0, u, v, 1000, v)
    f.plate(0x344940, f.m, (eave + low) / 2, 0, f.length, eave - low)
    // Single glass wall per elevation. Phase zero keeps the suite dark.
    windowBand(g, 1, 0, 0)
    f.plate(iron, f.m, eave - 0.042, 0.028, f.length, 0.083)
    f.plate(frame, f.m, low + 0.018, 0.028, f.length, 0.063)
    const n = Math.ceil(f.length / (near ? 0.53 : 1.18))
    for (let j = 0; j <= n; j++)
      f.plate(frame, (j * f.length) / n, (eave + low) / 2, 0.035, 0.048, eave - low)
    if (near) f.plate(frame, f.m, eave - 0.415, 0.029, f.length, 0.039)
    if (i === 0 || i === 6 || i === 3) {
      const top = i === 3 ? cross : high
      g.quad(
        f.at(0, eave, 0),
        f.at(f.length, eave, 0),
        f.at(f.m + 0.014, top, 0),
        f.at(f.m - 0.014, top, 0),
        0x637777
      )
      for (let j = 1; j < n; j++) {
        const x = (j * f.length) / n,
          h = (top - eave) * (1 - Math.abs(f.m - x) / f.m)
        f.plate(frame, x, eave + h * 0.5, 0.021, 0.04, h)
      }
    }
  }
  for (const sign of [-1, 1]) {
    function slope(a: number, b: number, offset: number, c: number) {
      g.quad(
        at(a, sign * halfDepth, eave + offset),
        at(b, sign * halfDepth, eave + offset),
        at(b, 0, high + offset),
        at(a, 0, high + offset),
        c
      )
    }
    slope(-halfSpan, halfSpan, 0, sign === 1 ? 0x6a8080 : 0x556a70)
    const n = near ? 16 : 8
    for (let k = 0; k <= n; k++) {
      const x = ((2 * k) / n - 1) * halfSpan
      slope(x - 0.022, x + 0.022, 0.012, frame)
    }
    const valley = halfDepth - porchHalf
    g.quad(
      at(sign * porchHalf, halfDepth, eave),
      at(sign * porchHalf, porchEnd, eave),
      at(0, porchEnd, cross),
      at(0, valley, cross),
      0x6e8484
    )
    for (let k = 0; k <= 4; k++) {
      const z = halfDepth + ((porchEnd - halfDepth) * k) / 4
      const t = k ? z : valley
      g.quad(
        at(sign * porchHalf, z - 0.022, eave + 0.016),
        at(sign * porchHalf, z + 0.022, eave + 0.016),
        at(0, t + 0.022, cross + 0.016),
        at(0, t - 0.022, cross + 0.016),
        frame
      )
    }
  }
  front.box(iron, halfSpan, high, -halfDepth, 2 * halfSpan, 0.085, 0.109)
  front.box(
    iron,
    halfSpan,
    cross,
    (porchEnd - halfDepth - porchHalf) * 0.5,
    0.074,
    0.081,
    porchEnd - halfDepth + porchHalf
  )
  probeWindows(g, first, probe)
}

export function westYardExterior(b: Building, g: Batch, ground: Ground, near: boolean, probe = 0.5) {
  if (b.id === westGreenhouse.id) glasshouse(g, b.p, ground, near, probe)
  else if (b.id === gazebo) pavilion(g, b.p, ground, near)
  else if (b.id === northRoof || b.id === sideRoof || b.id === smallRoof) lowRoof(g, b, ground, near)
}
