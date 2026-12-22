import {
  freewayDecks,
  freewayFloor,
  freewayGround,
  freewayKind,
  freewayStep,
  groundKinds,
  structures,
} from './freeway'
import { columns, fences, posts } from './freewayPlan'

// How bodies and bullets meet I-35: parapets, barriers, columns and retaining
// walls, each at its own level, so what stops a car on the deck does not stop
// a walker beneath it.

interface Upright {
  ax: number
  az: number
  bx: number
  bz: number
  ay: number
  by: number
  h: number
}
const size = 8
const key = (x: number, z: number) => Math.floor(x / size) * 4096 + Math.floor((z + 2048) / size)
const uprights = new Map<number, Upright[]>()
const pillars = new Map<number, typeof columns>()
const poles = new Map<number, typeof posts>()
function file<T>(map: Map<number, T[]>, x0: number, z0: number, x1: number, z1: number, item: T) {
  for (let x = Math.floor(x0 / size) * size; x <= x1; x += size)
    for (let z = Math.floor((z0 + 2048) / size) * size - 2048; z <= z1; z += size) {
      const k = key(x + 0.01, z + 0.01)
      if (!map.has(k)) map.set(k, [])
      map.get(k)!.push(item)
    }
}
const reach = 3.4 // the widest vehicle asks this far out
for (const f of fences)
  for (let i = 1; i < f.line.length; i++) {
    const [a, b] = [f.line[i - 1], f.line[i]]
    file(
      uprights,
      Math.min(a[0], b[0]) - reach,
      Math.min(a[2], b[2]) - reach,
      Math.max(a[0], b[0]) + reach,
      Math.max(a[2], b[2]) + reach,
      {
        ax: a[0],
        az: a[2],
        bx: b[0],
        bz: b[2],
        ay: a[1],
        by: b[1],
        h: f.height,
      }
    )
  }
for (const c of columns)
  file(pillars, c.x - reach - 1.5, c.z - reach - 1.5, c.x + reach + 1.5, c.z + reach + 1.5, c)
for (const p of posts) file(poles, p.x - reach, p.z - reach, p.x + reach, p.z + reach, p)

const inside = (x: number, z: number) => x > 90 && x < 1710 && z > -1550 && z < 3270

/** Whether a body of radius r standing at height y touches something upright. */
export function freewayBarrier(x: number, z: number, y: number, r: number) {
  if (!inside(x, z)) return false
  const k = key(x, z)
  for (const u of uprights.get(k) ?? []) {
    const dx = u.bx - u.ax,
      dz = u.bz - u.az
    const t = Math.min(1, Math.max(0, ((x - u.ax) * dx + (z - u.az) * dz) / (dx * dx + dz * dz || 1)))
    const foot = u.ay + (u.by - u.ay) * t
    // A leap clears it; a floor well below never meets it.
    if (y > foot + u.h - 0.06 || y < foot - 1.6) continue
    if (Math.hypot(x - u.ax - dx * t, z - u.az - dz * t) < r + 0.16) return true
  }
  for (const c of pillars.get(k) ?? []) {
    if (y > c.top + 1 || y < c.foot - 1) continue
    const u = (x - c.x) * c.dx + (z - c.z) * c.dz,
      v = (z - c.z) * c.dx - (x - c.x) * c.dz
    if (
      c.round
        ? Math.hypot(u, v) < c.w + r
        : Math.hypot(Math.max(0, Math.abs(u) - c.w), Math.max(0, Math.abs(v) - c.l)) < r
    )
      return true
  }
  for (const p of poles.get(k) ?? [])
    if (y > p.y - 1 && y < p.top && Math.hypot(x - p.x, z - p.z) < p.r + r) return true
  return false
}

/** On the ground sheet, and that ground is the face of a wall. */
const face = (x: number, z: number, y: number) => {
  const h = freewayGround(x, z, y)
  return h !== undefined && h === freewayFloor(x, z) && freewayKind(x, z) === groundKinds.wall
}

/**
 * Whether a body cannot go from where it is to x, z. Walls hold from below
 * and above; a barrier can be vaulted; an opening under a deck stays open.
 * leap: the body is off the ground, so it may drop where a walker may not.
 */
export function freewayStops(
  from: { x: number; y: number; z: number },
  x: number,
  z: number,
  r: number,
  leap = false
) {
  if (!inside(x, z)) return false
  const now = freewayGround(from.x, from.z, from.y),
    next = freewayGround(x, z, from.y)
  if (next === undefined && now === undefined) return false
  if (freewayBarrier(x, z, from.y, r) && !freewayBarrier(from.x, from.z, from.y, r)) return true
  if (now !== undefined && next !== undefined) {
    if (next - Math.max(now, from.y) > 0.5) return true
    if (!leap && now - next > 0.5) return true
  }
  // Look a body's half width ahead for the foot or the lip of a wall.
  const dx = x - from.x,
    dz = z - from.z,
    l = Math.hypot(dx, dz) || 1
  // Too steep to stand on: a wall the survey smeared, or a cut bank.
  const ahead = freewayGround(x + (dx / l) * 0.5, z + (dz / l) * 0.5, from.y + 0.6)
  const steep = now !== undefined && ahead !== undefined && ahead - now > (l + 0.5) * 0.95 + 0.14
  // A leap clears a kerb or a barrier but finds no foothold on a wall.
  if (leap && from.y > (now ?? from.y) + 0.72)
    return (
      next !== undefined &&
      (next > from.y + 0.1 || (next > (now ?? next) + 0.02 && (steep || face(x, z, from.y))))
    )
  if (steep) return true
  if (face(from.x, from.z, from.y)) return next !== undefined && now !== undefined && next > now + 0.02
  const arms = r > 1 ? [0, 0.7, -0.7, 1.4, -1.4] : [0]
  for (const a of arms) {
    const c = Math.cos(a),
      s = Math.sin(a),
      px = ((dx * c - dz * s) / l) * r,
      pz = ((dz * c + dx * s) / l) * r
    if (face(x + px, z + pz, from.y)) return true
  }
  return face(x, z, from.y)
}

/** Whether a straight line passes through a deck, a parapet or a column. */
export function freewayCrosses(
  a: { x: number; y: number; z: number },
  b: { x: number; y: number; z: number }
) {
  if (
    Math.max(a.x, b.x) < 90 ||
    Math.min(a.x, b.x) > 1710 ||
    Math.max(a.z, b.z) < -1550 ||
    Math.min(a.z, b.z) > 3270
  )
    return false
  const dx = b.x - a.x,
    dy = b.y - a.y,
    dz = b.z - a.z,
    flat = Math.hypot(dx, dz)
  for (const deck of structures) {
    const box = bounds.get(deck)!
    if (
      Math.max(a.x, b.x) < box[0] ||
      Math.min(a.x, b.x) > box[1] ||
      Math.max(a.z, b.z) < box[2] ||
      Math.min(a.z, b.z) > box[3]
    )
      continue
    if (Math.min(a.y, b.y) > box[5] || Math.max(a.y, b.y) < box[4]) continue
    const n = Math.max(1, Math.ceil(flat / 1.6))
    let side = 0
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        top = deck.top(a.x + dx * t, a.z + dz * t)
      if (top === undefined) {
        side = 0
        continue
      }
      const y = a.y + dy * t
      const now = y >= top ? 1 : y <= top - deck.depth ? -1 : 0
      if (!now || (side && now !== side)) return true
      side = now
    }
  }
  const seen = new Set<object>()
  const n = Math.max(1, Math.ceil(flat / 6))
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      k = key(a.x + dx * t, a.z + dz * t)
    for (const c of pillars.get(k) ?? []) {
      if (seen.has(c)) continue
      seen.add(c)
      // The line in the column's own frame against its box.
      const u0 = (a.x - c.x) * c.dx + (a.z - c.z) * c.dz,
        v0 = (a.z - c.z) * c.dx - (a.x - c.x) * c.dz,
        du = dx * c.dx + dz * c.dz,
        dv = dz * c.dx - dx * c.dz
      let t0 = 0,
        t1 = 1
      for (const [o, d, h] of [
        [u0, du, c.w],
        [v0, dv, c.l],
      ]) {
        if (Math.abs(d) < 1e-9) {
          if (Math.abs(o) > h) t1 = -1
          continue
        }
        const p = (-h - o) / d,
          q = (h - o) / d
        t0 = Math.max(t0, Math.min(p, q))
        t1 = Math.min(t1, Math.max(p, q))
      }
      if (t0 > t1) continue
      const y = a.y + dy * t0
      if (y > c.foot && y < c.top + 1.4) return true
    }
    for (const u of uprights.get(k) ?? []) {
      if (seen.has(u)) continue
      seen.add(u)
      const ex = u.bx - u.ax,
        ez = u.bz - u.az,
        d = dx * ez - dz * ex
      if (Math.abs(d) < 1e-9) continue
      const p = ((u.ax - a.x) * ez - (u.az - a.z) * ex) / d,
        q = ((u.ax - a.x) * dz - (u.az - a.z) * dx) / d
      if (p < 0 || p > 1 || q < 0 || q > 1) continue
      const y = a.y + dy * p,
        foot = u.ay + (u.by - u.ay) * q
      if (y > foot - 0.3 && y < foot + u.h) return true
    }
  }
  return false
}
const bounds = new Map(
  structures.map((d) => {
    const lo = Math.min(...d.y) - d.depth,
      hi = Math.max(...d.y)
    return [d, [Math.min(...d.x), Math.max(...d.x), Math.min(...d.z), Math.max(...d.z), lo, hi]] as const
  })
)

/** A point inside a deck's slab. */
export function freewaySolid(x: number, y: number, z: number) {
  if (!inside(x, z)) return false
  return freewayDecks(x, z).some((d) => y < d.y && y > d.y - d.deck.depth)
}

/** Room for a body of radius r standing on this surface at y. */
export function freewayFits(x: number, z: number, y: number, r: number) {
  const h = freewayGround(x, z, y)
  if (h === undefined) return true
  if (freewayBarrier(x, z, h, r)) return false
  for (let i = 0; i < 8; i++) {
    const u = x + Math.cos((i * Math.PI) / 4) * r,
      v = z + Math.sin((i * Math.PI) / 4) * r,
      e = freewayGround(u, v, h)
    if (e === undefined) continue
    if (Math.abs(e - h) > 0.25 + r * 0.42 || face(u, v, h)) return false
  }
  return !face(x, z, h)
}
/** The nearest place to stand on the level at y, in a fixed order. */
export function freewaySpot(
  x: number,
  z: number,
  y: number,
  r: number,
  open: (x: number, z: number) => boolean
) {
  for (let i = 0; i < 700; i++) {
    const a = i * 2.399963,
      d = Math.sqrt(i) * 1.1,
      u = x + Math.cos(a) * d,
      v = z + Math.sin(a) * d
    const h = freewayGround(u, v, y + d * 0.1)
    if (h === undefined || Math.abs(h - y) > 0.6 + d * 0.32 || !open(u, v) || !freewayFits(u, v, h, r))
      continue
    return { x: u, y: h, z: v }
  }
}
export { freewayStep }
