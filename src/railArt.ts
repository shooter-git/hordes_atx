import type { Face } from './frontage'
import type { Ground } from './lavacaDetails'
import type { Batch, V } from './mesh'
import {
  beds, bench, buffers, canopies, crossings, edge, gates, island, kerbs, lamps, lines, machines, footway, laneKerbs, northWalk, peak, plaza, posts, rail, rails, ramps, redEast, redPath, redWide, span, step, top, train, treeBeds,
} from './railPlan'
import { block, dice, face, legend, stow, tube, tubes, polish } from './springsKit'
import type { Point } from './world'
import { mottle, sheet, steps, upright } from './worksArt'
import { at } from './worksPlan'

// Draws Downtown Station and the Red Line from railPlan.ts: docs/downtown-station.md.
// `stationFar` is always there, `stationNear` only near by.
const stone = 0x7d736a,
  tie = 0x5d5048,
  iron = 0x6f6763,
  shine = 0xa9a7a4,
  cast = 0xb7b4ac,
  tactile = 0xd8a92a,
  roof = 0x9a9ea1,
  under = 0xa58f77,
  rib = 0x3a3634,
  trim = 0x8c3a2a,
  stem = 0x55585b,
  red = 0xb01f2c,
  silver = 0xc9cbcc,
  glass = 0x1c2429,
  pave = 0xbab5a9,
  scarlet = 0x80433c,
  white = 0xe6e4dd,
  rust = 0xa5834f,
  half = 0.7175
const on = (u: number, v: number, y: number): V => {
  const [x, z] = at(u, v)
  return [x, y, z]
}
const plan = (...p: Point[]) => p.map(([u, v]) => at(u, v))
const oblong = (u: number, v: number, U: number, V: number) => plan([u, v], [U, v], [U, V], [u, V])
/** A piece of floor, turned so that it looks up: its shadow depends on it. */
function flat(g: Batch, a: V, b: V, c: V, d: V, tone: number, k = 1) {
  const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0
  if (up) g.quad(a, b, c, d, tone, 1, 1, k)
  else g.quad(d, c, b, a, tone, 1, 1, k)
}
/** A block that slopes along Fourth Street, as the tracks do. */
function sloped(g: Batch, u: number, U: number, v: number, V: number, lo: Point, hi: Point, c: number, crown = c, below = false) {
  stow(g)
  const p = [on(u, v, 0), on(U, v, 0), on(U, V, 0), on(u, V, 0)],
    [a, b, d, e] = p.map(([x, , z], i): V => [x, hi[i === 1 || i === 2 ? 1 : 0], z]),
    [A, B, D, E] = p.map(([x, , z], i): V => [x, lo[i === 1 || i === 2 ? 1 : 0], z])
  g.quad(e, d, b, a, crown)
  for (const [q, r, R, Q] of [[A, B, b, a], [B, D, d, b], [D, E, e, d], [E, A, a, e]]) g.quad(Q, R, r, q, c, 1, 1, 0.86)
  if (below) g.quad(A, B, D, E, c)
}

// ---- The track ---------------------------------------------------------------------------------------
type Station = { u: number; v: number; y: number; along: Point }
/** Down Fourth Street with the platforms, then on the ground, and level over the creek. */
export function bed(ground: Ground) {
  const lie = (u: number, v: number) => ground(...at(u, v)) + 0.09,
    ends: Point = [span[0] - 2, span[1] + 2]
  return (u: number, v: number) => {
    if (u < 97) return rail(u)
    if (u > ends[0] && u < ends[1]) {
      const t = (u - ends[0]) / (ends[1] - ends[0])
      return lie(ends[0], v) * (1 - t) + lie(ends[1], v) * t
    }
    const t = Math.min(1, (u - 97) / 6)
    return rail(u) * (1 - t) + lie(u, v) * t
  }
}
export const crossed = (u: number) => crossings.some(([a, b]) => u > a && u < b)
function walk(p: Point[], by: number, y: (u: number, v: number) => number) {
  const out: Station[] = []
  for (let i = 1; i < p.length; i++) {
    const [[a, b], [c, d]] = [p[i - 1], p[i]],
      l = Math.hypot(c - a, d - b),
      n = Math.max(1, Math.round(l / by))
    for (let k = i > 1 ? 1 : 0; k <= n; k++) {
      const [u, v] = [a + ((c - a) * k) / n, b + ((d - b) * k) / n]
      out.push({ u, v, y: y(u, v), along: [(c - a) / l, (d - b) / l] })
    }
  }
  return out
}
/** What lies a way off to the left of a place on the line. */
const beside = ({ u, v, along: [a, b] }: Station, d: number, y: number) => on(u - b * d, v + a * d, y)
function strip(g: Batch, s: Station[], from: number, to: number, lift: number, c: number, k = 1) {
  for (let i = 1; i < s.length; i++) {
    stow(g)
    flat(g, beside(s[i - 1], from, s[i - 1].y + lift), beside(s[i], from, s[i].y + lift), beside(s[i], to, s[i].y + lift), beside(s[i - 1], to, s[i - 1].y + lift), c, k)
  }
}
function tracks(g: Batch, ground: Ground, near: boolean) {
  const y = bed(ground)
  for (const { p } of lines) {
    const s = walk(p, 5, y)
    if (!near) {
      // Stones between the platforms are laid as one bed; elsewhere under each track.
      for (let i = 1; i < s.length; i++) {
        const u = (s[i - 1].u + s[i].u) / 2,
          pair = [s[i - 1], s[i]],
          bridge = u > span[0] && u < span[1]
        if (u < 97) continue
        if (crossed(u) || bridge) {
          strip(g, pair, -1.75, 1.75, -0.012, cast, 0.8)
          continue
        }
        const m = g.pos.length / 3
        for (const q of pair) for (const [d, h, k] of [[-2.4, -0.16, 0.7], [-1.55, -0.055, 0.95], [1.55, -0.055, 1], [2.4, -0.16, 0.7]]) {
          const [x, h2, z] = beside(q, d, q.y + h)
          g.vertex(x, h2, z, stone, 22000 + x, z, k)
        }
        for (let k = 0; k < 3; k++) {
          g.triangle(m + k, m + k + 1, m + 4 + k)
          g.triangle(m + k + 1, m + 5 + k, m + 4 + k)
        }
      }
      for (const d of [-half, half]) {
        strip(g, s, d - 0.037, d + 0.037, 0.03, shine)
        for (const e of [-0.037, 0.037]) for (let i = 1; i < s.length; i++) {
          stow(g)
          g.quad(beside(s[i - 1], d + e, s[i - 1].y - 0.07), beside(s[i], d + e, s[i].y - 0.07), beside(s[i], d + e, s[i].y + 0.03), beside(s[i - 1], d + e, s[i - 1].y + 0.03), iron)
        }
      }
      continue
    }
    for (const q of walk(p, 0.62, y)) {
      if (crossed(q.u) || (q.u > span[0] && q.u < span[1])) continue
      stow(g)
      const c = [[-1.28, -0.12], [1.28, -0.12], [1.28, 0.12], [-1.28, 0.12]].map(([d, t]) => beside({ ...q, u: q.u + q.along[0] * t, v: q.v + q.along[1] * t }, d, q.y - 0.03)),
        k = 0.8 + 0.3 * dice(q.u, q.v)
      flat(g, c[0], c[1], c[2], c[3], tie, k)
      for (const [a, b] of [[c[0], c[1]], [c[2], c[3]]]) g.quad([a[0], a[1] - 0.06, a[2]], [b[0], b[1] - 0.06, b[2]], b, a, tie, 1, 1, 0.6)
    }
    // The gap for the wheels, where cars drive over.
    for (const [a, b] of crossings) {
      const part = s.filter((q) => q.u >= a - 3 && q.u <= b + 3)
      for (const d of [-half, half]) strip(g, part, d - Math.sign(d) * 0.04, d - Math.sign(d) * 0.11, 0.004, 0x2e2c2a)
    }
  }
}

// ---- Platforms -----------------------------------------------------------------------------------------
function platforms(g: Batch, ground: Ground, near: boolean) {
  for (const p of [island, northWalk]) {
    if (near) continue
    stow(g)
    const n = g.pos.length / 3
    p.forEach(([u, v]) => g.vertex(...on(u, v, top(u)), pave, 22000 + u + 120, v + 200))
    for (let i = 2; i < p.length; i++) g.triangle(n, n + i, n + i - 1)
    p.forEach(([u, v], i) => {
      const [U, V] = p[(i + 1) % p.length]
      upright(g, at(u, v), at(U, V), rail(u) - 0.5, rail(U) - 0.5, top(u), top(U), cast, 0.9)
    })
  }
  if (!near) {
    for (const { u, v, y } of ramps) {
      const q = (i: number, j: number): V => on(u[i], v[j], y[i])
      stow(g)
      flat(g, q(0, 0), q(0, 1), q(1, 1), q(1, 0), pave)
      for (const j of [0, 1]) upright(g, at(u[0], v[j]), at(u[1], v[j]), y[1] - 0.6, y[1] - 0.6, y[0], y[1], cast, 0.9)
    }
    for (const p of beds) {
      const n = g.pos.length / 3
      p.forEach(([u, v]) => {
        const [x, z] = at(u, v)
        g.vertex(x, Math.max(rail(u) - 0.1, ground(x, z) - 0.03), z, stone, 22000 + x, z, 0.94)
      })
      for (let i = 2; i < p.length; i++) g.triangle(n, n + i, n + i - 1)
    }
    // Walls of concrete with a flat head.
    for (const [a, b, p, q] of kerbs) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        [s, t] = [((b[1] - a[1]) / l) * 0.14, (-(b[0] - a[0]) / l) * 0.14],
        w = plan([a[0] - s, a[1] - t], [b[0] - s, b[1] - t], [b[0] + s, b[1] + t], [a[0] + s, a[1] + t])
      upright(g, w[0], w[1], 11, 11, p, q, cast, 1)
      upright(g, w[2], w[3], 11, 11, q, p, cast, 1)
      face(g, w[1], w[2], 11, q, cast, 'cast')
      face(g, w[3], w[0], 11, p, cast, 'cast')
      g.quad([w[0][0], p, w[0][1]], [w[1][0], q, w[1][1]], [w[2][0], q, w[2][1]], [w[3][0], p, w[3][1]], cast)
    }
    return
  }
  // Yellow strips with studs along the edges.
  const strips: [Point, Point, number][] = [[[2, -151.75], [47.9, -151.4], 0.6], [[47.9, -151.4], [91.6, -151.5], 0.6], [[52, -147.45], [91.6, -147.4], -0.6], [[2.2, -159.25], [39.8, -159.25], -0.6]]
  for (const [[u, v], [U, V], w] of strips)
    for (const [i, a] of steps(u, U, 1.2).slice(0, -1).entries()) {
      const b = a + (U - u) / Math.max(1, Math.round((U - u) / 1.2)),
        h = (t: number) => v + ((V - v) * (t - u)) / (U - u)
      stow(g)
      g.quad(on(a, h(a), top(a) + 0.012), on(b, h(b), top(b) + 0.012), on(b, h(b) + w, top(b) + 0.012), on(a, h(a) + w, top(a) + 0.012), tactile, 1, 1, i % 2 ? 1 : 0.93)
    }
  // Joints in the platform.
  for (const u of steps(4, 90, 3)) g.quad(on(u, -151, top(u) + 0.008), on(u + 0.03, -151, top(u) + 0.008), on(u + 0.03, -148.2, top(u) + 0.008), on(u, -148.2, top(u) + 0.008), 0x7f7b73)
  // Rails of white and grey tube on posts, with upright bars.
  const guard = (a: Point, b: Point, foot: (u: number) => number, c: number) => {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.8)),
      p = (t: number, h: number) => on(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, foot(a[0] + (b[0] - a[0]) * t) + h)
    for (let k = 0; k <= n; k++) tube(g, p(k / n, 0), p(k / n, 1.1), 0.07, c)
    for (const h of [0.14, 1.1]) tube(g, p(0, h), p(1, h), 0.05, c)
    for (let k = 0; k < n * 12; k++) if (k % 12) tube(g, p(k / n / 12, 0.14), p(k / n / 12, 1.1), 0.018, c)
  }
  for (const [a, b] of rails) guard(a, b, (u) => ground(...at(u, a[1])), 0xc8cbcc)
  for (const v of [-151.2, -147.75]) tubes(g, 0.05, 0xc8cbcc, on(92, v, top(92) + 0.92), on(105, v, 12.36))
  guard([2, -162.5], [40, -162.5], top, 0xc8cbcc)
}
function shelters(g: Batch, near: boolean) {
  canopies.forEach(({ p, peak: [a, b], stem: [u, v] }) => {
    const y = top(u),
      [lo, hi] = [y + edge, y + peak]
    const apex = on(a, b, hi)
    p.forEach((q, i) => {
      const r = p[(i + 1) % p.length],
        [Q, R] = [on(...q, lo), on(...r, lo)],
        below = (s: V, d: number): V => [s[0], s[1] - d, s[2]]
      if (!near) {
        stow(g)
        const n = g.pos.length / 3
        for (const [s, k] of [[Q, 0.92], [R, 0.92], [apex, 1.06]] as [V, number][]) g.vertex(...s, roof, 0, 0, k)
        g.triangle(n, n + 1, n + 2)
        for (const [s, k] of [[below(Q, 0.22), 1], [below(R, 0.22), 1], [below(apex, 0.3), 0.72]] as [V, number][]) g.vertex(...s, under, 0, 0, k)
        g.triangle(n + 3, n + 5, n + 4)
        g.quad(below(Q, 0.24), below(R, 0.24), below(R, 0.05), below(Q, 0.05), i % 2 ? roof : trim)
        g.quad(below(Q, 0.05), below(R, 0.05), R, Q, roof)
        return
      }
      // Standing seams above, dark ribs below.
      tube(g, below(Q, 0.27), below(apex, 0.36), 0.1, rib)
      const m = (s: V, t: V, k: number): V => [s[0] + (t[0] - s[0]) * k, s[1] + (t[1] - s[1]) * k, s[2] + (t[2] - s[2]) * k]
      tube(g, below(m(Q, R, 0.5), 0.27), below(apex, 0.36), 0.07, rib)
      for (const k of [0.36, 0.7]) tube(g, below(m(Q, apex, k), 0.28), below(m(R, apex, k), 0.28), 0.06, rib)
      for (const k of [0.15, 0.3, 0.45, 0.6, 0.75, 0.9]) {
        const f = m(Q, R, k),
          t = Math.min(k, 1 - k) * 2
        tube(g, [f[0], f[1] + 0.02, f[2]], m([f[0], f[1] + 0.02, f[2]], apex, t * 0.96), 0.05, 0x84888b)
      }
    })
    if (near) return
    for (const d of [-0.42, 0.42]) {
      const [x, z] = at(u + d, v)
      g.cyl(stem, x, y + (edge + 0.35) / 2 - 0.3, z, 0.22, edge + 0.95, 0, 0, 10)
    }
    block(g, oblong(u - 0.8, v - 0.35, u + 0.8, v + 0.35), y + edge - 0.1, y + edge + 0.4, stem)
  })
}

// ---- The train --------------------------------------------------------------------------------------------
const [t0, t1] = train.u,
  [n0, n1] = train.v,
  middle = (n0 + n1) / 2,
  wide = (n1 - n0) / 2,
  nose = 2.6
/** Its outline from the nose back: how far, how wide, and how high the front stands there. */
const shape = [[0, 0.8, 1.42], [0.25, 0.86, 1.62], [1.05, 0.96, 3], [1.5, 1, 3.42], [nose, 1, 3.55]]
function nosed(g: Batch, end: number, way: number) {
  const ring = ([s, w, h]: number[]) =>
    [[1, 0.42], [1, 1], [1, 1.5], [0.94, h - 0.24], [0.62, h]].flatMap(([k, y]) => [[-k, y], [k, y]]).map(([k, y]) => on(end + way * s, middle + k * w * wide, rail(end + way * s) + Math.min(y, h)))
  const rings = shape.map(ring)
  for (let i = 1; i < rings.length; i++) {
    const [a, b] = [rings[i - 1], rings[i]]
    for (let k = 0; k < 4; k++)
      for (const e of [0, 1]) {
        const [p, q] = [k * 2 + e, k * 2 + 2 + e]
        stow(g)
        polish(g, () => g.quad(a[p], b[p], b[q], a[q], k === 2 && i > 2 ? glass : red))
      }
    // The windscreen lies between the rails of the roof.
    polish(g, () => g.quad(a[8], b[8], b[9], a[9], i === 2 ? glass : i === 1 ? red : silver))
  }
  const f = rings[0]
  for (let k = 0; k < 4; k++) polish(g, () => g.quad(f[k * 2], f[k * 2 + 1], f[k * 2 + 3], f[k * 2 + 2], red, 1, 1, 0.94))
}
function windows(from: number, to: number) {
  const n = Math.max(1, Math.round((to - from) / 1.75)),
    w = (to - from) / n
  return Array.from({ length: n }, (_, i): Point => [from + i * w + 0.14, from + (i + 1) * w - 0.14])
}
function car(g: Batch, lamps2: Batch, near: boolean) {
  const [a, b] = [t0 + nose, t1 - nose],
    f = (u: number) => rail(u) + step,
    y = (h: number, u: number, U: number): Point => [rail(u) + h, rail(U) + h],
    open = (v: number) => v === n0
  if (!near) {
    nosed(g, t0, 1)
    nosed(g, t1, -1)
    for (const v of [n0, n1]) {
      const out = v === n0 ? 0 : -0.1,
        put = (u: number, U: number, lo: number, hi: number, c: number) => polish(g, () => sloped(g, u, U, v + out, v + out + 0.1, y(lo, u, U), y(hi, u, U), c))
      // Panels stand between the doors; those to the platform are open.
      let from: number = a
      for (const [d, e] of [...train.doors, [b, b]] as Point[]) {
        for (const [u, U] of [[from, Math.min(d, train.engine[0])], [Math.max(from, train.engine[1]), d]] as Point[]) {
          if (U - u < 0.5) continue
          put(u, U, 0.42, 1.55, silver)
          put(u, U, 2.62, 3.36, silver)
          const w = windows(u, U)
          w.forEach(([p], i) => put(i ? w[i - 1][1] : u, p, 1.55, 2.62, 0x33393d))
          put(w[w.length - 1][1], U, 1.55, 2.62, 0x33393d)
        }
        if (from < train.engine[0] && d > train.engine[1]) put(train.engine[0], train.engine[1], 0.42, 3.36, 0xa4a8aa)
        if (e > d) {
          put(d, e, 2.86, 3.36, red)
          if (!open(v)) put(d, e, 0.42, 2.86, red)
        }
        from = e
      }
    }
    // The roof, its rounded shoulders and what is carried on it.
    for (const [v, V, lo, hi] of [[n0, n0 + 0.36, 3.36, 3.55], [n1 - 0.36, n1, 3.36, 3.55]]) {
      const low = v === n0 ? v : V,
        high = v === n0 ? V : v
      stow(g)
      polish(g, () => g.quad(on(a, low, rail(a) + lo), on(b, low, rail(b) + lo), on(b, high, rail(b) + hi), on(a, high, rail(a) + hi), silver))
    }
    sloped(g, a, b, n0 + 0.36, n1 - 0.36, y(3.4, a, b), y(3.55, a, b), 0xb4b7b8, 0xb4b7b8, true)
    for (const [u, U] of [[a + 1.5, a + 5.4], [train.engine[0] - 0.4, train.engine[1] + 0.4], [b - 5.4, b - 1.5]]) sloped(g, u, U, middle - 0.85, middle + 0.85, y(3.55, u, U), y(3.92, u, U), 0x8f9496)
    // The floor, and what hangs under it.
    sloped(g, a, b, n0 + 0.1, n1 - 0.1, y(step - 0.2, a, b), y(step, a, b), 0x4b4f54, 0x5a5d62)
    for (const u of [a + 1.4, train.engine[0] + 0.6, train.engine[1] - 0.6, b - 1.4]) sloped(g, u - 1.3, u + 1.3, n0 + 0.25, n1 - 0.25, y(0.05, u - 1.3, u + 1.3), y(0.5, u - 1.3, u + 1.3), 0x26282a)
    for (const v of [[n0 + 0.1, n0 + 0.72], [n1 - 0.72, n1 - 0.1]]) sloped(g, train.engine[0], train.engine[1], v[0], v[1], y(step, ...train.engine), y(3.4, ...train.engine), 0xd2d0c8)
    for (const [d, e] of train.doors) sloped(g, d, e, -147.42, n0, [f(d) - 0.08, f(e) - 0.08], [f(d) + 0.01, f(e) + 0.01], 0x8b8f91)
    return
  }
  // Seats in pairs on both sides, poles of yellow, and strips of light that have gone out.
  for (const [i, u] of steps(a + 0.8, b - 0.8, 1.55).entries()) {
    if (u > train.engine[0] - 0.9 && u < train.engine[1] + 0.9) continue
    for (const s of [-1, 1]) {
      if (train.doors.some(([d, e]) => u > d - 0.9 && u < e + 0.9)) continue
      const v = middle + s * 0.9,
        [v0, v1] = [v - 0.42, v + 0.42],
        back = i % 2 ? 0.42 : -0.52
      sloped(g, u - 0.42, u + 0.42, v0, v1, y(step + 0.36, u, u), y(step + 0.5, u, u), 0x2f4d7a, 0x37598c)
      sloped(g, u + back, u + back + 0.1, v0, v1, y(step + 0.36, u, u), y(step + 1.16, u, u), 0x2f4d7a, 0x9fa3a5)
      tube(g, on(u, v, f(u)), on(u, v, f(u) + 0.36), 0.1, 0x8b8f91)
    }
    if (i % 2) for (const s of [-0.42, 0.42]) tube(g, on(u + 0.6, middle + s, f(u)), on(u + 0.6, middle + s, f(u) + 2.75), 0.045, tactile)
  }
  for (const s of [-0.55, 0.55]) sloped(g, a, b, middle + s - 0.07, middle + s + 0.07, y(3.36, a, b), y(3.4, a, b), 0xe8e6dc, 0xe8e6dc, true)
  // Lamps, bumpers and couplers at both ends.
  for (const [end, way] of [[t0, -1], [t1, 1]]) {
    for (const s of [-1, 1]) {
      const v = middle + s * 0.88
      sloped(g, Math.min(end, end + way * 0.35), Math.max(end, end + way * 0.35), v - 0.24, v + 0.24, y(0.5, end, end), y(0.86, end, end), 0x23262a)
      const q = on(end + way * 0.02, v, rail(end) + 1.18)
      lamps2.box(0xdedbcd, ...q, 0.04, 0.12, 0.3, -0.312)
    }
    tube(g, on(end, middle, rail(end) + 0.7), on(end + way * 0.6, middle, rail(end) + 0.7), 0.24, 0x2b2e31)
    block(g, oblong(end + way * 0.6 - 0.12, middle - 0.18, end + way * 0.6 + 0.12, middle + 0.18), rail(end) + 0.54, rail(end) + 0.86, 0x2b2e31, 'plain', 0x2b2e31, true)
  }
  // The operator's name and the number of the car.
  for (const [v, s] of [[n1 + 0.012, -1], [n0 - 0.012, 1]])
    for (const u of [57.6, 80.2]) {
      const p: Face = { at: (t, h, d) => on(u - t * s, v - s * d, rail(u) + 1 + h), box: () => {}, length: 0, m: 0, g, plate: () => {} }
      legend(p, 'CAPMETRO', 0, 0.08, 0.01, 0.5, red)
      legend(p, '101', 1.9, -0.22, 0.01, 0.2, 0x33393d)
    }
}

// ---- What stands about ---------------------------------------------------------------------------------------
function things(g: Batch, light: Batch, ground: Ground, near: boolean) {
  const [v0, v1] = bench.v,
    foot = ground(...at(bench.u, (v0 + v1) / 2))
  if (!near) {
    // Two steps of rough limestone, and the name of the place behind them.
    for (const [d, D, h] of [[0, 0.95, bench.high[0]], [0.95, bench.deep, bench.high[1]]])
      for (const [i, v] of steps(v0, v1, 1.5).slice(0, -1).entries()) {
        const V = v + (v1 - v0) / 4,
          c = dice(i, d) > 0.5 ? rust : 0x957345
        block(g, oblong(bench.u - D, v + 0.02, bench.u - d, V - 0.02), foot - 0.3, foot + h, c, 'plain', 0xb0935f)
      }
    const [u, a, b] = [bench.u + 0.1, v0 + 1.1, v1 - 1.1],
      sign = (o: number, p: number, q: number, lo: number, hi: number, c: number) => block(g, oblong(u - o, p, u + o, q), foot + lo, foot + hi, c, 'plain', c, true)
    sign(0.09, a, b, 1.2, 2.14, 0x5b5f64)
    sign(0.1, a + 0.06, a + 0.96, 1.26, 2.08, red)
    sign(0.1, a + 1.02, b - 0.06, 1.26, 2.08, white)
    for (const v of [a + 0.4, b - 0.4]) tube(g, on(u, v, foot), on(u, v, foot + 1.25), 0.1, 0x5b5f64)
    for (const [x, z] of lamps.map((p) => at(...p))) {
      const y = ground(x, z)
      g.cyl(0x8f9497, x, y + 2.9, z, 0.075, 5.8, 0, 0, 6)
      light.cyl(0xffe2b0, x, y + 5.45, z, 0.11, 0.7, 0, 0, 6)
    }
    for (const [u2, v] of buffers) {
      const y = rail(u2)
      block(g, oblong(u2 - 0.2, v - 1.2, u2 + 0.2, v + 1.2), y + 0.55, y + 1.05, 0x8d8f8c, 'plain', 0x8d8f8c, true)
      for (const d of [-half, half]) tubes(g, 0.16, 0x6c6f6e, on(u2 + 1.7, v + d, y), on(u2, v + d, y + 0.9), on(u2, v + d, y - 0.1))
    }
    return
  }
  for (const s of [-1, 1]) {
    const p: Face = { at: (t, h, d) => on(bench.u + 0.1 - s * (0.1 + d), (v0 + v1) / 2 + s * t, foot + 1.67 + h), box: () => {}, length: 0, m: 0, g, plate: () => {} }
    const [m, l] = s > 0 ? [-1.2, 0.5] : [1.2, -0.5]
    legend(p, 'METRO', m * 0.95, -0.2, 0.012, 0.2, white, 0.76)
    legend(p, 'DOWNTOWN', l, 0.17, 0.012, 0.28, 0x44474c, 2)
    legend(p, 'STATION', l, -0.19, 0.012, 0.28, 0x44474c, 1.6)
  }
  // The name on the wall of the ramp, read from Red River Street.
  for (const [v, s] of [[-151.6, 1], [-147.35, -1]]) {
    const p: Face = { at: (t, h, d) => on(102.6 - s * t, v - s * d, 12.1 + h), box: () => {}, length: 0, m: 0, g, plate: () => {} }
    legend(p, 'DOWNTOWN', 0, 0.09, 0.012, 0.16, 0x5b5f64, 1.4)
    legend(p, 'STATION', -0.12, -0.12, 0.012, 0.16, 0x5b5f64, 1.1)
  }
  for (const [kind, u, v] of machines) {
    const y = top(u)
    if (kind === 'ticket') {
      block(g, oblong(u - 0.45, v - 0.35, u + 0.45, v + 0.35), y, y + 1.9, 0x34557d, 'plain', 0x5d6770)
      for (const s of [-1, 1]) {
        block(g, oblong(u - 0.36, v + s * 0.36 - 0.015, u + 0.36, v + s * 0.36 + 0.015), y + 0.95, y + 1.7, 0xb9bdbf)
        block(g, oblong(u - 0.2, v + s * 0.375 - 0.01, u + 0.12, v + s * 0.375 + 0.01), y + 1.28, y + 1.58, glass)
      }
    } else if (kind === 'help') {
      block(g, oblong(u - 0.14, v - 0.14, u + 0.14, v + 0.14), y, y + 2.6, 0x1f55a5)
      light.box(0x9fc3ff, ...on(u, v, y + 2.68), 0.2, 0.14, 0.2, -0.312)
    } else {
      for (const d of [-0.5, 0.5]) tube(g, on(u, v + d, y), on(u, v + d, y + 3.1), 0.08, stem)
      block(g, oblong(u - 0.09, v - 0.75, u + 0.09, v + 0.75), y + 2.45, y + 3.1, 0x222629, 'plain', 0x222629, true)
    }
  }
  for (const [u, v] of posts) {
    const [x, z] = at(u, v),
      y = ground(x, z)
    stow(g)
    g.cyl(0xd9ad1c, x, y + 0.5, z, 0.085, 1.05, 0, 0, 8)
    g.cyl(0x8f8f8a, ...at3(u + 0.16, v, y + 0.1), 0.12, 0.06, 0, 0, 8)
  }
  // White studs that tell a driver where not to go.
  for (const [a, b] of [[100.6, -156.4], [122.6, -156.4]]) for (let i = 0; i < 13; i++) for (const d of [0, 0.9]) {
    const [x, z] = at(a + d, b + i * 1.05 + d * 0.5)
    stow(g)
    g.oval(white, x, ground(x, z) + 0.1, z, 0.17, 0.08, 0.17, 0, 0, 0, true)
  }
  // Signals and gates at the streets further east: the arms stand up.
  for (const [u, v, turn] of gates) {
    const s = turn ? -1 : 1,
      y = ground(...at(u, v))
    tube(g, on(u, v, y), on(u, v, y + 4.2), 0.14, 0xb9bcbd)
    for (const [d, e] of [[-0.62, 0.62], [0.62, -0.62]]) {
      const [p, q] = [on(u - s * 0.12, v + d, y + 3.45), on(u - s * 0.12, v + e, y + 4.15)]
      g.quad(p, q, [q[0], q[1] + 0.2, q[2]], [p[0], p[1] + 0.2, p[2]], white)
    }
    for (const d of [-0.42, 0.42]) {
      block(g, oblong(u - 0.05, v + d - 0.18, u + 0.05, v + d + 0.18), y + 2.62, y + 3, 0x202325, 'plain', 0x202325, true)
      for (const o of [-0.06, 0.06]) block(g, oblong(u + o - 0.01, v + d - 0.09, u + o + 0.01, v + d + 0.09), y + 2.72, y + 2.9, 0x8f1d18)
    }
    block(g, oblong(u - 0.25, v - 0.5, u + 0.25, v + 0.1), y + 0.5, y + 1.3, 0x9ba0a2)
    for (let i = 0; i < 8; i++) tube(g, on(u, v + s * (0.35 + i * 0.05), y + 1 + i * 0.7), on(u, v + s * (0.4 + i * 0.05), y + 1.7 + i * 0.7), 0.11, i % 2 ? red : white)
  }
}
const at3 = (u: number, v: number, y: number): [number, number, number] => {
  const [x, z] = at(u, v)
  return [x, y, z]
}
function paths(g: Batch, ground: Ground, near: boolean) {
  const over = (h: number) => (u: number, v: number) => ground(...at(u, v)) + h
  if (!near) {
    // The square west of the tracks, and the walk along the red path.
    const tone = (u: number, v: number): [number, number] => [pave, 0.9 + 0.14 * mottle(u, v, 6)],
      west = plaza[0][0]
    sheet(g, steps(west, -7.2, 4), steps(-160.4, -143.6, 4), over(0.056), tone)
    sheet(g, steps(-7.2, 44, 4), [-148.05, -145.8, -143.6], over(0.056), tone)
    sheet(g, steps(-7.2, 0.2, 3.7), steps(-160.4, -152.2, 4), over(0.056), tone)
    // Where the tracks come out on Red River Street, and between the bed and the hotel.
    sheet(g, steps(99.6, 107.2, 3.8), steps(-163.4, -139.7, 3.4), over(0.052), tone)
    sheet(g, steps(40, 99.6, 4), [-163.4, -161.7, -160], over(0.056), tone)
  }
  const s = walk(redPath, 4, over(0))
  if (!near) {
    strip(g, s, -redWide / 2, redWide / 2, 0.078, scarlet)
    strip(g, walk(redEast, 2.5, over(0)), -1.9, 1.9, 0.09, scarlet, 1.1)
    // Concrete where Sabine Street comes over.
    sheet(g, steps(204.8, 220.4, 4), steps(-155.9, -140, 4), over(0.05), () => [cast, 0.9])
    // Stones from the lane to the path, under and between the tracks.
    for (const [a, b] of [[124, 204.8], [220.4, 240], [262.4, 316.4]]) sheet(g, steps(a, b, 5), steps(-155.7, -145.2, 3.5), over(0.028), (u, v) => [stone, 0.9 + 0.16 * mottle(u, v, 3)])
    // Kerbs, and the footway before the garage with its beds.
    for (const [a, b] of laneKerbs) {
      const p = walk([a, b], 4, over(0))
      strip(g, p, -0.12, 0.12, 0.17, 0xc4beb1)
      for (const d of [-0.12, 0.12])
        for (let i = 1; i < p.length; i++) g.quad(beside(p[i - 1], d, p[i - 1].y), beside(p[i], d, p[i].y), beside(p[i], d, p[i].y + 0.17), beside(p[i - 1], d, p[i - 1].y + 0.17), 0x9d988c)
    }
    const [a, b] = footway
    sheet(g, steps(a[0], b[0], 4), [a[1], b[1]], over(0.15), (u, v) => [0xb4aea1, 0.92 + 0.12 * mottle(u, v, 5)])
    for (const [u, U] of treeBeds) sheet(g, steps(u, U, 3), [-163, -162.15], over(0.17), (p, q) => [0x4f4536, 0.85 + 0.3 * dice(p, q)])
    return
  }
  for (const d of [-redWide / 2 + 0.06, redWide / 2 - 0.16]) strip(g, s, d, d + 0.1, 0.09, white)
  for (const d of [-0.16, 0.08]) strip(g, s, d, d + 0.09, 0.09, tactile)
  // Joints in the square, and a red line on its floor.
  for (const u of steps(-94, -10, 4)) sheet(g, [u, u + 0.04], steps(-160.2, -143.8, 4), over(0.064), () => [0x837e74, 1])
  for (const v of [-156.2, -152, -147.8]) sheet(g, steps(-96.6, -11, 4), [v, v + 0.04], over(0.064), () => [0x837e74, 1])
}

/** What is seen from afar and from the air. */
export function stationFar(g: Batch, light: Batch, ground: Ground) {
  tracks(g, ground, false)
  platforms(g, ground, false)
  shelters(g, false)
  car(g, light, false)
  things(g, light, ground, false)
  paths(g, ground, false)
}
/** Ties and the grooves in the streets, all along the line. */
export const ties = (g: Batch, ground: Ground) => tracks(g, ground, true)
export function* stationNear(g: Batch, light: Batch, ground: Ground): Generator<void> {
  platforms(g, ground, true)
  shelters(g, true)
  yield
  car(g, light, true)
  yield
  things(g, light, ground, true)
  paths(g, ground, true)
}
