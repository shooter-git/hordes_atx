import { ShapeUtils, Vector2 } from 'three'
import { avenue, inAvenue } from './avenuePlan'
import type { BrazosPlate } from './brazosPairPlan'
import { ledge, pane, textured, type Ground } from './brazosFacade'
import { wall, type Face } from './frontage'
import { Batch, type V } from './mesh'
import { roofPlanes, type Cut } from './roofPlanes'
import { display } from './shopGlass'
import { signUV, type Sign } from './southSigns'
import type { Point } from './world'

// One description of a building feeds three passes: the street batch, the
// parallax shop interiors behind its glass, and the painted signs. Each pass
// supplies a real batch for its own layer and lets the others fall away.
export type Kit = {
  g: Batch
  shops?: Batch
  signs?: Batch
  lamps?: Batch
  near: boolean
  ground: Ground
}
export const kit = (part: Partial<Kit> & { ground: Ground }): Kit => ({ g: new Batch(), near: true, ...part })

export const black = 0x23262a,
  char = 0x3a3d3f,
  white = 0xeeeae0,
  cream = 0xe4d9c0,
  grey = 0x9a9b96,
  glassy = 0x2c3e49,
  smoke = 0x33454c,
  bone = 0xd8d0bf,
  redbrick = 0x9c4a33,
  buff = 0xb39878,
  umber = 0x5d5048,
  timber = 0x8a5f3c

export const at = (u: number, v: number, y: number): V => {
  const [x, z] = avenue(u, v)
  return [x, y, z]
}
export const line = (k: Kit, u: number, v: number, U: number, V: number) => wall(k.g, avenue(u, v), avenue(U, V), 0)
// The four walls of an avenue-aligned block, outward normals to the street.
// Distances run south on the west wall, east on the south, north on the east.
export const west = (k: Kit, u: number, v: number, V: number) => line(k, u, v, u, V)
export const south = (k: Kit, u: number, U: number, v: number) => line(k, u, v, U, v)
export const east = (k: Kit, u: number, v: number, V: number) => line(k, u, V, u, v)
export const north = (k: Kit, u: number, U: number, v: number) => line(k, U, v, u, v)
export const box = (
  k: Kit,
  c: number,
  u: number,
  v: number,
  y: number,
  w: number,
  h: number,
  d: number,
  turn = 0,
  tilt = 0
) => k.g.box(c, ...at(u, v, y), w, h, d, -0.306 + turn, tilt)
export const soil = (k: Kit, f: Face, t: number, d = 0.8) => {
  const [x, , z] = f.at(t, 0, d)
  return k.ground(x, z)
}

export type Skin = { c: number; brick?: boolean; siding?: boolean; roof?: number; cope?: number; curb?: number }
function clad(f: Face, s: Skin, lo: number, hi: number) {
  if (s.siding) boards(f, s.c, lo, hi)
  else textured(f, s.c, f.m, lo, hi, 0, f.length, s.brick)
}
// Lapped boards. A constant plan coordinate in the masonry shader leaves only
// its horizontal joints.
export function boards(f: Face, c: number, lo: number, hi: number, t = f.m, w = f.length, d = 0) {
  f.plate(c, t, (lo + hi) / 2, d, w, hi - lo)
  const y = lo / 0.19,
    Y = hi / 0.19
  f.g.uv.splice(-8, 8, 1000.2, y, 1000.3, y, 1000.3, Y, 1000.2, Y)
}
// Walls, a parapet with a visible back, and the roof below it.
export function shell(k: Kit, p: BrazosPlate, s: Skin) {
  const [ring, base, top] = p
  const curb = s.curb ?? 0.55
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i],
      b = ring[(i + 1) % ring.length],
      f = wall(k.g, a, b, 0)
    if (f.length < 0.02) continue
    const low = base ?? Math.min(k.ground(...a), k.ground(...b)) - 0.9
    clad(f, s, low, top)
    if (!k.near || !curb) continue
    // Coping, wider than the wall.
    f.plate(s.cope ?? s.c, f.m, top - 0.1, 0.055, f.length + 0.11, 0.2)
    k.g.quad(f.at(-0.05, top, 0.055), f.at(f.length + 0.05, top, 0.055), f.at(f.length - 0.2, top, -0.26), f.at(0.2, top, -0.26), s.cope ?? s.c)
    k.g.quad(f.at(0.2, top, -0.26), f.at(f.length - 0.2, top, -0.26), f.at(f.length - 0.2, top - curb, -0.26), f.at(0.2, top - curb, -0.26), s.c, 1, 1, 0.7)
  }
  k.g.cap(ring, top - (k.near ? curb : 0), s.roof ?? 0xb9b7b0)
}

export type Bay = {
  kind?: number
  frame?: number
  bulk?: number
  bulkColor?: number
  door?: boolean
  transom?: number
  lights?: number
  deep?: number
}
// One glazed shop bay between t and T. The opening follows the pavement, so a
// row of bays steps down a sloping block as the real thresholds do.
export function shopBay(k: Kit, f: Face, t: number, T: number, head: number, o: Bay = {}, floor?: number) {
  const m = (t + T) / 2,
    w = T - t,
    lo = (floor ?? soil(k, f, m)) + 0.06,
    frame = o.frame ?? black,
    bulk = o.door ? 0.06 : (o.bulk ?? 0.42),
    base = lo + bulk,
    h = head - base
  if (h < 0.7 || w < 0.5) return
  if (k.shops) {
    const s = wall(k.shops, ...ends(f), 0)
    s.plate(0x6b8496, m, base + h / 2, 0.072, w - 0.1, h - 0.06)
    display(k.shops, o.kind ?? 1, w, Math.floor(m * 3 + f.length))
    return
  }
  f.plate(frame, m, lo + (head - lo) / 2 - 0.1, 0.03, w, head - lo + 0.3)
  if (bulk > 0.1) f.plate(o.bulkColor ?? frame, m, lo + bulk / 2 - 0.15, 0.06, w - 0.12, bulk + 0.3)
  pane(f, glassy, m, base + h / 2, 0.052, w - 0.12, h - 0.06, Math.max(1, Math.round(w / 1.5)), Math.floor(m * 7))
  if (!k.near) return
  const n = o.lights ?? Math.max(1, Math.round(w / 1.6))
  for (let i = 0; i <= n; i++) f.plate(frame, t + 0.05 + ((w - 0.1) * i) / n, base + h / 2, 0.105, 0.065, h)
  f.plate(frame, m, head - 0.04, 0.108, w, 0.08)
  f.plate(frame, m, base + 0.03, 0.108, w, 0.07)
  if (o.transom) f.plate(frame, m, head - o.transom, 0.11, w, 0.06)
  if (o.door) {
    f.plate(frame, m, base + 0.16, 0.112, w - 0.1, 0.26)
    for (const s of [-0.09, 0.09]) f.box(0xb9b9b2, m + s, base + 1.05, 0.15, 0.024, 0.52, 0.03)
  }
}
const ends = (f: Face): [Point, Point] => {
  const [x, , z] = f.at(0, 0, 0),
    [X, , Z] = f.at(f.length, 0, 0)
  return [
    [x, z],
    [X, Z],
  ]
}
export const onto = (g: Batch, f: Face) => wall(g, ...ends(f), 0)
// Equal bays with solid piers. One in `every` has a door.
export function shopRow(
  k: Kit,
  f: Face,
  t: number,
  T: number,
  n: number,
  head: number,
  o: Bay & { pier?: number; doors?: number[] } = {}
) {
  const w = (T - t) / n,
    gap = (o.pier ?? 0.3) / 2
  for (let i = 0; i < n; i++)
    shopBay(k, f, t + w * i + gap, t + w * (i + 1) - gap, head, { ...o, door: o.doors?.includes(i) })
}

export type Sash = { frame?: number; cols?: number; rows?: number; sill?: number; tone?: number; d?: number; reveal?: number }
// A window in a wall. Thin dividing bars make the steel-sash fronts.
export function sash(k: Kit, f: Face, t: number, y: number, w: number, h: number, o: Sash = {}) {
  if (k.shops || k.signs) return
  const frame = o.frame ?? black,
    d = o.d ?? 0.04
  f.plate(frame, t, y + h / 2, d, w + 0.14, h + 0.14)
  pane(f, o.tone ?? smoke, t, y + h / 2, d + 0.02, w, h, o.cols ?? 2, Math.floor(t * 5 + y))
  if (!k.near) return
  const c = o.cols ?? 2,
    r = o.rows ?? 1
  for (let i = 1; i < c; i++) f.plate(frame, t - w / 2 + (w * i) / c, y + h / 2, d + 0.045, 0.045, h)
  for (let i = 1; i < r; i++) f.plate(frame, t, y + (h * i) / r, d + 0.045, w, 0.045)
  if (o.sill) {
    f.plate(o.sill, t, y - 0.1, d + 0.11, w + 0.3, 0.14)
    k.g.quad(f.at(t - w / 2 - 0.15, y - 0.03, 0), f.at(t + w / 2 + 0.15, y - 0.03, 0), f.at(t + w / 2 + 0.15, y - 0.03, d + 0.11), f.at(t - w / 2 - 0.15, y - 0.03, d + 0.11), o.sill)
  }
}
export function sashes(k: Kit, f: Face, n: number, y: number, w: number, h: number, o: Sash = {}, t = 0, T = f.length) {
  for (let i = 0; i < n; i++) sash(k, f, t + ((T - t) * (i + 0.5)) / n, y, w, h, o)
}

// A flat metal canopy on rods, or a pitched one on posts.
export function canopy(k: Kit, f: Face, t: number, T: number, y: number, deep: number, c = black, posts = 0, drop = 0.35) {
  if (k.shops || k.signs) return
  const m = (t + T) / 2,
    w = T - t
  const slope = Math.atan2(drop, deep)
  f.box(c, m, y - drop / 2, deep / 2, w, 0.08, Math.hypot(deep, drop), slope)
  f.box(c, m, y - drop - 0.06, deep, w + 0.04, 0.2, 0.06)
  if (!k.near) return
  if (posts)
    for (let i = 0; i <= posts; i++) {
      const p = t + 0.1 + ((w - 0.2) * i) / posts,
        foot = soil(k, f, p, deep) - 0.2
      f.box(c, p, (foot + y - drop) / 2, deep - 0.06, 0.1, y - drop - foot, 0.1)
    }
  else
    for (let p = t + 0.5; p < T; p += Math.max(2.2, w / 4)) {
      const a = f.at(p, y + 1.05, 0.04),
        b = f.at(p, y - drop + 0.04, deep - 0.1)
      rod(k.g, c, a, b, 0.018)
    }
  if (k.lamps)
    for (let p = t + 1.2; p < T; p += 3.2) onto(k.lamps, f).box(0xffd9a0, p, y - drop / 2 - 0.08, deep / 2, 0.5, 0.03, 0.12)
}
export function rod(g: Batch, c: number, a: V, b: V, r: number) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    dz = b[2] - a[2],
    l = Math.hypot(dx, dy, dz),
    flat = Math.hypot(dx, dz)
  g.box(c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r * 2, r * 2, l, Math.atan2(dx, dz), -Math.atan2(dy, flat))
}
// Fabric awning, sloped, with a valance and coloured stripes.
export function awning(k: Kit, f: Face, t: number, T: number, y: number, deep: number, colors: number[], drop = 0.85) {
  if (k.shops || k.signs) return
  const n = colors.length > 1 && k.near ? Math.round((T - t) / 0.34) : 1,
    w = (T - t) / n
  for (let i = 0; i < n; i++) {
    const a = t + w * i,
      b = a + w,
      c = colors[i % colors.length]
    k.g.quad(f.at(a, y - drop, deep), f.at(b, y - drop, deep), f.at(b, y, 0.05), f.at(a, y, 0.05), c)
    k.g.quad(f.at(a, y - drop - 0.24, deep), f.at(b, y - drop - 0.24, deep), f.at(b, y - drop, deep), f.at(a, y - drop, deep), c, 1, 1, 0.85)
  }
  for (const p of [t, T])
    k.g.quad(f.at(p, y - drop, deep), f.at(p, y, 0.05), f.at(p, y - drop, 0.05), f.at(p, y - drop, 0.05), colors[0], 1, 1, 0.75)
}
// Guard rail along a walkway or balcony, at depth d.
export function rail(k: Kit, f: Face, t: number, T: number, y: number, d: number, c = black, solid = false) {
  if (k.shops || k.signs) return
  const m = (t + T) / 2,
    w = T - t
  f.box(c, m, y + 1.04, d, w, 0.05, 0.05)
  if (solid) return f.box(c, m, y + 0.55, d, w, 0.86, 0.03)
  if (!k.near) return
  f.box(c, m, y + 0.1, d, w, 0.035, 0.035)
  for (let i = 0; i <= Math.ceil(w / 1.5); i++) f.box(c, t + (w * i) / Math.ceil(w / 1.5), y + 0.52, d, 0.045, 1.04, 0.045)
  for (let j = 1; j < 5; j++) f.plate(c, m, y + 0.1 + j * 0.18, d, w, 0.018)
}
export function band(k: Kit, f: Face, c: number, y: number, h: number, d = 0.1) {
  if (!k.shops && !k.signs) ledge(f, c, y, d, h, k.near)
}
export function plank(k: Kit, f: Face, c: number, t: number, lo: number, hi: number, w: number, d = 0.05) {
  if (!k.shops && !k.signs) f.plate(c, t, (lo + hi) / 2, d, w, hi - lo)
}

// Painted panels and letters. `glow` keeps a face lit after dark while the
// grid holds. Free signs stand clear of the wall and read from both sides.
export function sign(k: Kit, f: Face, s: Sign, t: number, y: number, d: number, w: number, h: number, glow = false) {
  if (!k.signs) return
  onto(k.signs, f).plate(0xffffff, t, y, d, w, h)
  signUV(k.signs, s, glow)
}
// A blade across the pavement: both faces of a plane at right angles to f.
export function blade(k: Kit, f: Face, s: Sign, t: number, y: number, d: number, w: number, h: number, glow = true, thick = 0.22) {
  if (!k.signs) return
  for (const side of [-1, 1]) {
    const p = f.at(t + (side * thick) / 2, 0, d + (side * w) / 2),
      q = f.at(t + (side * thick) / 2, 0, d - (side * w) / 2)
    const face = wall(k.signs, [p[0], p[2]], [q[0], q[2]], 0)
    face.plate(0xffffff, face.m, y, 0, w, h)
    signUV(k.signs, s, glow)
  }
}

// ---- pitched roofs ----------------------------------------------------
export type Pitch = { eave: number; ridge: number; axis?: 'u' | 'v'; hip?: boolean; over?: number; c: number; trim?: number; seam?: boolean }
type Extent = { u0: number; u1: number; v0: number; v1: number }
const extent = (p: Point[]): Extent => ({
  u0: Math.min(...p.map((q) => q[0])),
  u1: Math.max(...p.map((q) => q[0])),
  v0: Math.min(...p.map((q) => q[1])),
  v1: Math.max(...p.map((q) => q[1])),
})
// Height of a gable or hip over any outline: the plan's bounding block sets
// the slopes, and the outline is cut along the ridge and hips.
export function slopes(ring: Point[], r: Pitch) {
  const { u0, u1, v0, v1 } = extent(ring)
  const across = (r.axis ?? (u1 - u0 > v1 - v0 ? 'u' : 'v')) === 'u',
    half = across ? (v1 - v0) / 2 : (u1 - u0) / 2,
    rise = r.ridge - r.eave,
    mid = across ? (v0 + v1) / 2 : (u0 + u1) / 2
  const height = ([u, v]: Point) => {
    let d = half - Math.abs((across ? v : u) - mid)
    if (r.hip) d = Math.min(d, across ? Math.min(u - u0, u1 - u) : Math.min(v - v0, v1 - v))
    return r.eave + (rise * Math.max(-0.4 / half, d / half) || 0)
  }
  const cuts: Cut[] = [across ? [0, 1, mid] : [1, 0, mid]]
  if (r.hip)
    for (const [a, b] of [
      [u0, v0],
      [u0, v1],
      [u1, v0],
      [u1, v1],
    ] as Point[]) {
      const s = (a === u0 ? 1 : -1) * (b === v0 ? 1 : -1)
      cuts.push([1, -s, a - s * b])
    }
  return { height, cuts, across }
}
// Push an outline outwards for the eaves.
function grown(p: Point[], d: number): Point[] {
  const n = p.length
  return p.map((b, i) => {
    const a = p[(i + n - 1) % n],
      c = p[(i + 1) % n]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      m = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1
    const e: Point = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l],
      g: Point = [-(c[1] - b[1]) / m, (c[0] - b[0]) / m]
    const k = d / Math.max(0.35, 1 + e[0] * g[0] + e[1] * g[1])
    return [b[0] + (e[0] + g[0]) * k, b[1] + (e[1] + g[1]) * k]
  })
}
export function pitched(k: Kit, xz: Point[], r: Pitch, wallSkin?: Skin) {
  if (k.shops || k.signs) return
  const ring = xz.map((q) => inAvenue(...q)),
    { height, cuts, across } = slopes(ring, r)
  if (wallSkin)
    // Gable ends fill the wall up to the slope.
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i],
        b = ring[(i + 1) % ring.length]
      const stops = [0, 1]
      const [p, q, d] = cuts[0]
      const s = p * a[0] + q * a[1] - d,
        t = p * b[0] + q * b[1] - d
      if (s * t < 0) stops.splice(1, 0, s / (s - t))
      for (let j = 1; j < stops.length; j++) {
        const at0: Point = [a[0] + (b[0] - a[0]) * stops[j - 1], a[1] + (b[1] - a[1]) * stops[j - 1]],
          at1: Point = [a[0] + (b[0] - a[0]) * stops[j], a[1] + (b[1] - a[1]) * stops[j]]
        const h0 = height(at0),
          h1 = height(at1)
        if (h0 < r.eave + 0.05 && h1 < r.eave + 0.05) continue
        k.g.quad(at(...at0, r.eave - 0.02), at(...at1, r.eave - 0.02), at(...at1, h1), at(...at0, h0), wallSkin.c)
        if (wallSkin.siding) k.g.uv.splice(-8, 8, 1000.2, r.eave / 0.19, 1000.3, r.eave / 0.19, 1000.3, h1 / 0.19, 1000.2, h0 / 0.19)
      }
    }
  const roof = grown(ring, r.over ?? 0.4)
  const tilt = across ? 1 : 0,
    low = Math.min(...ring.map((q) => q[1 - tilt]))
  for (const piece of roofPlanes(roof, cuts)) {
    const start = k.g.pos.length / 3
    for (const q of piece) {
      const along = (q[1 - tilt] - low + 3) / 0.42
      k.g.vertex(...at(q[0], q[1], height(q) + 0.06), r.c, r.seam ? 1000 + along : 1000.2, r.seam ? 0.5 : height(q) / 0.13)
    }
    for (const [a, b, c] of triangles(piece)) k.g.idx.push(start + a, start + c, start + b)
  }
  if (!k.near) return
  // Fascia board under every edge of the overhang.
  for (let i = 0; i < roof.length; i++) {
    const a = roof[i],
      b = roof[(i + 1) % roof.length],
      [p, q, d] = cuts[0]
    const s = p * a[0] + q * a[1] - d,
      t = p * b[0] + q * b[1] - d,
      stops = s * t < 0 ? [0, s / (s - t), 1] : [0, 1]
    for (let j = 1; j < stops.length; j++) {
      const m: Point = [a[0] + (b[0] - a[0]) * stops[j - 1], a[1] + (b[1] - a[1]) * stops[j - 1]],
        n: Point = [a[0] + (b[0] - a[0]) * stops[j], a[1] + (b[1] - a[1]) * stops[j]]
      const h = height(m) + 0.07,
        H = height(n) + 0.07
      k.g.quad(at(...m, h - 0.24), at(...n, H - 0.24), at(...n, H), at(...m, h), r.trim ?? 0xe6e0d2)
    }
  }
}
const triangles = (p: Point[]) => ShapeUtils.triangulateShape(p.map(([x, z]) => new Vector2(x, z)), [])
