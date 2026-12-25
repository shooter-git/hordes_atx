import { ShapeUtils, Vector2 } from 'three'
import type { Point } from './world'
import type { Ground } from './lavacaDetails'
import type { Batch, V } from './mesh'
import type { Model } from './uptownModels'
import { wall, type Face } from './frontage'
import { lettering } from './rioLetters'
import { edgeFace, facing, ledge, openings, pane, post, skin, tint, type Look, type Stage } from './uptownKit'
import { pieces, upto, type Bank, type Slab, type Wall } from './stadiumKit'
import {
  alongE, alongW, annex, backs, banks, bowl, brow, corner, drum, entry, facade, field, goals, lamps, lanterns, level, lifts, low, mouths, onField, onFront, passages, pierAt, piers, porch,
  ring, roofS, rounds, screens, screenS, south, southEnd, squares, stacks, tunnel, wing, yard,
} from './stadiumPlan'

// Memorial Stadium: rows, aisles, floors, stairs and rails from the plan that
// is walked on, and round them its towers and buildings, from open photographs
// of 2025 and 2026: docs/stadium.md.
type Work = (g: Batch, ground: Ground, near: boolean, bare: Ground) => void
type File = (x: number, z: number, work: Work) => void

const concrete = 0x9d978c,
  front = 0x857f74,
  metal = 0xb2b6b8,
  orange = 0xa8481c,
  rust = 0x8a4326,
  brown = 0x6f4a34,
  grey = 0x7f8486,
  cream = 0xcabd9d,
  white = 0xcbc7bc,
  brick = 0xa37a5e,
  lime = 0xcfc4ac,
  dark = 0x20282c
const chance = (k: number) => {
  const n = Math.imul(k ^ (k >>> 13), 0x5bd1e995)
  return ((n ^ (n >>> 15)) >>> 0) / 2 ** 32
}
const middle = (p: ArrayLike<number>[], k: number) => Array.from(p).reduce((s, v) => s + v[k], 0) / p.length

// ---- Rows ------------------------------------------------------------------------------------
type Band = { bank: Bank; aisles: number[]; colour?: (t: number, d: number) => number | undefined }
/** Aisles at the tunnels and half way between them. */
function aislesAt(ts: number[], first: number, last: number) {
  const s = [...ts].sort((a, b) => a - b),
    out: number[] = []
  s.forEach((t, i) => {
    out.push(t)
    if (i + 1 < s.length) out.push((t + s[i + 1]) / 2)
  })
  if (s[0] - first > (s[1] - s[0]) * 0.8) out.push((s[0] + first) / 2)
  if (last - s[s.length - 1] > (s[1] - s[0]) * 0.8) out.push((s[s.length - 1] + last) / 2)
  return out.sort((a, b) => a - b)
}
const centres = (...of: Bank[]) => mouths.filter((m) => of.includes(m.bank)).map((m) => (m.t[0] + m.t[1]) / 2)
const between = (t: number, a: number, b: number) => t > Math.min(a, b) && t < Math.max(a, b)
function bands(): Band[] {
  const { front: f, rake, corner: c, side, tier, rail, deck, wing: w, south: s } = banks,
    lower = aislesAt(centres(rake), 0.1, corner.end - 0.1),
    upper = aislesAt(centres(deck), 4, corner.end),
    club = aislesAt(centres(tier), 3.3, corner.e),
    high = aislesAt([...centres(side), alongE(110)], corner.e, corner.end),
    west = aislesAt(centres(w), 0, 7),
    foot = [0.55, 1.35, 2.1, 2.9, 3.55, 4.45, 5.1, 5.9, 6.65, 7.45]
  // Chairs with backs where members sit: grey in the middle of the west side, orange blocks in the east.
  const members = (t: number, d: number) => (between(t, alongW(33), alongW(92)) ? grey : t > corner.e && d < 14 && between(t, alongE(62), alongE(78)) ? rust : undefined)
  return [
    { bank: f, aisles: lower, colour: members },
    { bank: rake, aisles: lower, colour: members },
    { bank: c, aisles: lower },
    { bank: side, aisles: high, colour: (t) => (between(t, alongE(28), alongE(94)) ? rust : undefined) },
    { bank: tier, aisles: club },
    { bank: rail, aisles: upper },
    { bank: deck, aisles: upper },
    { bank: w, aisles: west },
    { bank: s, aisles: foot },
  ]
}
const reachOf = ({ from, to }: Bank, d: number) => [upto(from, d), upto(to, d)]
/** One stretch of a stand, no longer than a good stone's throw, so that every cell draws its own. */
function stand(file: File, { bank, aisles, colour }: Band) {
  const { track, d: D, rows, holes } = bank,
    m = (D[0] + D[1]) / 2,
    [first, last] = [Math.min(...D.map((d) => reachOf(bank, d)[0])), Math.max(...D.map((d) => reachOf(bank, d)[1]))]
  const cuts = [first]
  for (let i = Math.floor(first); i < last; i++) {
    const [a, b] = [Math.max(first, i), Math.min(last, i + 1)],
      l = Math.hypot(...([0, 1] as const).map((k) => track.at(a, m, i < 0 ? 0 : track.sector(i))[k] - track.at(b, m, track.sector(i))[k])),
      n = Math.max(1, Math.round(l / 34))
    for (let k = 1; k <= n; k++) cuts.push(a + ((b - a) * k) / n)
  }
  for (let k = 1; k < cuts.length; k++) {
    const [t0, t1] = [cuts[k - 1], cuts[k]]
    if (t1 - t0 < 1e-6) continue
    const i = track.sector((t0 + t1) / 2),
      [x, z] = track.at((t0 + t1) / 2, m, i),
      from = (d: number) => Math.max(t0, reachOf(bank, d)[0]),
      to = (d: number) => Math.min(t1, reachOf(bank, d)[1])
    const at = (t: number, d: number, y: number): V => {
      const [a, b] = track.at(t, d, i)
      return [a, y, b]
    }
    const seat = (t: number, d: number) => (bank.look === 'chair' ? rust : bank.look === 'club' ? brown : colour?.(t, d))
    file(x, z, (g, _, near) => {
      if (!near) {
        const n = Math.max(1, Math.round(rows / 9))
        for (let r = 0; r < n; r++) {
          const d: Point = [D[0] + ((D[1] - D[0]) * r) / n, D[0] + ((D[1] - D[0]) * (r + 1)) / n]
          if (to(d[0]) - from(d[0]) < 1e-6 && to(d[1]) - from(d[1]) < 1e-6) continue
          const c = seat((t0 + t1) / 2, (d[0] + d[1]) / 2) ?? 0xa3a5a3
          for (const v of pieces({ ...bank, from, to, d, y: [level(bank, d[0]), level(bank, d[1])] })) g.quad(v[0], v[1], v[2], v[3], tint(c, r % 2 ? 1.04 : 0.97))
        }
        return
      }
      const deepRow = (D[1] - D[0]) / rows,
        wide = Math.hypot(at(t0, m, 0)[0] - at(t1, m, 0)[0], at(t0, m, 0)[2] - at(t1, m, 0)[2]) / (t1 - t0),
        // On the west deck d is a share of the whole; everywhere else it is in metres.
        metre = track === ring ? 1 : 1 / Math.hypot(at(t0, 1, 0)[0] - at(t0, 0, 0)[0], at(t0, 1, 0)[2] - at(t0, 0, 0)[2])
      let was = level(bank, D[0])
      for (let r = 0; r < rows; r++) {
        const a = D[0] + deepRow * r,
          b = a + deepRow,
          c = (a + b) / 2,
          y = level(bank, c),
          open = holes.filter((h) => h.d[0] < c && h.d[1] > c).map((h) => h.t).sort((p, q) => p[0] - q[0])
        let t = from(c)
        const runs: Point[] = []
        for (const [p, q] of [...open, [to(c), to(c)]]) {
          if (Math.min(p, to(c)) > t + 1e-6) runs.push([t, Math.min(p, to(c))])
          t = Math.max(t, q)
        }
        for (const [p, q] of runs) {
          g.quad(at(p, a, was), at(q, a, was), at(q, a, y), at(p, a, y), front)
          g.quad(at(p, a, y), at(q, a, y), at(q, b, y), at(p, b, y), concrete)
          // Benches, or seats with a back, from aisle to aisle.
          let s = p + 0.12 / wide
          const gaps = aisles.filter((v) => v > p - 1 && v < q + 1).map((v): Point => [v - 0.62 / wide, v + 0.62 / wide])
          for (const [e, n] of [...gaps, [q - 0.12 / wide, q] as Point]) {
            const E = Math.min(e, q)
            if (E - s > 0.7 / wide) {
              const c0 = seat((s + E) / 2, c),
                d0 = b - 0.4 * metre
              g.quad(at(s, d0, y + 0.3), at(E, d0, y + 0.3), at(E, d0 + 0.3 * metre, y + 0.43), at(s, d0 + 0.3 * metre, y + 0.43), c0 ?? metal)
              const back = (a: number, b: number, k: number) => g.quad(at(a, d0 + 0.31 * metre, y + 0.44), at(b, d0 + 0.31 * metre, y + 0.44), at(b, d0 + 0.38 * metre, y + 0.83), at(a, d0 + 0.38 * metre, y + 0.83), k)
              if (c0) back(s, E, tint(c0, 0.9))
              // Hired chair backs, here and there along the benches.
              else
                for (let a = s, k = 0; a < E; k++) {
                  const n = chance(r * 911 + k * 37 + Math.round(p * 5077) + bank.rows * 13),
                    w = (0.9 + (n * 97) % 2.6) / wide
                  if (n < 0.2) back(a, Math.min(E, a + w), tint(rust, 0.92))
                  a += w + 1.6 / wide
                }
            }
            s = Math.max(s, n)
          }
          // The steps of an aisle are half as high as a row, where a row is high.
          const h = level(bank, c + deepRow) - y
          if (h > 0.3)
            for (const v of aisles) {
              if (v < p || v > q || v < t0 || v >= t1) continue
              const [l, u] = [Math.max(p, v - 0.55 / wide), Math.min(q, v + 0.55 / wide)]
              g.quad(at(l, c, y), at(u, c, y), at(u, c, y + h / 2), at(l, c, y + h / 2), 0x77716a)
              g.quad(at(l, c, y + h / 2), at(u, c, y + h / 2), at(u, b, y + h / 2), at(l, b, y + h / 2), 0xa7a196)
            }
        }
        was = y
      }
    })
  }
}

// ---- Floors, stairs, walls and rails ---------------------------------------------------------
function sheet(g: Batch, v: V[], c: number) {
  if (v.length === 4) return g.quad(v[0], v[1], v[2], v[3], c)
  const k = g.pos.length / 3
  for (const [x, y, z] of v) g.vertex(x, y, z, c)
  for (const [a, b, d] of ShapeUtils.triangulateShape(v.map(([x, , z]) => new Vector2(x, z)), [])) g.idx.push(k + a, k + d, k + b)
}
function tread(g: Batch, v: V[]) {
  // From its lower edge to its upper one.
  let p = Math.abs(v[0][1] - v[1][1]) < 0.02 ? v : [v[1], v[2], v[3], v[0]]
  if (p[0][1] > p[2][1]) p = [p[2], p[3], p[0], p[1]]
  const rise = p[2][1] - p[0][1],
    n = Math.max(1, Math.round(rise / 0.17)),
    on = (a: V, b: V, t: number, y: number): V => [a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t]
  for (let i = 0; i < n; i++) {
    const [y, Y] = [p[0][1] + (rise * i) / n, p[0][1] + (rise * (i + 1)) / n],
      [t, T] = [i / n, (i + 1) / n]
    g.quad(on(p[0], p[3], t, y), on(p[1], p[2], t, y), on(p[1], p[2], t, Y), on(p[0], p[3], t, Y), 0x7d776d)
    g.quad(on(p[0], p[3], t, Y), on(p[1], p[2], t, Y), on(p[1], p[2], T, Y), on(p[0], p[3], T, Y), 0xa29c91)
  }
}
const seats = new Set(['bench', 'chair', 'club'])
function floorOf(file: File, s: Slab) {
  if (s.look === 'turf') return
  file(middle(s.p, 0), middle(s.p, 1), (g, _, near) => {
    if (near && s.look === 'stair') tread(g, s.v)
    else sheet(g, s.v, s.look === 'ramp' ? 0x99938a : concrete)
    // The thickness of a floor in the air, seen from below.
    if (near && Math.min(...s.v.map((v) => v[1])) > low + 1.5) sheet(g, s.v.map(([x, y, z]): V => [x, y - (s.look === 'floor' ? 0.55 : 0.3), z]).reverse(), 0x7f7a70)
  })
}
const faces: Record<string, [number, 'concrete' | 'brick' | 'stone' | 'plain']> = { concrete: [0xb0a692, 'concrete'], brick: [brick, 'brick'], pad: [orange, 'plain'], white: [white, 'plain'], glass: [dark, 'plain'], stone: [lime, 'stone'], steel: [0x8d969a, 'plain'] }
/** An upright whose edges may slope. */
function panel(g: Batch, f: Face, lo: Point, hi: Point, c: number, clad: string, d: number) {
  const L = f.length
  g.quad(f.at(0, lo[0], d), f.at(L, lo[1], d), f.at(L, hi[1], d), f.at(0, hi[0], d), c)
  if (clad === 'concrete') g.uv.splice(-8, 8, 11000, lo[0], 11000 + L, lo[1], 11000 + L, hi[1], 11000, hi[0])
}
function wallOf(file: File, w: Wall) {
  const { a, b, lo, hi } = w
  if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05 || (w.skin === 'none' && !w.rail)) return
  file((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (g, _, near) => {
    const f = wall(g, a, b, 0),
      L = f.length
    if (w.rail) {
      if (!near) return
      const bar = (h: number, t: number) => {
        const [y, Y] = [lo[0] + h, lo[1] + h]
        g.quad(f.at(0, y, 0), f.at(L, Y, 0), f.at(L, Y + t, 0), f.at(0, y + t, 0), orange)
      }
      bar(1.0, 0.07)
      bar(0.12, 0.05)
      const n = Math.max(1, Math.round(L / 1.9)),
        bars = Math.max(1, Math.round(L / 0.38))
      for (let i = 0; i <= bars; i++) {
        const t = Math.min(L - 0.02, Math.max(0.02, (L * i) / bars)),
          y = lo[0] + ((lo[1] - lo[0]) * t) / L,
          h = i % Math.max(1, Math.round(bars / n)) ? 0.014 : 0.032
        g.quad(f.at(t - h, y, 0), f.at(t + h, y, 0), f.at(t + h, y + 1.04, 0), f.at(t - h, y + 1.04, 0), orange)
      }
      g.quad(f.at(0, lo[0] + 1.07, -0.04), f.at(L, lo[1] + 1.07, -0.04), f.at(L, lo[1] + 1.07, 0.04), f.at(0, lo[0] + 1.07, 0.04), orange)
      return
    }
    const [c, clad] = faces[w.skin],
      coping = w.skin === 'pad' ? cream : tint(c, 1.04)
    if (!near) return panel(g, f, lo, hi, c, clad, 0)
    const t = w.skin === 'glass' ? 0.04 : 0.11
    panel(g, f, lo, hi, c, clad, t)
    panel(g, f, lo, hi, tint(c, 0.94), clad, -t)
    g.quad(f.at(0, hi[0], -t), f.at(L, hi[1], -t), f.at(L, hi[1], t), f.at(0, hi[0], t), coping)
    for (const [k, y, Y] of [[0, lo[0], hi[0]], [L, lo[1], hi[1]]]) g.quad(f.at(k, y, -t), f.at(k, y, t), f.at(k, Y, t), f.at(k, Y, -t), tint(c, 0.9))
    if (w.skin === 'glass') for (let k = 1.6; k < L - 0.5; k += 1.6) for (const s of [-1, 1]) g.quad(f.at(k - 0.04, lo[0], s * 0.07), f.at(k + 0.04, lo[0], s * 0.07), f.at(k + 0.04, hi[0], s * 0.07), f.at(k - 0.04, hi[0], s * 0.07), 0xa9a79e)
  })
}
function pierOf(file: File, { p, lo, hi, skin: k }: (typeof piers)[number]) {
  const x = middle(p, 0),
    z = middle(p, 1)
  file(x, z, (g, _, near, bare) => {
    const y = Math.max(lo, bare(x, z) - 0.6),
      [c, clad] = faces[k],
      r = facing(p)
    r.forEach((_, i) => {
      const f = edgeFace(g, r, i),
        stone = k === 'brick' ? y + 4.8 : y
      if (stone > y) skin(f, 'stone', lime, 0, f.length, y, stone, 0.06)
      skin(f, clad, c, 0, f.length, stone, hi)
    })
    if (k === 'brick') g.cap(r, hi, lime)
  })
}

// ---- Fronts ----------------------------------------------------------------------------------
const blue = 0x2c4a78,
  bronze = 0x4b3b2e,
  steel = 0x7f8d99
/** Glass in a grid of bars. */
function curtain(f: Face, near: boolean, t: number, T: number, y: number, Y: number, d: number, wide = 1.5, tall = 1.5, key = 4600) {
  pane(f, blue, t, T, y, Y, d, Math.max(1, Math.round((T - t) / wide)), 0, key)
  if (!near) return
  const rows = Math.max(1, Math.round((Y - y) / tall)),
    cols = Math.max(1, Math.round((T - t) / wide))
  for (let i = 0; i <= rows; i++) skin(f, 'plain', steel, t, T, y + ((Y - y) * i) / rows - 0.05, y + ((Y - y) * i) / rows + 0.05, d + 0.05)
  for (let i = 0; i <= cols; i++) skin(f, 'plain', steel, t + ((T - t) * i) / cols - 0.05, t + ((T - t) * i) / cols + 0.05, y, Y, d + 0.05)
}
/** A band from pier to pier, with its underside and its top. */
function beam(f: Face, clad: 'brick' | 'stone' | 'concrete', c: number, t: number, T: number, y: number, Y: number, d: number, D: number) {
  const { g, at } = f
  skin(f, clad, c, t, T, y, Y, d)
  skin(f, clad, tint(c, 0.85), t, T, y, Y, D)
  g.quad(at(t, Y, d), at(T, Y, d), at(T, Y, D), at(t, Y, D), tint(c, 1.05))
  g.quad(at(t, y, D), at(T, y, D), at(T, y, d), at(t, y, d), tint(c, 0.6))
}
/** What hangs between the brick piers; the piers themselves are among the columns. */
function screenOf(file: File, f: (typeof screens)[number]) {
  const at = pierAt(f),
    east = f.name.startsWith('REESE'),
    L = at[at.length - 1] + f.wide / 2
  for (let i = 0; i < f.bays; i++) {
    const [t, T] = [at[i] + f.wide / 2, at[i + 1] - f.wide / 2],
      [x, z] = onFront(f, (t + T) / 2, 0)
    file(x, z, (g, _, near) => {
      const w = wall(g, f.a, f.b, 0),
        back = -f.deep + 0.2
      if (east) {
        // Gates below, a band with the name, tall glass, and the slot under the deck.
        beam(w, 'stone', lime, t, T, 47.1, 47.4, 0.05, back)
        beam(w, 'brick', brick, t, T, 47.4, 50.4, -0.12, back)
        beam(w, 'stone', lime, t, T, 50.4, 50.75, 0.05, back)
        curtain(w, near, t, T, 50.75, 56.2, back + 0.3, 1.6, 1.1)
        beam(w, 'stone', lime, t, T, 56.2, 57.8, -0.12, back)
        beam(w, 'concrete', 0xb5ac99, t, T, 59.6, 61.4, -0.12, back)
        if (near) for (let k = t + 0.8; k < T; k += 1.2) w.box(0xb5ac99, k, 58.7, -0.6, 0.25, 1.9, 0.4)
      } else {
        const y = f.foot + 24.6
        beam(w, 'brick', brick, t, T, y, y + 3.1, -0.12, back)
        beam(w, 'stone', lime, t, T, y - 0.3, y, 0.02, back)
        beam(w, 'concrete', 0xb5ac99, t, T, f.hi - 1.3, f.hi - 0.1, -0.12, back)
      }
    })
  }
  if (f.name)
    file(...onFront(f, L / 2, 0), (g, _, near) => {
      const w = wall(g, f.a, f.b, 0)
      if (near) lettering(w, f.name, east ? L - 22 : L / 2, east ? 48.3 : f.foot + 25.6, 0.01, east ? 0.85 : 0.98, bronze, undefined, 0.9)
    })
}

// ---- The grass -------------------------------------------------------------------------------
const yd = 0.9144,
  half = 24.38,
  border = 1.83
/** Letters painted flat, their feet towards `down`. */
function words(g: Batch, word: string, u: number, v: number, down: 1 | -1, size: number, narrow: number, lift: number, c: number, weight: number) {
  const f = { at: (t: number, h: number, d: number): V => [...lay(u + down * h, v + down * t * narrow, lift + d)] as V, g } as unknown as Face
  lettering(f, word, 0, 0, 0, size, c, undefined, weight)
}
function lay(u: number, v: number, lift: number): V {
  const [x, z] = onField(u, v)
  return [x, field + lift, z]
}
function grass(g: Batch, _: Ground, near: boolean) {
  const green = [0x3f5d45, 0x3c5942],
    paint = 0xa8a8a2,
    end = 50 * yd,
    rim = end + 10 * yd
  const box = (u: number, v: number, U: number, V: number, c: number, lift = 0.02) => g.quad(lay(u, v, lift), lay(u, V, lift), lay(U, V, lift), lay(U, v, lift), c)
  const outer = yard.slabs.find((s) => s.look === 'turf')!.p,
    R = rim + border,
    W = half + border
  g.cap(outer, field + 0.02, green[0], [[onField(-R, -W), onField(R, -W), onField(R, W), onField(-R, W)]])
  // Every five yards; the lines lie between the strips, so that nothing lies on anything.
  const line = near ? 0.06 : 0.16
  for (let i = 0; i < 20; i++) {
    const u = -end + i * 5 * yd,
      U = u + 5 * yd
    box(u + line, -half, U - line, half, green[(i >> 1) % 2])
    box(U - line, -half, U + line, half, paint)
  }
  box(-end - line, -half, -end + line, half, paint)
  for (const s of [-1, 1]) {
    const [a, b] = [s * (end + line), s * rim]
    box(Math.min(a, b), -half, Math.max(a, b), half, rust)
    box(Math.min(b, s * R), -W, Math.max(b, s * R), W, rust)
    // The band beside the field: white by the benches, burnt orange beyond.
    for (const k of [-1, 1]) {
      const [v, V] = k < 0 ? [-W, -half] : [half, W]
      box(Math.min(0, s * 25 * yd), v, Math.max(0, s * 25 * yd), V, paint)
      box(Math.min(s * 25 * yd, b), v, Math.max(s * 25 * yd, b), V, rust)
    }
  }
  const lift = near ? 0.035 : 0.2
  words(g, 'TEXAS', rim - 5 * yd, 0, 1, 7.4, 0.72, lift, 0xb4b4ae, 0.95)
  words(g, 'LONGHORNS', -rim + 5 * yd, 0, -1, 7.4, 0.68, lift, 0xb4b4ae, 0.95)
  if (!near) return
  for (const s of [-1, 1]) {
    // Outlines of the end zones, the marks a yard apart and the numbers.
    for (const k of [-1, 1]) box(Math.min(s * end, s * rim), k * half - 0.05, Math.max(s * end, s * rim), k * half + 0.05, paint, lift)
    box(s * rim - 0.05, -half, s * rim + 0.05, half, paint, lift)
  }
  for (let y = -49; y < 50; y++) if (y % 5) for (const v of [-half + 0.45, -6.1, 6.1, half - 0.45]) box(y * yd - 0.05, v - 0.3, y * yd + 0.05, v + 0.3, paint, lift)
  for (let y = -40; y <= 40; y += 10) for (const s of [-1, 1] as const) sideNumber(g, String(50 - Math.abs(y)), y * yd, s, lift, paint)
}
/** A yard number, read from the side line it is near. */
function sideNumber(g: Batch, word: string, u: number, side: 1 | -1, lift: number, c: number) {
  const f = { at: (t: number, h: number, d: number): V => lay(u + side * t, side * (half - 7.3) - side * h, lift + d), g } as unknown as Face
  lettering(f, word, 0, 0, 0, 1.9, c, undefined, 0.8)
}
function goal(g: Batch, [x, z]: Point, near: boolean) {
  const yellow = 0xc9b23a,
    s = Math.sign(-994.6 - z),
    n = near ? 10 : 5
  g.cyl(orange, x, field + 0.95, z, 0.24, 1.9, 0, 0, n)
  g.cyl(yellow, x, field + 1.6, z, 0.08, 3.2, 0, 0, n)
  const U: Point = [0.0819 * -s, -0.9966 * -s],
    bar: Point = [x - U[0] * -2.1, z - U[1] * -2.1]
  g.box(yellow, (x + bar[0]) / 2, field + 3.1, (z + bar[1]) / 2, 0.14, 0.14, 2.1, 0.082)
  g.box(yellow, ...([bar[0], field + 3.1, bar[1]] as V), 5.64, 0.15, 0.15, -0.082)
  for (const k of [-1, 1]) g.cyl(yellow, bar[0] + k * 2.82 * 0.9966, field + 8, bar[1] + k * 2.82 * 0.0819, 0.055, 9.9, 0, 0, n)
}

export function stadiumWorks(file: File) {
  for (const b of bands()) stand(file, b)
  for (const s of yard.slabs) if (!seats.has(s.look)) floorOf(file, s)
  for (const w of yard.walls) wallOf(file, w)
  for (const p of piers) pierOf(file, p)
  for (const f of screens) screenOf(file, f)
  file(718, -995, (g, ground, near) => {
    grass(g, ground, near)
    for (const p of goals) goal(g, p, near)
  })
  // The bank of floodlights along the back of the west deck.
  backs.forEach((b, i) => {
    const a = backs[Math.max(0, i - 1)]
    file((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (g, _, near) => {
      const f = i ? wall(g, a, b, 0) : undefined
      if (!f) return
      for (let t = 0.6; t < f.length; t += f.length / 2 - 0.1) g.box(0x8e9493, ...f.at(t, 87.5, 0.3), 0.35, 14, 0.35)
      for (const y of [lamps.low + 0.4, lamps.low + 2.3, lamps.high - 0.4]) {
        f.box(0x868c8b, f.length / 2, y, 0.25, f.length, 0.16, 0.16)
        if (!near) f.box(0x565c5d, f.length / 2, y, 0.6, f.length, 0.7, 0.3)
        else for (let t = 0.7; t < f.length; t += 1.3) f.box(0x565c5d, t, y, 0.6, 0.85, 0.8, 0.45, 0.35)
      }
    })
  })
}

// ---- Towers, halls and offices ----------------------------------------------------------------
const tan: Look = { clad: 'brick', paint: brick, trim: lime, pitch: 3.6, floor: 4.4, w: 0.42, h: 0.5, sill: 0.25, deep: 0.3, panes: 2, transom: true, glass: 0x26333b, roof: 0x8f8a80, parapet: 0.9 }
const glazed: Look = { clad: 'concrete', paint: 0xb9b3a4, trim: white, ribbon: true, pitch: 3.1, floor: 4.1, h: 0.68, sill: 0.12, deep: 0.35, panes: 2, glass: 0x2a383f }
const precast: Look = { clad: 'concrete', paint: 0xc6b8a2, trim: lime, pitch: 5.4, floor: 4.8, w: 0.36, h: 0.36, sill: 0.3, deep: 0.25, panes: 2, glass: 0x2d3a41 }
const block = (id: string) => yard.blocks.find((b) => b.id === `dkr-${id}`)!
/** A box of walls between two levels. One that stands on the ground has a foot of stone from its street up, and goes on below it. */
function hall(s: Stage, p: Point[], look: Look, lo: number, hi: number, base = 0) {
  const r = facing(p)
  r.forEach((_, i) => {
    const f = edgeFace(s.g, r, i),
      L = f.length
    if (L < 0.05) return
    if (base) skin(f, 'stone', lime, 0, L, lo - 5, lo + base)
    if (L < 2.2) skin(f, look.clad, look.paint, 0, L, lo + base, hi)
    else {
      openings(s, f, look, lo + base, hi - 0.9, (s.seed + i * 31) % 4000, 0.6)
      skin(f, 'stone', look.trim, 0, L, hi - 0.9, hi)
      if (s.near) ledge(f, look.trim, -0.1, L + 0.1, hi - 0.35, hi, 0.14)
    }
  })
  s.g.cap(r, hi - 0.02, look.roof ?? 0x938d82)
  if (!base) s.g.cap([...r].reverse(), lo, 0x6f6a61)
}
function round(s: Stage, at: Point, r: number, n: number, y: number, Y: number, c: number, clad: 'brick' | 'stone' | 'concrete' | 'plain', open?: (i: number) => boolean) {
  for (let i = 0; i < n; i++) {
    if (open?.(i)) continue
    const p = (k: number): Point => [at[0] + r * Math.cos((k * 2 * Math.PI) / n), at[1] + r * Math.sin((k * 2 * Math.PI) / n)],
      f = wall(s.g, p(i + 1), p(i), 0)
    skin(f, clad, c, 0, f.length, y, Y)
  }
}
const disc = (at: Point, r: number, n = 24): Point[] => Array.from({ length: n }, (_, i) => [at[0] + r * Math.cos((i * 2 * Math.PI) / n), at[1] + r * Math.sin((i * 2 * Math.PI) / n)])

/** A round or eight-sided tower of brick with little square windows, and a lantern of glass under a flat brim. */
function tower(s: Stage, at: Point, r: number, n: number, foot: number, eave: number, top: number, open?: (i: number) => boolean) {
  const { g, near } = s,
    turn = n === 8 ? 0.5 : 0,
    spot = (R: number, k: number): Point => [at[0] + R * Math.cos(((k + turn) * 2 * Math.PI) / n), at[1] + R * Math.sin(((k + turn) * 2 * Math.PI) / n)]
  for (let i = 0; i < n; i++) {
    if (open?.(i)) continue
    const f = wall(g, spot(r, i + 1), spot(r, i), 0),
      L = f.length
    skin(f, 'stone', lime, 0, L, foot, foot + 5.6, 0.05)
    skin(f, 'brick', brick, 0, L, foot + 5.6, eave)
    if (!near) continue
    skin(f, 'stone', lime, 0, L, eave - 0.35, eave, 0.12)
    for (let y = foot + 9; i % 2 && y < eave - 3; y += 4.4)
      for (const h of [0, 1.15]) for (const k of [-1.35, -0.45, 0.45, 1.35]) if (L > 3.2) f.plate(0x1c2734, L / 2 + k, y + h, 0.015, 0.5, 0.5)
  }
  if (open) g.cap(disc(at, r).reverse(), eave - 0.1, 0x6f6a61)
  g.cap(Array.from({ length: n }, (_, i) => spot(r, i)), eave, 0xa39d90)
  const R = r - 0.9
  for (let i = 0; i < n; i++) {
    const f = wall(g, spot(R, i + 1), spot(R, i), 0),
      L = f.length,
      w = L * 0.17
    skin(f, 'brick', brick, 0, w, eave, top - 2.2)
    skin(f, 'brick', brick, L - w, L, eave, top - 2.2)
    curtain(f, near, w, L - w, eave + 0.4, top - 2.3, -0.12, 1.2, 1.3)
    skin(f, 'stone', lime, 0, L, top - 2.2, top - 0.9, 0.05)
  }
  round(s, at, r + 0.5, 24, top - 0.9, top, white, 'plain')
  g.cap(disc(at, r + 0.5).reverse(), top - 0.9, 0xaaa393)
  g.cap(disc(at, r + 0.5), top, 0xa39d90)
}
/** Brick with tall strips of glass, a pale sill at every floor. */
function strips(s: Stage, f: Face, y: number, Y: number, at: [number, number][], base = 5) {
  const L = f.length
  skin(f, 'stone', lime, 0, L, y - 5, y + base, 0.05)
  let t = 0
  for (const [a, b] of [...at, [L, L]]) {
    skin(f, 'brick', brick, t, a, y + base, Y)
    t = b
  }
  for (const [a, b] of at) {
    const n = Math.round((Y - y - base - 1.5) / 4.4),
      h = (Y - 1.5 - y - base) / n
    for (let k = 0; k < n; k++) {
      const v = y + base + k * h
      skin(f, 'stone', lime, a, b, v, v + 0.8, -0.15)
      curtain(f, s.near, a, b, v + 0.8, v + h, -0.3, 1.1, 1.2)
    }
    skin(f, 'brick', brick, a, b, Y - 1.5, Y)
    if (s.near) for (const e of [a, b]) f.g.quad(f.at(e, y + base, -0.3), f.at(e, y + base, 0), f.at(e, Y - 1.5, 0), f.at(e, Y - 1.5, -0.3), tint(brick, 0.8))
  }
  if (s.near) ledge(f, lime, -0.1, L + 0.1, Y - 0.5, Y, 0.14)
}
function horseshoe(s: Stage) {
  const { g, near } = s
  for (const p of squares) {
    const r = facing(p)
    r.forEach((_, i) => {
      const f = edgeFace(g, r, i),
        L = f.length
      strips(s, f, 31.8, 72, L > 11 ? [[L / 2 - 1.8, L / 2 + 1.8]] : [])
      // A banner in the school's colour on either side of the gate.
      if (near && L > 11 && f.at(0, 0, 1)[2] < f.at(0, 0, 0)[2] - 0.8) {
        f.plate(orange, L / 2 + (p === squares[0] ? -4.2 : 4.2), 45, 0.12, 2, 13)
        const v = { at: (t: number, h: number, d: number): V => f.at(L / 2 + (p === squares[0] ? -4.2 : 4.2) - h, 45 + t, 0.14 + d) as V, g } as unknown as Face
        lettering(v, 'TEXAS', 0, -0.55, 0, 2, white, undefined, 0.95)
      }
    })
    g.cap(r, 71.2, 0x55585a)
  }
  {
    // The east side's tower of lifts and clubs: three strips of windows in pairs.
    const r = facing(lifts)
    r.forEach((_, i) => {
      const f = edgeFace(g, r, i),
        L = f.length
      strips(s, f, 41, 66.2, L > 30 ? [0.2, 0.5, 0.8].map((k): [number, number] => [L * k - 2.6, L * k + 2.6]) : [])
      if (L > 30)
        for (const k of [0.2, 0.5, 0.8]) {
          skin(f, 'plain', steel, L * k - 0.25, L * k + 0.25, 46, 64.7, 0.1)
          curtain(f, near, L * k - 2.4, L * k + 2.4, 41, 44.2, 0.08, 1.2, 3.2)
          if (near) ledge(f, lime, L * k - 2.7, L * k + 2.7, 44.4, 44.9, 0.3)
        }
      if (near && L > 30)
        for (const k of [0.05, 0.35, 0.65, 0.95]) {
          f.box(lime, L * k, 63.4, 0.15, 2.4, 0.45, 0.3)
          f.box(lime, L * k, 62.4, 0.15, 0.45, 1.6, 0.3)
        }
    })
    g.cap(r, 65.4, 0x8f8a80)
  }
  // The drums the ramps turn in, open towards them.
  rounds.forEach(({ at, r, ramp }, k) => {
    const st = stacks.find((q) => q.id === ramp),
      foot = [29.4, 28, 36.5, 37.8, 37.4][k] - 1.2
    tower(s, at, r, 12, foot, drum - 9, drum, st && ((i) => {
      const a = ((i + 0.5) * 2 * Math.PI) / 12,
        q: Point = [at[0] + r * Math.cos(a) - st.at[0], at[1] + r * Math.sin(a) - st.at[1]]
      return q[0] * st.u[0] + q[1] * st.u[1] < st.half + st.tower && Math.abs(q[0] * st.n[0] + q[1] * st.n[1]) < st.lane * 2 + 0.4
    }))
  })
  hallway(s)
  street(s)
  for (const id of ['club-nw', 'club-n', 'club-e']) hall(s, block(id).p, glazed, block(id).lo, 62.2)
  hall(s, block('suites').p, { ...glazed, floor: 3.8, paint: 0xc3beb2 }, block('suites').lo, block('suites').hi)
  // The great raked frames that carry the west deck out over the lower seats.
  const { d: [d0, d1] } = banks.wing
  for (let i = 0; i < 7; i++)
    for (const f of near ? [0, 0.5] : [0]) {
      if (!i && !f) continue
      const t = i + f,
        a = wing.at(t, d0 + 0.02, i),
        b = wing.at(t, 0.44, i),
        y = (d: number) => level(banks.wing, d) - 0.45
      const face = wall(g, a, b, 0),
        L = face.length
      for (const k of near ? [-0.3, 0.3] : [0]) g.quad(face.at(0, y(d0 + 0.02) - 1, k), face.at(L, 57.4, k), face.at(L, y(0.44), k), face.at(0, y(d0 + 0.02), k), white)
      if (near) g.quad(face.at(0, y(d0 + 0.02) - 1, -0.3), face.at(0, y(d0 + 0.02) - 1, 0.3), face.at(L, 57.4, 0.3), face.at(L, 57.4, -0.3), tint(white, 0.7))
    }
  // Both raked ends of the deck: white, under a cream edge.
  for (const [t, i] of [[0, 0], [7, 6]] as const) {
    const [a, b] = [wing.at(t, 0, i), wing.at(t, d1, i)],
      face = wall(g, t ? b : a, t ? a : b, 0),
      L = face.length,
      e = (k: number) => (t ? 1 - k : k)
    const put = (k: number, K: number, y: number, Y: number, z: number, Z: number, c: number, o: number) => g.quad(face.at(L * e(k), y, o), face.at(L * e(K), Y, o), face.at(L * e(K), Z, o), face.at(L * e(k), z, o), c)
    put(0, 1, 56.4, 79.2, 58.3, 82, cream, 0.12)
    put(0.42, 1, 65.4, 65.4, 65.6, 79.3, white, 0.05)
    if (near) ledge(face, cream, L * Math.min(e(0), e(1)), L * Math.max(e(0), e(1)), 65, 65.4, 0.2)
  }
  for (let i = 0; i < 7; i++) {
    const f = wall(g, wing.at(i, 0, i), wing.at(i + 1, 0, i), 0)
    skin(f, 'plain', cream, 0, f.length, 56.2, 58.1, 0.1)
    skin(f, 'plain', cream, 0, f.length, 56.2, 58.1, -0.1)
    if (i) {
      const w = wall(g, wing.at(i, 1, i), wing.at(i + 1, 1, i), 0)
      skin(w, 'plain', tint(white, 0.95), 0, w.length, 79.6, 82.1, 0)
    }
  }
}

/** Between the square towers: glass from floor to roof far back, and three bays of it above, in front of two brick columns. */
function hallway({ g, near }: Stage) {
  const [a, b] = entry.glass,
    f = wall(g, b, a, 0),
    L = f.length,
    // Where the way for lorries comes out.
    [p, q] = tunnel.t.map((t) => ring.at(t, 72.5)).map(([x, z]) => Math.hypot(x - b[0], z - b[1])).sort((x, y) => x - y)
  for (const [t, T, y] of [[0, p, 29], [p, q, 36], [q, L, 29]]) curtain(f, near, t, T, y, 44.4, 0, 1.6, 1.8)
  skin(f, 'plain', 0xa9adb0, 0, L, 44.4, 46.4, 0.05)
  curtain(f, near, 0, L, 46.4, entry.soffit, 0, 1.6, 1.7)
  const [c, d] = entry.face,
    e = wall(g, d, c, 0),
    W = e.length
  curtain(e, near, 0, W, entry.soffit + 0.9, entry.top, 0.02, 1.7, 1.5)
  skin(e, 'plain', 0xb9bcbd, 0, W, entry.soffit, entry.soffit + 0.9, 0.06)
  g.cap([a, b, d, c], entry.soffit, 0x74777a)
}
/** The front on San Jacinto: tall fins of pale concrete, the bands of the ramps behind them at both ends and ribbed panels between. */
function street(s: Stage) {
  const { g, near, ground } = s,
    line = [porch[3], ...facade.slice(2)],
    far = [0]
  line.slice(1).forEach((p, i) => far.push(far[i] + Math.hypot(p[0] - line[i][0], p[1] - line[i][1])))
  const total = far[far.length - 1],
    on = (l: number): Point => {
      const past = far.findIndex((v) => v > l),
        i = past < 0 ? line.length - 2 : Math.max(0, past - 1),
        k = (l - far[i]) / (far[i + 1] - far[i])
      return [line[i][0] + (line[i + 1][0] - line[i][0]) * k, line[i][1] + (line[i + 1][1] - line[i][1]) * k]
    },
    bays = 19,
    pitch = total / bays,
    top = 64.9,
    pale = 0xd3caae,
    cast = 0xb9b4a4,
    gaps = passages.map((p) => p.map((v) => {
      const [x, z] = ring.at(alongW(v), 87)
      let best = 0
      for (let l = 0; l < total; l += 0.25) if (Math.hypot(on(l)[0] - x, on(l)[1] - z) < Math.hypot(on(best)[0] - x, on(best)[1] - z)) best = l
      return best
    }).sort((a, b) => a - b))
  for (let i = 0; i < bays; i++) {
    const [l, m] = [i * pitch, (i + 1) * pitch],
      f = wall(g, on(m), on(l), 0),
      L = f.length,
      foot = Math.min(ground(...on(l)), ground(...on(m))) - 1.2
    if (i < 4 || i > 15) {
      skin(f, 'plain', 0x1b1e20, 0, L, foot, top, -0.05)
      const n = 11,
        h = (top - 27.4) / n,
        along = (k: number) => (i < 4 ? i + 1 - k : i - 16 + (1 - k)) / 4
      for (let j = 0; j <= n; j++) {
        // Each turn falls half its height along the front.
        const y = (k: number) => Math.min(top - 1.7, 26.2 + j * h + along(k) * h * 0.5),
          [v, V] = [y(0), y(1)],
          [r, R] = j ? [v, V] : [foot, foot]
        g.quad(f.at(0, r, 0.5), f.at(L, R, 0.5), f.at(L, V + 1.7, 0.5), f.at(0, v + 1.7, 0.5), cast)
        g.uv.splice(-8, 8, 11000, r, 11000 + L, R, 11000 + L, V + 1.7, 11000, v + 1.7)
        g.quad(f.at(0, v + 1.7, 0.5), f.at(L, V + 1.7, 0.5), f.at(L, V + 1.7, -0.05), f.at(0, v + 1.7, -0.05), tint(cast, 1.06))
        if (j) g.quad(f.at(0, v, -0.05), f.at(L, V, -0.05), f.at(L, V, 0.5), f.at(0, v, 0.5), tint(cast, 0.55))
        if (near) g.quad(f.at(0, v + 1.05, 0.54), f.at(L, V + 1.05, 0.54), f.at(L, V + 1.17, 0.54), f.at(0, v + 1.17, 0.54), tint(cast, 0.72))
      }
    } else {
      const hole = gaps.map(([p, q]): [number, number] => [Math.max(0, m - q), Math.min(L, m - p)]).find(([p, q]) => q > p + 0.05)
      const low = (t: number, T: number) => {
        skin(f, 'concrete', cast, t, T, foot, 28.6)
        curtain(f, near, t, T, 28.6, 31.4, 0.02, 1.5, 2.8)
        skin(f, 'concrete', cast, t, T, 31.4, 40)
        // A roof of brown metal over the pavement.
        if (T - t > 2) {
          const [u, U, brown] = [t + 0.2, T - 0.2, 0x5a463a]
          g.quad(f.at(u, 31.2, 2), f.at(U, 31.2, 2), f.at(U, 32.5, 0.03), f.at(u, 32.5, 0.03), brown)
          if (near) {
            g.quad(f.at(u, 32.3, 0.03), f.at(U, 32.3, 0.03), f.at(U, 31, 2), f.at(u, 31, 2), 0x9a8b7c)
            g.quad(f.at(u, 30.92, 2), f.at(U, 30.92, 2), f.at(U, 31.22, 2), f.at(u, 31.22, 2), tint(brown, 1.25))
            for (const [k, turn] of [[u, 0], [U, 1]]) {
              const end = [f.at(k, 32.3, 0.03), f.at(k, 31, 2), f.at(k, 31.2, 2), f.at(k, 32.5, 0.03)]
              const [a, b, c, d] = turn ? end.reverse() : end
              g.quad(a, b, c, d, brown)
            }
          }
        }
      }
      if (hole) {
        if (hole[0] > 0.1) low(0, hole[0])
        if (hole[1] < L - 0.1) low(hole[1], L)
      } else low(0, L)
      skin(f, 'concrete', cast, 0, L, 40, 46.2)
      curtain(f, near, 0, L, 46.2, 48.8, -0.25, 1.4, 2.6)
      skin(f, 'concrete', cast, 0, L, 48.8, top)
      for (const [y, Y] of [[hole ? 40.6 : 33.6, 45.3], [50.6, 61.6]])
        if (near) for (let t = 1.5; t < L - 1.3; t += 0.85) post(f, 'plain', tint(cast, 1.06), t, t + 0.36, y, Y, 0.3)
        else skin(f, 'plain', tint(cast, 0.86), 1.4, L - 1.2, y, Y, 0.05)
    }
    if (near) ledge(f, pale, 0, L, top, top + 0.5, 0.55, -0.6)
  }
  for (let i = 0; i <= bays; i++) {
    const l = Math.min(total - 0.7, Math.max(0.7, i * pitch)),
      f = wall(g, on(Math.min(total, l + 0.65)), on(l - 0.65), 0),
      y = ground(...on(l)) - 1.2
    post(f, 'plain', pale, 0, f.length, y, 66.6, 1.25, -0.4)
    g.quad(f.at(0, 66.6, 1.25), f.at(f.length, 66.6, 1.25), f.at(f.length, 66.6, -0.4), f.at(0, 66.6, -0.4), pale)
  }
  // The other sides of the building, and its passages.
  for (const id of ['office-s', 'office-m', 'office-n', 'office-a', 'office-b', 'office-porch']) {
    const { p, lo, hi } = block(id),
      r = facing(p)
    r.forEach((_, i) => {
      const f = edgeFace(g, r, i),
        m = f.at(f.length / 2, 0, 0)
      let near = Infinity
      for (let l = 0; l < total; l += 1) near = Math.min(near, Math.hypot(on(l)[0] - m[0], on(l)[1] - m[2]))
      if (near > 2.2) skin(f, 'concrete', cast, 0, f.length, lo < 25 ? 25 : lo, hi)
    })
    g.cap(r, hi - 0.02, 0x938d82)
    if (lo > 30) g.cap([...r].reverse(), lo, 0x6f6a61)
  }
}

function closed(s: Stage) {
  const { g, near } = s
  hall(s, block('south-body').p, { ...tan, pitch: 6.4, floor: 5.4, w: 0.74, h: 0.6, sill: 0.2, deep: 0.5, panes: 4, roof: 0xa09a8d }, 31, roofS, 5)
  hall(s, block('south-gallery').p, { ...glazed, floor: 3.65 }, block('south-gallery').lo, block('south-gallery').hi)
  for (const id of ['south-wing-0', 'south-wing-1']) hall(s, block(id).p, { ...glazed, paint: white, floor: 3.8, roof: 0xa8a294 }, block(id).lo, block(id).hi)
  for (const id of ['press-w', 'press-e']) hall(s, block(id).p, { ...precast, paint: white, w: 0.5, pitch: 4 }, block(id).lo, block(id).hi)
  annex.forEach(({ p, y }, i) => hall(s, p, { ...tan, paint: i ? 0x9c7350 : brick, pitch: 5, floor: 5.2, w: 0.5, h: 0.4, roof: i === 1 ? 0x46604a : 0x6d3f33 }, 35, y, 3))
  lanterns.forEach((at, i) => tower(s, at, 7.4, 8, i ? 32 : 25, 56.4, 68.3))
  // The screen over the south end, dark now, on a burnt-orange back that rises to its middle.
  const total = brow.slice(1).reduce((l, p, i) => l + Math.hypot(p[0] - brow[i][0], p[1] - brow[i][1]), 0),
    crown = (l: number) => screenS.top - 5 * ((2 * l) / total - 1) ** 2
  let l = 0
  brow.slice(1).forEach((b, i) => {
    const a = brow[i],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      [y, Y] = [crown(l), crown(l + L)],
      // Seen from the grass its left end is in the east.
      f = wall(g, b, a, 0),
      d = -screenS.deep
    panel(g, f, [screenS.low, screenS.low], [Y, y], orange, 'plain', 0)
    panel(g, f, [screenS.low, screenS.low], [Y, y], tint(orange, 0.92), 'plain', d)
    g.quad(f.at(0, Y, d), f.at(L, y, d), f.at(L, y, 0), f.at(0, Y, 0), white)
    for (const [t, h] of [[0, Y], [L, y]]) if ((!i && t) || (i === brow.length - 2 && !t)) g.quad(f.at(t, screenS.low, d), f.at(t, screenS.low, 0), f.at(t, h, 0), f.at(t, h, d), orange)
    l += L
  })
  const [a, b] = [brow[1], brow[brow.length - 2]],
    f = wall(g, b, a, 0),
    c = f.length / 2 + 0.8,
    out = 2.6
  f.box(0x2c3032, c, 64, out - 0.75, 48.8, 13.4, 1.5)
  g.quad(f.at(c - 23.9, 57.9, out + 0.03), f.at(c + 23.9, 57.9, out + 0.03), f.at(c + 23.9, 70.1, out + 0.03), f.at(c - 23.9, 70.1, out + 0.03), 0x14181b)
  if (near) for (let t = c - 20.5; t < c + 23; t += 3.42) g.quad(f.at(t - 0.02, 57.9, out + 0.05), f.at(t + 0.02, 57.9, out + 0.05), f.at(t + 0.02, 70.1, out + 0.05), f.at(t - 0.02, 70.1, out + 0.05), 0x24292c)
  // The burnt-orange balcony over the seats.
  for (let i = 1; i < 7; i++) {
    const [p, q] = [south.at(i, 0.985, i), south.at(i + 1, 0.985, i)],
      e = wall(g, q, p, 0)
    g.quad(e.at(0, 45.15, 0), e.at(e.length, 45.15, 0), e.at(e.length, 46.3, -0.5), e.at(0, 46.3, -0.5), rust)
  }
}
export const stadiumModels: Record<string, Model> = { [bowl]: { exterior: horseshoe }, [southEnd]: { exterior: closed } }
