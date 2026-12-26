import { extraRings } from './roofExtras'
import type { Building, Point } from './world'
import type { Batch, V } from './mesh'
import { wall, type Face } from './frontage'
import { windowBand } from './windowGrid'
import { shop, steel, iron, silver, type Ground } from './lavacaDetails'

// A small set of facade parts for the blocks north of 15th Street. Heights are
// metres above the lake datum, like the roof survey. Openings near the street
// are cut into the wall with real reveals; upper floors keep the recess and
// drop the reveals, and distant walls keep only the floor and pier lines.
export type Clad = 'brick' | 'stone' | 'concrete' | 'plain'
export type Look = {
  clad: Clad
  paint: number
  trim: number
  glass?: number
  frame?: number
  pitch?: number
  floor?: number
  w?: number
  h?: number
  sill?: number
  deep?: number
  // Panes across each opening, and one transom when set.
  panes?: number
  transom?: boolean
  ribbon?: boolean
  arched?: boolean
  bands?: boolean
  sills?: boolean
  piers?: number
  balcony?: number
  foot?: { clad: Clad; paint: number; h: number }
  street?: 'shops' | 'lobby' | 'blank' | 'deck'
  roof?: number
  tile?: boolean
  overhang?: number
  parapet?: number
  // Upright blades this far apart, and a roof edge that oversails the walls.
  fins?: number
  brim?: number
}
export type Stage = {
  g: Batch
  b: Building
  ground: Ground
  near: boolean
  light: Batch
  seed: number
  // Walls reaching this height keep their full relief.
  close: number
}
export const area = (p: Point[]) =>
  p.reduce((s, [x, z], i) => s + x * p[(i + 1) % p.length][1] - z * p[(i + 1) % p.length][0], 0)
// The facade frame projects outward along rings of this winding.
export const facing = (p: Point[]) => (area(p) > 0 ? [...p].reverse() : p)
export const mid = (p: Point[]): Point => [
  p.reduce((s, q) => s + q[0], 0) / p.length,
  p.reduce((s, q) => s + q[1], 0) / p.length,
]
export function bounds(p: Point[]) {
  const xs = p.map((q) => q[0]),
    zs = p.map((q) => q[1])
  return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]
}
export const tint = (c: number, k: number) => {
  const f = (s: number) => Math.max(0, Math.min(255, Math.round(((c >> s) & 255) * k)))
  return (f(16) << 16) | (f(8) << 8) | f(0)
}
export const edgeFace = (g: Batch, p: Point[], i: number) => wall(g, p[i], p[(i + 1) % p.length], 0)

const course = { brick: [1000, 0.244, 0.081], stone: [3000, 1.21, 0.57], concrete: [11000, 1, 1] } as const
/** One wall panel with its masonry courses continuous across the facade. */
export function skin(f: Face, clad: Clad, c: number, t: number, T: number, y: number, Y: number, d = 0) {
  if (T - t < 0.01 || Y - y < 0.01) return
  f.g.quad(f.at(t, y, d), f.at(T, y, d), f.at(T, Y, d), f.at(t, Y, d), c)
  if (clad === 'plain') return
  const [u, a, b] = course[clad]
  const l = u + (t % 190) / a,
    r = l + (T - t) / a
  f.g.uv.splice(-8, 8, l, y / b, r, y / b, r, Y / b, l, Y / b)
}
export function pane(f: Face, c: number, t: number, T: number, y: number, Y: number, d: number, cols: number, floor: number, key: number) {
  f.g.quad(f.at(t, y, d), f.at(T, y, d), f.at(T, Y, d), f.at(t, Y, d), c)
  windowBand(f.g, cols, floor, key)
}
/** The four returns between the wall plane and a recessed opening. */
export function reveal(f: Face, c: number, t: number, T: number, y: number, Y: number, d: number, D = 0) {
  const { g, at } = f,
    dark = tint(c, 0.62)
  g.quad(at(t, y, D), at(t, y, d), at(t, Y, d), at(t, Y, D), tint(c, 0.8))
  g.quad(at(T, y, d), at(T, y, D), at(T, Y, D), at(T, Y, d), tint(c, 0.8))
  g.quad(at(t, y, D), at(T, y, D), at(T, y, d), at(t, y, d), c)
  g.quad(at(t, Y, d), at(T, Y, d), at(T, Y, D), at(t, Y, D), dark)
}
/** A projecting course: face, top and soffit. */
export function ledge(f: Face, c: number, t: number, T: number, y: number, Y: number, d: number, D = 0) {
  const { g, at } = f
  g.quad(at(t, y, d), at(T, y, d), at(T, Y, d), at(t, Y, d), c)
  g.quad(at(t, Y, d), at(T, Y, d), at(T, Y, D), at(t, Y, D), c)
  g.quad(at(t, y, D), at(T, y, D), at(T, y, d), at(t, y, d), tint(c, 0.6))
}
/** A projecting pier: face and both cheeks. */
export function post(f: Face, clad: Clad, c: number, t: number, T: number, y: number, Y: number, d: number, D = 0) {
  skin(f, clad, c, t, T, y, Y, d)
  f.g.quad(f.at(t, y, D), f.at(t, y, d), f.at(t, Y, d), f.at(t, Y, D), tint(c, 0.86))
  f.g.quad(f.at(T, y, d), f.at(T, y, D), f.at(T, Y, D), f.at(T, Y, d), tint(c, 0.86))
}
const dim = 0x3b4b55
/** An arched head filling the corners above a rectangular opening. */
function crown(f: Face, look: Look, t: number, T: number, Y: number, rise: number) {
  const n = 5,
    m = (t + T) / 2,
    r = (T - t) / 2
  const p = (s: number, i: number): V =>
    f.at(m + s * r * Math.cos((i * Math.PI) / 2 / n), Y - rise + rise * Math.sin((i * Math.PI) / 2 / n), 0)
  for (const s of [-1, 1])
    for (let i = 0; i < n; i++) {
      const k = f.g.pos.length / 3
      for (const v of [f.at(m + s * r, Y, 0), p(s, i), p(s, i + 1)]) f.g.vertex(...v, look.paint)
      f.g.idx.push(k, k + 1, k + 2)
    }
}

/** A field of openings between two heights. Returns the bay width. */
export function openings(s: Stage, f: Face, look: Look, y: number, Y: number, key: number, inset = 0.55) {
  const L = f.length,
    { clad, paint, trim } = look
  const storey = look.floor ?? 3.6
  const rows = Math.max(1, Math.round((Y - y) / storey)),
    rise = (Y - y) / rows
  const pitch = look.pitch ?? 3.3
  const edge = Math.min(inset, L * 0.12)
  const cols = Math.floor((L - 2 * edge) / pitch + 0.45)
  if (cols < 1 || Y - y < 1.7) {
    skin(f, clad, paint, 0, L, y, Y)
    return 0
  }
  const bay = (L - 2 * edge) / cols,
    glass = look.glass ?? dim,
    frame = look.frame ?? 0x4a4c4b
  const w = look.ribbon ? 1 : (look.w ?? 0.5),
    h = look.h ?? 0.55,
    sill = look.sill ?? 0.27,
    deep = look.deep ?? 0.24
  const floors = (r: number) => y + r * rise
  if (!s.near) {
    skin(f, clad, paint, 0, L, y, Y)
    for (let r = 0; r < rows; r++)
      pane(f, glass, edge, L - edge, floors(r) + sill * rise, floors(r) + (sill + h) * rise, 0.05, cols, r % 90, key)
    if (!look.ribbon && cols < 60)
      for (let k = 0; k <= cols; k++) {
        const c = edge + k * bay,
          half = ((1 - w) * bay) / 2
        f.g.quad(
          f.at(Math.max(0, c - half), y, 0.08),
          f.at(Math.min(L, c + half), y, 0.08),
          f.at(Math.min(L, c + half), Y, 0.08),
          f.at(Math.max(0, c - half), Y, 0.08),
          paint
        )
      }
    return bay
  }
  let last = y
  for (let r = 0; r < rows; r++) {
    const lo = floors(r) + sill * rise,
      hi = lo + h * rise,
      full = lo < s.close
    skin(f, clad, paint, 0, L, last, lo)
    last = hi
    if (look.ribbon) {
      for (const [a, b] of [
        [0, edge],
        [L - edge, L],
      ])
        skin(f, clad, paint, a, b, lo, hi)
      pane(f, glass, edge, L - edge, lo, hi, -deep, cols * (look.panes ?? 1), r % 90, key)
      reveal(f, paint, edge, L - edge, lo, hi, -deep)
      if (full)
        for (let k = 1; k < cols; k++) {
          const c = edge + k * bay
          f.g.quad(f.at(c - 0.05, lo, -deep + 0.07), f.at(c + 0.05, lo, -deep + 0.07), f.at(c + 0.05, hi, -deep + 0.07), f.at(c - 0.05, hi, -deep + 0.07), frame)
        }
    } else {
      const half = (bay * w) / 2
      if (!full) pane(f, glass, edge, L - edge, lo, hi, -deep, cols * (look.panes ?? 1), r % 90, key)
      for (let k = 0; k <= cols; k++) {
        const a = k ? edge + (k - 0.5) * bay + half : 0,
          b = k < cols ? edge + (k + 0.5) * bay - half : L
        skin(f, clad, paint, a, b, lo, hi)
      }
      if (full) {
        const arch = look.arched && r === rows - 1 && rows > 1
        for (let k = 0; k < cols; k++) {
          const c = edge + (k + 0.5) * bay,
            a = c - half,
            b = c + half
          pane(f, glass, a, b, lo, hi, -deep, look.panes ?? 1, r % 90, key + k * (look.panes ?? 1))
          reveal(f, paint, a, b, lo, hi, -deep)
          if (arch) crown(f, look, a, b, hi, Math.min(half, h * rise * 0.45))
          const line = (l: number, m: number, e: number, u: number) =>
            f.g.quad(f.at(l, e, -deep + 0.05), f.at(m, e, -deep + 0.05), f.at(m, u, -deep + 0.05), f.at(l, u, -deep + 0.05), frame)
          if (look.transom) line(a, b, lo + (hi - lo) * 0.62, lo + (hi - lo) * 0.62 + 0.06)
          if (look.sills !== false) {
            ledge(f, trim, a - 0.12, b + 0.12, lo - 0.13, lo, 0.09)
            if (!arch) skin(f, 'plain', trim, a - 0.12, b + 0.12, hi, hi + 0.2, 0.025)
          }
        }
      }
    }
    if (look.bands && r) ledge(f, trim, 0, L, floors(r) - 0.12, floors(r) + 0.12, 0.08)
  }
  skin(f, clad, paint, 0, L, last, Y)
  if (look.piers)
    for (let k = 0; k <= cols; k += look.piers) {
      const c = Math.min(L - 0.3, Math.max(0.3, edge + k * bay))
      post(f, clad, tint(paint, 1.03), c - 0.3, c + 0.3, y, Y, 0.28)
    }
  if (look.balcony && L > 9)
    for (let r = 0; r < rows; r++)
      for (let k = 0; k < cols; k++) {
        if (floors(r) - s.close > 45 || (k + Math.floor(cols / 2)) % look.balcony) continue
        const c = edge + (k + 0.5) * bay,
          half = Math.min(1.9, bay * 0.46),
          lo = floors(r) - 0.02
        balcony(f, c - half, c + half, lo, trim, frame, lo < s.close)
      }
  return bay
}
export function balcony(f: Face, t: number, T: number, y: number, slab: number, rail: number, full: boolean, d = 1.45) {
  ledge(f, slab, t, T, y - 0.17, y, d)
  const { g, at } = f
  if (!full) {
    g.quad(at(t, y + 0.1, d - 0.05), at(T, y + 0.1, d - 0.05), at(T, y + 1.07, d - 0.05), at(t, y + 1.07, d - 0.05), rail)
    return
  }
  for (const c of [t + 0.04, T - 0.04]) {
    g.quad(at(c, y - 0.17, 0), at(c, y - 0.17, d), at(c, y, d), at(c, y, 0), slab)
    g.quad(at(c, y + 1, 0), at(c, y + 1, d - 0.05), at(c, y + 1.07, d - 0.05), at(c, y + 1.07, 0), rail)
  }
  const bars = Math.round((T - t) / 0.24)
  for (const h of [0.1, 1]) g.quad(at(t, y + h, d - 0.05), at(T, y + h, d - 0.05), at(T, y + h + 0.07, d - 0.05), at(t, y + h + 0.07, d - 0.05), rail)
  for (let i = 0; i <= bars; i++) {
    const c = t + ((T - t) * i) / bars
    g.quad(at(c - 0.018, y + 0.1, d - 0.05), at(c + 0.018, y + 0.1, d - 0.05), at(c + 0.018, y + 1, d - 0.05), at(c - 0.018, y + 1, d - 0.05), rail)
  }
}

/** A flat roof at its surveyed height behind a parapet, with a coping and scattered plant. */
export function flatRoof(s: Stage, ring: Point[], Y: number, look: Look, plant = true, hidden?: (i: number) => boolean, holes: Point[][] = []) {
  const lip = look.parapet ?? 0.7,
    top = Y + lip
  s.g.cap(ring, Y, look.roof && !look.tile ? look.roof : 0x9a958b, holes)
  if (!s.near) return
  const edges = [ring, ...holes.map((h) => [...facing(h)].reverse())]
  for (const [k, i] of edges.flatMap((p, k) => p.map((_, i) => [k, i]))) {
    const f = edgeFace(s.g, edges[k], i)
    if (f.length < 0.8 || (!k && hidden?.(i))) continue
    const out = look.brim ?? 0.07
    ledge(f, look.trim, -out, f.length + out, top - (look.brim ? 0.42 : 0.16), top + 0.04, out, -0.34)
    if (lip > 0.3) s.g.quad(f.at(0, Y, -0.34), f.at(f.length, Y, -0.34), f.at(f.length, top, -0.34), f.at(0, top, -0.34), tint(look.paint, 0.8))
  }
  if (plant) equipment(s, ring, Y, 1, [...holes, ...extraRings(s.b.id)])
}
const inside = (x: number, z: number, p: Point[]) => {
  let hit = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b] = p[i],
      [c, d] = p[j]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) hit = !hit
  }
  return hit
}
export function equipment(s: Stage, ring: Point[], y: number, density = 1, holes: Point[][] = []) {
  const [x0, z0, x1, z1] = bounds(ring),
    size = Math.abs(area(ring)) / 2
  const f = edgeFace(s.g, ring, longest(ring))
  const [ax, , az] = f.at(0, 0, 0),
    [bx, , bz] = f.at(1, 0, 0),
    ux = bx - ax,
    uz = bz - az,
    turn = -Math.atan2(uz, ux)
  const want = Math.min(14, Math.round((size / 190) * density))
  let made = 0
  for (let i = 0; i < want * 4 && made < want; i++) {
    const r = (k: number) => (((s.seed + i * 7919 + k * 104729) % 9973) * 0.6180339) % 1
    const x = x0 + (x1 - x0) * r(1),
      z = z0 + (z1 - z0) * r(2)
    if (![-2.6, 2.6].every((a) => [-2.2, 2.2].every((b) => inside(x + a * ux - b * uz, z + a * uz + b * ux, ring) && !holes.some((h) => inside(x + a * ux - b * uz, z + a * uz + b * ux, h))))) continue
    made++
    const big = r(3) < 0.4
    if (big) {
      s.g.box(0xa9aba6, x, y + 0.95, z, 3.4, 1.5, 1.9, turn)
      s.g.box(0x5f6462, x, y + 0.92, z, 2.5, 0.95, 1.94, turn)
      for (const k of [-0.8, 0.8]) s.g.cyl(0x3d4142, x + k * ux, y + 1.74, z + k * uz, 0.56, 0.1, 0, 0, 8)
    } else {
      s.g.box(0xb8b8b0, x, y + 0.56, z, 1.15, 1, 1.15, turn)
      s.g.cyl(0x44494a, x, y + 1.1, z, 0.42, 0.08, 0, 0, 7)
    }
  }
}
export function longest(ring: Point[]) {
  let best = 0,
    k = 0
  ring.forEach(([x, z], i) => {
    const [X, Z] = ring[(i + 1) % ring.length],
      l = Math.hypot(X - x, Z - z)
    if (l > best) [best, k] = [l, i]
  })
  return k
}

/** Hipped or gabled wing: [x, z, half length, half width, turn, eave, ridge, gable ends]. */
export type Wing = number[]
export function wingRing([x, z, l, w, a]: Wing, grow = 0): Point[] {
  const c = Math.cos(a),
    n = Math.sin(a)
  return [
    [-l - grow, -w - grow],
    [-l - grow, w + grow],
    [l + grow, w + grow],
    [l + grow, -w - grow],
  ].map(([u, v]) => [x + u * c - v * n, z + u * n + v * c])
}
export function pitchedRoof(s: Stage, wing: Wing, look: Look) {
  const [x, z, l, w, a, eave, ridge, gables] = wing
  const { g } = s,
    c = Math.cos(a),
    n = Math.sin(a),
    over = look.overhang ?? 0.45
  const roof = look.roof ?? 0x5d5651
  const p = (u: number, v: number, y: number): V => [x + u * c - v * n, y, z + u * n + v * c]
  if (ridge - eave < 0.45) {
    g.cap(wingRing(wing, over), eave + 0.12, roof)
    return
  }
  const pitch = (ridge - eave) / w,
    low = eave - pitch * over,
    W = w + over,
    L = l + over
  const end = (bit: number) => (gables & bit ? L : Math.max(0.12, l - w))
  const A = end(1),
    B = end(2)
  const paint = (k: number) => tint(roof, [1, 0.88, 0.95, 0.92][k])
  const face = (q: V[], k: number, along: number) => {
    const i = g.pos.length / 3
    for (const v of q) {
      const du = (v[0] - x) * c + (v[2] - z) * n,
        dv = -(v[0] - x) * n + (v[2] - z) * c
      g.vertex(...v, paint(k), look.tile ? 6600 + (along ? dv : du) / 0.25 : 0, look.tile ? (v[1] - eave) / 0.17 : 0)
    }
    g.idx.push(i, i + 1, i + 2)
    if (q.length === 4) g.idx.push(i, i + 2, i + 3)
  }
  face([p(-L, W, low), p(L, W, low), p(B, 0, ridge), p(-A, 0, ridge)], 0, 0)
  face([p(L, -W, low), p(-L, -W, low), p(-A, 0, ridge), p(B, 0, ridge)], 1, 0)
  for (const [bit, sign, r] of [
    [1, -1, A],
    [2, 1, B],
  ]) {
    const corners: V[] = [p(sign * L, -W, low), p(sign * L, W, low)]
    if (gables & bit) {
      // The end wall sits under the rake of the overhanging roof.
      const top = ridge - 0.12
      const i = g.pos.length / 3
      for (const v of [p(sign * l, -w, eave - 0.2), p(sign * l, w, eave - 0.2), p(sign * l, 0, top)]) g.vertex(...v, tint(look.paint, 0.95))
      g.idx.push(i, i + 1, i + 2)
      if (s.near)
        for (const v of [-1, 1])
          g.quad(p(sign * L, v * W, low - 0.2), p(sign * L, 0, ridge - 0.2), p(sign * L, 0, ridge), p(sign * L, v * W, low), look.trim)
    } else face([...(sign < 0 ? corners : corners.reverse()), p(sign * r, 0, ridge)], sign < 0 ? 2 : 3, 1)
  }
  if (!s.near) return
  const under = tint(look.trim, 0.55)
  g.quad(p(-L, -W, low), p(L, -W, low), p(L, W, low), p(-L, W, low), under)
  for (const v of [-1, 1]) g.quad(p(-L, v * W, low - 0.17), p(L, v * W, low - 0.17), p(L, v * W, low + 0.02), p(-L, v * W, low + 0.02), look.trim)
  for (const [bit, sign] of [
    [1, -1],
    [2, 1],
  ])
    if (!(gables & bit)) g.quad(p(sign * L, -W, low - 0.17), p(sign * L, W, low - 0.17), p(sign * L, W, low + 0.02), p(sign * L, -W, low + 0.02), look.trim)
}

/** Paired doors in a metal frame under a thin canopy. */
export function entry(s: Stage, f: Face, t: number, y: number, w = 3, h = 2.9, canopy = 0x3a3f41, glass = 0x33454e) {
  const { g } = s
  f.plate(iron, t, y + h / 2, 0.05, w, h)
  const n = Math.max(2, Math.round(w / 1.15)),
    step = (w - 0.1) / n
  for (let i = 0; i < n; i++) {
    const c = t - w / 2 + 0.05 + (i + 0.5) * step
    pane(f, glass, c - step / 2 + 0.05, c + step / 2 - 0.05, y + 0.12, y + 2.22, 0.08, 1, 0, 4600 + i)
    pane(f, glass, c - step / 2 + 0.05, c + step / 2 - 0.05, y + 2.32, y + h - 0.1, 0.08, 1, 1, 4610 + i)
    if (s.near) f.plate(silver, c + (i % 2 ? -1 : 1) * (step / 2 - 0.14), y + 1.1, 0.13, 0.04, 0.6)
  }
  f.box(canopy, t, y + h + 0.13, 0.85, w + 0.9, 0.2, 1.7)
  if (s.near) f.box(0xffe3b0, t, y + h + 0.015, 0.85, w * 0.6, 0.03, 0.18)
  s.light.quad(f.at(t - w * 0.3, y + h + 0.01, 0.95), f.at(t + w * 0.3, y + h + 0.01, 0.95), f.at(t + w * 0.3, y + h + 0.01, 0.75), f.at(t - w * 0.3, y + h + 0.01, 0.75), 0xffdfa8)
  void g
}
export const footing = (s: Stage, f: Face, t: number, d = 0.4) => {
  const [x, , z] = f.at(t, 0, d)
  return s.ground(x, z)
}
/** Lowest and highest grade along a wall. */
export function slope(s: Stage, f: Face) {
  let lo = Infinity,
    hi = -Infinity
  for (let i = 0, n = Math.max(2, Math.ceil(f.length / 5)); i <= n; i++) {
    const y = footing(s, f, (f.length * i) / n)
    lo = Math.min(lo, y)
    hi = Math.max(hi, y)
  }
  return [lo, hi]
}
/** Shopfronts following the pavement, with awnings or a sign band. */
const cloth = [0x7b3431, 0x2f5a49, 0x31496b, 0xb9792f, 0x3b3f42, 0x7d5a3a]
export function shops(s: Stage, f: Face, Y: number, key: number, displayOnly = false) {
  const n = Math.max(1, Math.round((f.length - 0.6) / 5.4))
  shop({ g: s.g, b: s.b, ground: s.ground, near: s.near, light: s.light, displayOnly }, f, f.m, f.length - 0.5, Y, n, key)
  if (displayOnly || !s.near) return
  const w = (f.length - 0.5) / n
  for (let i = 0; i < n; i++) {
    const c = 0.25 + (i + 0.5) * w,
      y = footing(s, f, c),
      top = Math.min(Y - 0.15, y + 3.95),
      kind = (key + i * 5) % 7
    if (kind < 4) {
      const color = cloth[(key + i * 3) % cloth.length],
        l = c - w * 0.44,
        r = c + w * 0.44
      f.g.quad(f.at(l, top - 0.55, 1.35), f.at(r, top - 0.55, 1.35), f.at(r, top, 0.12), f.at(l, top, 0.12), color)
      f.g.quad(f.at(l, top - 0.83, 1.36), f.at(r, top - 0.83, 1.36), f.at(r, top - 0.55, 1.36), f.at(l, top - 0.55, 1.36), tint(color, 0.85))
      for (const t of [l, r]) {
        const k = f.g.pos.length / 3
        for (const v of [f.at(t, top - 0.55, 0.12), f.at(t, top - 0.55, 1.35), f.at(t, top, 0.12)]) f.g.vertex(...v, tint(color, 0.7))
        f.g.idx.push(k, k + 1, k + 2)
      }
    } else if (kind < 6) f.box(steel, c, top - 0.05, 0.6, w * 0.92, 0.14, 1.1)
  }
}
/** Open parking levels: slabs with upstand walls over dark bays. */
export function deck(s: Stage, f: Face, y: number, Y: number, look: Look, key: number) {
  const L = f.length,
    storey = look.floor ?? 3.2,
    rows = Math.max(1, Math.round((Y - y) / storey)),
    rise = (Y - y) / rows
  const { clad, paint } = look
  if (!s.near) {
    f.plate(0x24282a, f.m, (y + Y) / 2, 0, L, Y - y)
    for (let r = 0; r < rows; r++) skin(f, clad, paint, 0, L, y + r * rise - 0.35, y + r * rise + 1.05, 0.05)
    skin(f, clad, paint, 0, L, Y - 0.9, Y, 0.05)
    return
  }
  // The back of the open bay sits well inside, so columns and slabs move against it.
  const inner = -Math.min(5.5, L * 0.3),
    { g, at } = f
  g.quad(at(0, y, inner), at(L, y, inner), at(L, Y, inner), at(0, Y, inner), 0x1c1f21)
  for (let r = 0; r <= rows; r++) {
    const h = y + r * rise,
      top = r === rows ? h : h + 1.02
    skin(f, clad, paint, 0, L, Math.max(y, h - 0.42), top)
    g.quad(at(0, h - 0.42, 0), at(L, h - 0.42, 0), at(L, h - 0.42, inner), at(0, h - 0.42, inner), 0x3a3b3a)
    if (r < rows) {
      g.quad(at(0, top, 0), at(L, top, 0), at(L, top, -0.22), at(0, top, -0.22), tint(paint, 1.05))
      if ((r + key) % 2 === 0)
        for (let t = 4; t < L - 3; t += 9.4)
          s.light.quad(at(t, h + rise - 0.5, inner * 0.5), at(t + 1.3, h + rise - 0.5, inner * 0.5), at(t + 1.3, h + rise - 0.5, inner * 0.5 - 0.25), at(t, h + rise - 0.5, inner * 0.5 - 0.25), 0xd9e2d6)
    }
  }
  const n = Math.max(1, Math.round(L / (look.pitch ?? 8.2)))
  for (let k = 0; k <= n; k++) {
    const c = Math.min(L - 0.35, Math.max(0.35, (k * L) / n))
    post(f, clad, tint(paint, 0.97), c - 0.32, c + 0.32, y, Y, 0.1, -0.5)
  }
}
