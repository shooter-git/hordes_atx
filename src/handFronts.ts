import type { Batch, V } from './mesh'
import type { Point } from './world'
import { wall, type Face } from './frontage'
import { flights, beside } from './frontSteps'
import { ledge, pane, reveal, skin, tint, type Clad, type Stage } from './uptownKit'

// Parts for buildings whose fronts are drawn one by one: a frame along the
// building, walls with openings where the photographs show them, and the few
// shapes the shared kit does not have. src/cityFronts.ts puts them together.

/** A building's own frame: u runs along it, v across, in metres from its middle. */
export type Frame = { g: Batch; turn: number; p: (u: number, v: number) => Point; wall: (u: number, v: number, U: number, V: number) => Face }
export function frame(g: Batch, x: number, z: number, turn: number): Frame {
  const c = Math.cos(turn),
    n = Math.sin(turn),
    p = (u: number, v: number): Point => [x + u * c - v * n, z + u * n + v * c]
  // A wall looks to the right of the way from its first end to its second.
  return { g, turn, p, wall: (u, v, U, V) => wall(g, p(u, v), p(U, V), 0) }
}
export type Side = 'n' | 'e' | 's' | 'w'
/** The four walls round a rectangle, each looking outwards; n is towards smaller v. */
export function around(f: Frame, [u, v, U, V]: number[], draw: (face: Face, side: Side) => void, skip = '') {
  if (!skip.includes('n')) draw(f.wall(U, v, u, v), 'n')
  if (!skip.includes('e')) draw(f.wall(U, V, U, v), 'e')
  if (!skip.includes('s')) draw(f.wall(u, V, U, V), 's')
  if (!skip.includes('w')) draw(f.wall(u, v, u, V), 'w')
}
export const rect = (f: Frame, [u, v, U, V]: number[]): Point[] => [f.p(u, v), f.p(u, V), f.p(U, V), f.p(U, v)]
/** A block that stands in the frame: middle, size along, height and size across. */
export const block = (f: Frame, c: number, u: number, v: number, y: number, Y: number, l: number, w: number) => {
  const [x, z] = f.p(u, v)
  f.g.box(c, x, (y + Y) / 2, z, l, Y - y, w, -f.turn)
}

export type Hole = {
  /** Middle, sill above the datum, width and height. */
  t: number
  y: number
  w: number
  h: number
  deep?: number
  /** Glass, or the paint of a solid leaf. */
  glass?: number
  solid?: number
  frame?: number
  /** Sashes across and up. */
  bars?: [number, number]
  /** A round or a pointed head inside the height. */
  head?: 'round' | 'point'
  /** Paint of a surround, and its width. */
  trim?: number
  band?: number
}
/** The curve of a head from its springing to its crown, for one side. */
const curve = (o: Hole, n: number): [number, number][] => {
  const r = o.w / 2
  return Array.from({ length: n + 1 }, (_, i) => {
    const k = i / n
    if (o.head === 'point') {
      const a = (k * Math.PI) / 3
      return [2 * r * Math.cos(a) - r, 2 * r * Math.sin(a)]
    }
    const a = (k * Math.PI) / 2
    return [r * Math.cos(a), r * Math.sin(a)]
  })
}
export const headRise = (o: Hole) => (o.head === 'point' ? o.w * 0.866 : o.head ? o.w / 2 : 0)

/** A wall between two heights with openings cut into it. */
export function punched(s: Stage, f: Face, clad: Clad, paint: number, y: number, Y: number, holes: Hole[] = [], a = 0, b = f.length) {
  const at = [...new Set([a, b, ...holes.flatMap((o) => [o.t - o.w / 2, o.t + o.w / 2])])].filter((t) => t >= a - 1e-6 && t <= b + 1e-6).sort((p, q) => p - q)
  for (let i = 1; i < at.length; i++) {
    const [t, T] = [at[i - 1], at[i]],
      m = (t + T) / 2
    let from = y
    for (const o of holes.filter((o) => Math.abs(m - o.t) < o.w / 2).sort((p, q) => p.y - q.y)) {
      skin(f, clad, paint, t, T, from, o.y)
      from = o.y + o.h
    }
    skin(f, clad, paint, t, T, from, Y)
  }
  holes.forEach((o, i) => opening(s, f, paint, o, 4600 + ((s.seed + i * 7) % 380)))
}
function opening(s: Stage, f: Face, paint: number, o: Hole, key: number) {
  const { g } = f,
    deep = s.near ? o.deep ?? 0.16 : 0.03,
    t = o.t - o.w / 2,
    T = o.t + o.w / 2,
    Y = o.y + o.h,
    rise = headRise(o)
  if (o.solid !== undefined) g.quad(f.at(t, o.y, -deep), f.at(T, o.y, -deep), f.at(T, Y, -deep), f.at(t, Y, -deep), o.solid)
  else pane(f, o.glass ?? 0x36444b, t, T, o.y, Y, -deep, o.bars?.[0] ?? 2, 1, key)
  if (rise) {
    const line = curve(o, s.near ? 6 : 3)
    for (const k of [-1, 1])
      for (let i = 1; i < line.length; i++) {
        const j = g.pos.length / 3
        for (const v of [f.at(o.t + k * (o.w / 2), Y, 0), f.at(o.t + k * line[i - 1][0], Y - rise + line[i - 1][1], 0), f.at(o.t + k * line[i][0], Y - rise + line[i][1], 0)]) g.vertex(...v, paint)
        g.idx.push(j, j + 1, j + 2)
      }
  }
  if (!s.near) return
  reveal(f, paint, t, T, o.y, Y, -deep)
  const c = o.frame ?? 0x3a3f41,
    bar = (l: number, r: number, lo: number, hi: number) => g.quad(f.at(l, lo, 0.03 - deep), f.at(r, lo, 0.03 - deep), f.at(r, hi, 0.03 - deep), f.at(l, hi, 0.03 - deep), c)
  if (o.bars) {
    const [m, n] = o.bars
    bar(t, t + 0.07, o.y, Y)
    bar(T - 0.07, T, o.y, Y)
    bar(t, T, o.y, o.y + 0.07)
    bar(t, T, Y - 0.07, Y)
    for (let i = 1; i < m; i++) bar(t + (o.w * i) / m - 0.03, t + (o.w * i) / m + 0.03, o.y, Y)
    for (let i = 1; i < n; i++) bar(t, T, o.y + (o.h * i) / n - 0.03, o.y + (o.h * i) / n + 0.03)
  }
  if (o.trim === undefined) return
  const w = o.band ?? 0.16,
    d = 0.05
  // The surround follows the head; under it stands a sill.
  for (const k of [-1, 1]) {
    const q = o.t + k * (o.w / 2 + w / 2)
    f.plate(o.trim, q, (o.y + Y - rise) / 2, d, w, Y - rise - o.y)
    if (rise) {
      const line = curve(o, 6)
      for (let i = 1; i < line.length; i++) {
        const [p, q] = [line[i - 1], line[i]],
          out = ([u, v]: [number, number]): [number, number] => {
            const l = Math.hypot(u, v) || 1
            return [u + (u / l) * w, v + (v / l) * w]
          },
          [P, Q] = [out(p), out(q)],
          spot = ([u, v]: [number, number]): V => f.at(o.t + k * u, Y - rise + v, d)
        g.quad(spot(p), spot(q), spot(Q), spot(P), o.trim)
      }
    }
  }
  if (!rise) f.plate(o.trim, o.t, Y + w / 2, d, o.w + 2 * w, w)
  if (o.solid === undefined) ledge(f, o.trim, t - w, T + w, o.y - 0.12, o.y, 0.1)
}
/** Openings of one kind, spread evenly between two places along a wall. */
export const row = (n: number, from: number, to: number, o: Omit<Hole, 't'>): Hole[] =>
  Array.from({ length: n }, (_, i) => ({ ...o, t: from + ((to - from) * (i + 0.5)) / n }))

/** Thin shadow lines across a wall: the seams of ribbed metal, or the joints of boards. */
export function lines(s: Stage, f: Face, c: number, y: number, Y: number, step: number, a = 0, b = f.length, upright = false) {
  if (!s.near) return
  if (upright) for (let t = a + step; t < b - 0.1; t += step) f.plate(c, t, (y + Y) / 2, 0.03, 0.05, Y - y)
  else for (let h = y + step; h < Y - 0.1; h += step) f.plate(c, (a + b) / 2, h, 0.03, b - a, 0.05)
}
/** A half-timbered gable: plaster between dark timbers, from the plate to the ridge. */
export function timbers(s: Stage, f: Face, c: number, bars: [number, number, number, number][], w = 0.2) {
  if (!s.near) return
  for (const [t, y, T, Y] of bars) {
    const l = Math.hypot(T - t, Y - y),
      a = ((T - t) / l) * (w / 2),
      b = ((Y - y) / l) * (w / 2)
    f.g.quad(f.at(t + b, y - a, 0.06), f.at(T + b, Y - a, 0.06), f.at(T - b, Y + a, 0.06), f.at(t - b, y + a, 0.06), c)
  }
}
/** The triangle of a gable above a wall. */
export function gable(f: Face, c: number, a: number, b: number, y: number, Y: number, d = 0) {
  const i = f.g.pos.length / 3
  for (const v of [f.at(a, y, d), f.at(b, y, d), f.at((a + b) / 2, Y, d)]) f.g.vertex(...v, c)
  f.g.idx.push(i, i + 1, i + 2)
}
/** The steps in front of a door that a player can climb, from src/frontSteps.ts, and a face along them for what stands beside. */
export function climb(s: Stage, id: keyof typeof flights, c: number, nose?: number) {
  const o = flights[id],
    p = (t: number): Point => [o.x + t * Math.sin(o.a), o.z - t * Math.cos(o.a)],
    f = wall(s.g, p(-o.half), p(o.half), 0),
    m = o.half
  // The landing and each step are boxes that reach into the ground.
  const low = o.top - o.count * o.rise - 0.5
  f.box(c, m, (o.top + low) / 2, o.land / 2, 2 * m, o.top - low, o.land)
  for (let i = 1; i <= o.count; i++) {
    const y = o.top - i * o.rise
    f.box(tint(c, i % 2 ? 0.95 : 1), m, (y + low) / 2, o.land + (i - 0.5) * o.run, 2 * m, y - low, o.run)
    if (nose && s.near) f.plate(nose, m, y - 0.025, o.land + i * o.run + 0.01, 2 * m, 0.05)
  }
  return { f, low, m, walls: beside[id] ?? [] }
}
/** An eight-sided plate, for emblems that stay blank. */
export function disc(f: Face, c: number, t: number, y: number, d: number, r: number, n = 8) {
  const i = f.g.pos.length / 3
  f.g.vertex(...f.at(t, y, d), c)
  for (let k = 0; k <= n; k++) {
    const a = ((k + 0.5) / n) * Math.PI * 2
    f.g.vertex(...f.at(t + r * Math.cos(a), y + r * Math.sin(a), d), c)
  }
  for (let k = 1; k <= n; k++) f.g.idx.push(i, i + k, i + k + 1)
}
/** A dome with its lantern or cross left to the caller. */
export function dome(g: Batch, c: number, x: number, y: number, z: number, r: number, h: number, near: boolean) {
  const n = near ? 14 : 8,
    m = near ? 6 : 3
  const at = (i: number, j: number): V => {
    const a = (i / n) * Math.PI * 2,
      b = (j / m) * (Math.PI / 2)
    return [x + r * Math.cos(b) * Math.cos(a), y + h * Math.sin(b), z + r * Math.cos(b) * Math.sin(a)]
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) g.quad(at(i + 1, j), at(i, j), at(i, j + 1), at(i + 1, j + 1), tint(c, 0.86 + 0.14 * ((j + 1) / m)))
}
