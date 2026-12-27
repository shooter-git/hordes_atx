import type { Ground } from './lavacaDetails'
import { wall } from './frontage'
import type { Batch, V } from './mesh'
import { chainLink } from './sports'
import { block, dice, legend, stow, tube } from './springsKit'
import { approach, canopy, centre, distant, type Frame, girders, holds, lake, lakeDeck, lakeEnds, lead, lines, overDeck, overLamar, pier, piers, road, roadDeck, roadEnds, roadGirder, roadPiers, siding, stair, toTrack } from './unionPlan'
import { byUnion, earth, pierRing } from './unionYard'
import { terraceBrush, terraceWork } from './terraceArt'
import { foldedWall } from './unionWall'
import { station } from './amtrak'
import type { Planting } from './trees'
import type { Point } from './world'
import { mottle, upright } from './worksArt'

// Draws the Union Pacific line from unionPlan.ts: docs/union-pacific.md. The
// great bridge itself stands with the others over the lake (src/bridges.ts);
// its rivets and ties, the track on the bank, the walls and the bridge over
// Barton Springs Road belong to the city's cells.
type Work = (g: Batch, ground: Ground, near: boolean, bare: Ground) => void
export type File = (x: number, z: number, work: Work) => void

const stone = 0x7d736a,
  tie = 0x54483f,
  /** North of the lake the ties are of concrete, dark between the rails. */
  cement = 0x8a867d,
  timber = 0x3c342e,
  iron = 0x6f6763,
  shine = 0xa9a7a4,
  steel = 0x5d453c,
  shade = 0x41332d,
  dark = 0x2b2522,
  lime = 0x9b8d74,
  cast = 0xa08e70,
  cope = 0xb3a486,
  zinc = 0x8f9694,
  half = 0.7175
const P = (f: Frame, s: number, d: number, y: number): V => {
  const [x, z] = f.at(s, d)
  return [x, y, z]
}
/** Upright along a bridge: seen from the west for way 1, from the east for -1. */
function side(g: Batch, f: Frame, s: number, S: number, d: number, lo: number, hi: number, c: number, way: number, k = 1) {
  const [a, b] = way > 0 ? [s, S] : [S, s]
  stow(g)
  g.quad(P(f, a, d, lo), P(f, b, d, lo), P(f, b, d, hi), P(f, a, d, hi), c, 1, 1, k)
}
/** Upright across a bridge: seen from the south for way 1, from the north for -1. */
function end(g: Batch, f: Frame, s: number, d: number, D: number, lo: number, hi: number, c: number, way: number, k = 1) {
  const [a, b] = way > 0 ? [D, d] : [d, D]
  stow(g)
  g.quad(P(f, s, a, lo), P(f, s, b, lo), P(f, s, b, hi), P(f, s, a, hi), c, 1, 1, k)
}
/** Level, seen from above or from below. */
function flat(g: Batch, f: Frame, s: number, S: number, d: number, D: number, y: number, c: number, up = true, k = 1, Y = y) {
  stow(g)
  const p = [P(f, s, d, y), P(f, s, D, y), P(f, S, D, Y), P(f, S, d, Y)]
  if (!up) p.reverse()
  g.quad(p[0], p[1], p[2], p[3], c, 1, 1, k)
}
/** A bar along or across a bridge. */
function bar(g: Batch, f: Frame, s: number, S: number, d: number, D: number, lo: number, hi: number, c: number, under = false) {
  side(g, f, s, S, D, lo, hi, c, 1, 0.9)
  side(g, f, s, S, d, lo, hi, c, -1, 0.9)
  end(g, f, S, d, D, lo, hi, c, 1, 0.85)
  end(g, f, s, d, D, lo, hi, c, -1, 0.85)
  flat(g, f, s, S, d, D, hi, c)
  if (under) flat(g, f, s, S, d, D, lo, c, false, 0.6)
}

// ---- The track ------------------------------------------------------------------------------------
type Rest = { x: number; z: number; y: number; u: number; w: number }
const beside = ({ x, z, u, w }: Rest, d: number, y: number): V => [x - w * d, y, z + u * d]
type Spot = readonly number[]
/** The places along a line with the way it runs at each: at its ends too, where another goes on before or after it. */
function rests(p: readonly Spot[], before = p[0], after = p[p.length - 1]): Rest[] {
  return p.map(([x, z, y], i) => {
    const [a, b] = [p[i - 1] ?? before, p[i + 1] ?? after],
      l = Math.hypot(b[0] - a[0], b[1] - a[1])
    return { x, z, y, u: (b[0] - a[0]) / l, w: (b[1] - a[1]) / l }
  })
}
/** The whole track from the edge of the map in the west, piece by piece: each goes on as the last one ends. */
export const track = (() => {
  const on = (f: Frame, s: number): Spot => f.at(s, centre),
    flat = (p: Point[]) => p.map(([x, z]): Spot => [x, z, 0]),
    [west, south] = distant.map(flat),
    [north, middle, last] = lines,
    end = (p: readonly Spot[], k = 2) => p[p.length - k]
  return {
    west: rests(west, overLamar[1]),
    lamar: rests(overLamar, west[1], north[1]),
    north: rests(north, end(overLamar), lead[1]),
    lead: rests(lead, end(north), on(lake, piers[0] + 2)),
    middle: rests(middle, on(lake, lakeEnds[1] - 4), on(road, roadEnds[0] + 4)),
    last: rests(last, on(road, roadEnds[1] - 4), south[1]),
    south: rests(south, end(last)),
  }
})()
function strip(g: Batch, a: Rest, b: Rest, from: number, to: number, lift: number, c: number, k = 1) {
  stow(g)
  g.quad(beside(a, from, a.y + lift), beside(a, to, a.y + lift), beside(b, to, b.y + lift), beside(b, from, b.y + lift), c, 1, 1, k)
}
/** The bed across: how far out, how high over its level, how light. Its edges lie on the ground as it is. */
const profile: [number, number, number][] = [[-5, NaN, 0.6], [-2.7, 0.04, 0.72], [-1.6, 0.09, 0.95], [0, 0.1, 0.74], [1.6, 0.09, 1], [2.7, 0.04, 0.76], [5, NaN, 0.62]]
/** How far the bed reaches towards the north: a lane runs close beside it from North Lamar to Baylor Street. */
const northward = (x: number) => 3 + 2 * Math.min(1, Math.max(0, (-1592 - x) / 8, (x + 1412) / 8))
function stones(g: Batch, a: Rest, b: Rest, bare: Ground, near: boolean) {
  stow(g)
  const m = g.pos.length / 3,
    // From afar one does not see that it is darker between the rails.
    across = near ? profile : profile.filter(([d]) => d),
    n = across.length
  for (const q of [a, b])
    for (const [e, h, k] of across) {
      const n = northward(q.x),
        // The line runs to the east or to the west here.
        d = q.u > 0 ? Math.max(e, -n) : Math.min(e, n),
        [x, , z] = beside(q, d, 0),
        y = q.y + (Number.isNaN(h) ? Math.max(-1.2, Math.min(0.02, bare(x, z) + 0.05 - q.y)) : h)
      g.vertex(x, y, z, stone, 22000 + x + 3130, z - 1150, k * (0.9 + 0.2 * mottle(x, z, 7)))
    }
  for (let k = 0; k + 1 < n; k++) {
    g.triangle(m + k, m + k + 1, m + n + k)
    g.triangle(m + k + 1, m + n + k + 1, m + n + k)
  }
}
function rails(g: Batch, a: Rest, b: Rest, top: number, c = shine) {
  for (const d of [-half, half]) {
    strip(g, a, b, d - 0.037, d + 0.037, top, c)
    for (const way of [-1, 1]) {
      const e = d + way * 0.037,
        [p, q] = way > 0 ? [a, b] : [b, a]
      stow(g)
      g.quad(beside(p, e, p.y + top - 0.13), beside(q, e, q.y + top - 0.13), beside(q, e, q.y + top), beside(p, e, p.y + top), iron, 1, 1, 0.8)
    }
  }
}
/** Ties at even steps between two places. */
function ties(g: Batch, a: Rest, b: Rest, by: number, top: number, from: number, to: number, c: number, deep: number) {
  const l = Math.hypot(b.x - a.x, b.z - a.z),
    n = Math.max(1, Math.round(l / by))
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      q = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, y: a.y + (b.y - a.y) * t, u: a.u, w: a.w },
      k = 0.78 + 0.34 * dice(q.x, q.z),
      at = (d: number, e: number, y: number): V => {
        const [x, , z] = beside(q, d, 0)
        return [x + q.u * e, y, z + q.w * e]
      },
      y = q.y + top
    stow(g)
    g.quad(at(from, -0.12, y), at(to, -0.12, y), at(to, 0.12, y), at(from, 0.12, y), c, 1, 1, k)
    g.quad(at(from, 0.12, y - deep), at(from, 0.12, y), at(to, 0.12, y), at(to, 0.12, y - deep), c, 1, 1, k * 0.6)
    g.quad(at(to, -0.12, y - deep), at(to, -0.12, y), at(from, -0.12, y), at(from, -0.12, y - deep), c, 1, 1, k * 0.6)
  }
}
/** Three pieces of the line to a work, so that each cell draws its own. */
function pieces(file: File, list: Rest[], draw: (g: Batch, a: Rest, b: Rest, near: boolean, bare: Ground) => void, level?: (ground: Ground, q: Rest) => Rest) {
  for (let i = 0; i + 1 < list.length; i += 4) {
    const some = list.slice(i, i + 5),
      m = some[some.length >> 1]
    file(m.x, m.z, (g, _, near, bare) => {
      const p = level ? some.map((q) => level(bare, q)) : some
      for (let k = 1; k < p.length; k++) draw(g, p[k - 1], p[k], near, bare)
    })
  }
}
const onStones = (c: number, decked = (_a: Rest, _b: Rest) => false) => (g: Batch, a: Rest, b: Rest, near: boolean, bare: Ground) => {
  if (!decked(a, b)) stones(g, a, b, bare, near)
  rails(g, a, b, 0.2)
  if (!near) return
  ties(g, a, b, 0.62, 0.125, -1.3, 1.3, c, 0.06)
  if (c !== cement) return
  // New rail that lies along the bend, waiting to be laid.
  if (a.z > 742 && b.z < 856) for (const d of [2.45, 2.75]) strip(g, a, b, d - 0.05, d + 0.05, 0.16, 0x5a3c2f)
}
/** The steel pole of the city's power line behind the painted wall, on its pad inside a rail. */
function pole(file: File) {
  const [x, z] = [-1272.7, 822]
  file(x, z, (g, _, near, bare) => {
    const y = bare(x, z)
    g.cyl(0x8e9290, x, y + 6.5, z, 0.24, 13, 0, 0, near ? 8 : 5)
    if (!near) return
    for (const [h, w] of [[12.4, 1.5], [10.9, 1.9], [9.4, 1.5]]) {
      tube(g, [x - 0.2, y + h - 0.25, z - 0.3], [x - 0.4, y + h, z - w], 0.12, 0x8e9290)
      tube(g, [x - 0.4, y + h, z - w], [x - 0.4, y + h - 0.9, z - w], 0.14, 0x6a5a50)
    }
    const ring: Point[] = [[x - 1.7, z - 3.4], [x + 1.7, z - 3], [x + 1.4, z + 1.9], [x - 2, z + 1.5]],
      low = Math.max(...ring.map(([a, b]) => bare(a, b))) + 0.12
    block(g, ring, low - 0.7, low, 0x9b9484, 'cast')
    ring.forEach(([a, b], i) => {
      const [c, d] = ring[(i + 1) % 4]
      tube(g, [a, low, b], [a, low + 1.1, b], 0.07, 0x3a3b3b)
      for (const h of [0.6, 1.08]) tube(g, [a, low + h, b], [c, low + h, d], 0.05, 0x3a3b3b)
    })
  })
}
/** Places no further apart than this. */
const divided = (p: Point[], by: number): [number, number, number][] => {
  const out: [number, number, number][] = [[...p[0], 0]]
  for (let i = 1; i < p.length; i++) {
    const [[a, b], [c, d]] = [p[i - 1], p[i]],
      n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / by))
    for (let k = 1; k <= n; k++) out.push([a + ((c - a) * k) / n, b + ((d - b) * k) / n, 0])
  }
  return out
}

// ---- The bridge over the lake ---------------------------------------------------------------------
/** The outline of a girder: its top corners are round. */
const arc: Point[] = [[0, -2.1], [0.05, -1.5], [0.3, -0.85], [0.75, -0.38], [1.4, -0.09], [2.2, 0]]
const outline = (s: number, S: number): Point[] => [...arc.map(([a, h]): Point => [s + a, girders.hi + h]), ...[...arc].reverse().map(([a, h]): Point => [S - a, girders.hi + h])]
const spans = piers.slice(1).map((s, i): Point => [piers[i] + 0.12, s - 0.12])
const [west, east] = [girders.sides[1], girders.sides[0]]
/** All of it that is seen from the far shore. */
export function* crossing(g: Batch): Generator<void> {
  const { lo } = girders
  for (const [s, S] of spans) {
    const top = outline(s, S)
    for (const d of [east, west]) {
      for (const way of [-1, 1]) {
        const e = d + way * 0.05
        for (let i = 1; i < top.length; i++) {
          const [a, b] = way > 0 ? [top[i - 1], top[i]] : [top[i], top[i - 1]]
          stow(g)
          g.quad(P(lake, a[0], e, lo), P(lake, b[0], e, lo), P(lake, b[0], e, b[1]), P(lake, a[0], e, a[1]), steel, 1, 1, 0.72)
        }
      }
      for (let i = 1; i < top.length; i++) flat(g, lake, top[i - 1][0], top[i][0], d - 0.2, d + 0.2, top[i - 1][1] + 0.02, steel, true, 1.04, top[i][1] + 0.02)
      flat(g, lake, s, S, d - 0.2, d + 0.2, lo, shade, false, 0.8)
      for (const [c, way] of [[s, -1], [S, 1]]) end(g, lake, c, d - 0.2, d + 0.2, lo, girders.hi - 2.1, steel, way, 0.8)
    }
    flat(g, lake, s, S, east, west, lakeDeck - 0.17, dark)
    flat(g, lake, s, S, east, west, lo + 0.32, dark, false, 0.8)
    yield
  }
  for (const s of piers) {
    const ring = pierRing(s)
    block(g, ring, pier.foot, pier.top - 0.5, lime, 'stone')
    block(g, pierRing(s, 0.14), pier.top - 0.5, pier.top, 0x8a7d67, 'cast', 0x7d715d, true)
    // The bearings.
    for (const d of [east, west]) bar(g, lake, s - 0.75, s + 0.75, d - 0.28, d + 0.28, pier.top, girders.lo, shade)
    yield
  }
  for (const [s, S] of [[lakeEnds[0], piers[0] - 0.1], [piers[piers.length - 1] + 0.1, lakeEnds[1]]]) {
    for (const d of approach.sides) {
      const way = Math.sign(d - centre)
      side(g, lake, s, S, d + 0.03 * way, approach.lo, approach.hi, steel, way, 0.7)
      side(g, lake, s, S, d - 0.03 * way, approach.lo, approach.hi, shade, -way, 0.7)
      flat(g, lake, s, S, d - 0.18, d + 0.18, approach.lo, shade, false, 0.8)
      flat(g, lake, s, S, d - 0.18, d + 0.18, approach.lo + 0.03, steel)
    }
    flat(g, lake, s, S, east + 0.1, west - 0.1, lakeDeck - 0.17, timber)
    flat(g, lake, s, S, east + 0.1, west - 0.1, approach.hi + 0.02, dark, false, 0.8)
    for (const [d, way] of [[west - 0.1, 1], [east + 0.1, -1]]) side(g, lake, s, S, d, approach.hi, lakeDeck - 0.02, timber, way, 0.8)
  }
}
/** What people have sprayed there, in words of nobody's: the real ones belong to their writers. */
const words = ['MOTH', 'OK 512', 'RILO', 'SOL', 'NADA', 'HI MOM', 'VEX', 'DUST', 'LUPE', 'ZERO', 'FERN', 'TKO'],
  spray = [0xd8d5cb, 0x8fb0ac, 0xd8d5cb, 0x9d8fb0, 0xc9b36a]
/** What a boat sees as it passes below, or a walker on the ties. */
function closer(file: File) {
  spans.forEach(([s, S], i) => {
    for (const [a, b] of [[s, (s + S) / 2], [(s + S) / 2, S]]) {
      // The rails run on over the piers, where the girders leave a gap.
      const ends = rests([a === s ? piers[i] : a, b === S ? piers[i + 1] : b].map((t) => [...lake.at(t, centre), lakeDeck]))
      file(...lake.at((a + b) / 2, centre), (g, _, near) => {
        if (!near) return
        ties(g, ends[0], ends[1], 0.52, 0, -2.2, 2.2, timber, 0.2)
        rails(g, ends[0], ends[1], 0.13)
        const n = Math.round((b - a) / 1.72)
        for (let k = a === s ? 1 : 0; k < n + (b === S ? 0 : 1); k++) {
          const t = a + ((b - a) * k) / n,
            top = girders.hi - Math.max(0, ...arc.map(([c, h], j) => (Math.min(t - s, S - t) < c ? -(arc[Math.max(0, j - 1)][1] + h) / 2 : 0)))
          for (const d of [east, west])
            for (const way of [-1, 1]) {
              const [e, o] = [d + way * 0.05, d + way * 0.19]
              side(g, lake, t - 0.05, t + 0.05, o, girders.lo, top, steel, way, 0.8)
              end(g, lake, t - 0.05, Math.min(e, o), Math.max(e, o), girders.lo, top, steel, -1, 0.7)
              end(g, lake, t + 0.05, Math.min(e, o), Math.max(e, o), girders.lo, top, steel, 1, 0.9)
            }
        }
        for (const [d, way] of [[west, 1], [east, -1]]) {
          const r = dice(i, a, way)
          if (r > 0.6) continue
          const from = a + 1.6 + 6 * r,
            ends = [lake.at(from, d + way * 0.056), lake.at(from + 6, d + way * 0.056)]
          if (way < 0) ends.reverse()
          legend(wall(g, ends[0], ends[1], 0), words[Math.floor(r * 1000) % words.length], 3, girders.lo + 0.95 + 1.1 * dice(a, i, way), 0.004, 0.8 + 0.7 * dice(i, way, a), spray[Math.floor(r * 777) % spray.length], 4.6, 1.2)
        }
      })
    }
  })
  // The approaches: posts with two cables on the ends of long ties, and frames of braced steel where the great girders begin.
  for (const [s, S, first] of [[lakeEnds[0], piers[0], 1], [piers[piers.length - 1], lakeEnds[1], 0]]) {
    const ends = rests([s, S].map((t) => [...lake.at(t, centre), lakeDeck])),
      run = first ? track.lead.map((q) => ({ ...q, y: lakeDeck })) : ends
    file(...lake.at((s + S) / 2, centre), (g, _, near) => {
      if (!near) return
      ties(g, ends[0], ends[1], 0.5, 0, -2.45, 2.45, timber, 0.26)
      for (let k = 1; k < run.length; k++) rails(g, run[k - 1], run[k], 0.13)
      const n = Math.round((S - s) / 2.5)
      for (const d of [east, west]) {
        for (let k = 0; k <= n; k++) {
          const t = s + ((S - s) * k) / n
          tube(g, P(lake, t, d, lakeDeck - 0.3), P(lake, t, d, lakeDeck + 1.2), 0.07, 0x4a4543)
        }
        for (const h of [0.62, 1.14]) tube(g, P(lake, s, d, lakeDeck + h), P(lake, S, d, lakeDeck + h), 0.025, 0x4a4543)
        const at = first ? S - 0.75 : s + 0.75
        for (const e of [-0.28, 0.28]) tube(g, P(lake, at + e, d + 0.25 * Math.sign(d - centre), pier.top), P(lake, at + e, d + 0.25 * Math.sign(d - centre), lakeDeck + 0.75), 0.1, steel)
        for (let h = 0; h < 5; h++) tube(g, P(lake, at + (h % 2 ? 0.28 : -0.28), d + 0.25 * Math.sign(d - centre), pier.top + h * 0.5), P(lake, at + (h % 2 ? -0.28 : 0.28), d + 0.25 * Math.sign(d - centre), pier.top + (h + 1) * 0.5), 0.06, steel)
      }
      for (const d of approach.sides) {
        const way = Math.sign(d - centre)
        for (let t = s + 1; t < S - 0.4; t += 1.7) side(g, lake, t - 0.05, t + 0.05, d + 0.12 * way, approach.lo, approach.hi, steel, way, 0.8)
      }
      if (!first) return
      // The girder over the street says so in life; the letters are ours.
      const [p, q] = [lake.at(s + 1.5, approach.sides[1] + 0.14), lake.at(S - 1.5, approach.sides[1] + 0.14)],
        f = wall(g, p, q, 0)
      side(g, lake, s + 3.4, S - 3, approach.sides[1] + 0.13, approach.lo + 0.42, approach.lo + 1.86, 0xd9d6cc, 1, 0.92)
      legend(f, 'PLEASE BREATHE', f.length / 2, approach.lo + 1.14, 0.02, 1.15, 0x3c6b48, 10.4)
    })
  }
}
function shelter(file: File) {
  const { s, d, y, posts } = canopy
  file(...lake.at(-9, 0), (g, ground, near, bare) => {
    flat(g, lake, s[0], s[1], d[0], d[1], y, zinc, true, 0.95)
    flat(g, lake, s[0], s[1], d[0], d[1], y - 0.12, zinc, false, 0.7)
    side(g, lake, s[0], s[1], d[1], y - 0.3, y + 0.02, zinc, 1)
    side(g, lake, s[0], s[1], d[0], y - 0.3, y + 0.02, zinc, -1)
    end(g, lake, s[1], d[0], d[1], y - 0.3, y + 0.02, zinc, 1)
    end(g, lake, s[0], d[0], d[1], y - 0.3, y + 0.02, zinc, -1)
    for (const a of posts.s)
      for (const b of posts.d) {
        const [x, z] = lake.at(a, b),
          foot = bare(x, z)
        bar(g, lake, a - 0.08, a + 0.08, b - 0.08, b + 0.08, foot - 0.2, y - 0.12, zinc)
        if (near) for (const e of [-0.7, 0.7]) tube(g, P(lake, a, b, y - 0.85), P(lake, a, b + e, y - 0.15), 0.07, zinc)
      }
    if (near) for (let t = s[0] + 1.3; t < s[1]; t += 1.5) bar(g, lake, t - 0.05, t + 0.05, d[0], d[1], y - 0.27, y - 0.12, zinc, true)
  })
}

// ---- The walls of the bank ------------------------------------------------------------------------
function abutments(file: File) {
  for (const { id, p, back, fence } of holds) {
    if (id === 'street') continue
    const m = p[p.length >> 1]
    file(m[0], m[2], (g, _, near, bare) => {
      const front = p.map(([x, , z], i) => bare(x - back[i][0] * 0.8, z - back[i][1] * 0.8) - 0.5)
      for (let i = 1; i < p.length; i++) {
        const [a, b] = [p[i - 1], p[i]],
          // The face looks away from the earth.
          turned = (b[2] - a[2]) * back[i][0] - (b[0] - a[0]) * back[i][1] < 0,
          put = (off: number, lo: [number, number], hi: [number, number], c: number, k: number) => {
            const q = [a, b].map(([x, , z], j): Point => [x - back[i - 1 + j][0] * off, z - back[i - 1 + j][1] * off])
            if (turned) upright(g, q[1], q[0], lo[1], lo[0], hi[1], hi[0], c, k)
            else upright(g, q[0], q[1], lo[0], lo[1], hi[0], hi[1], c, k)
          }
        const plaza = id === 'plaza' || id === 'stairs'
        put(0, [front[i - 1], front[i]], [a[1], b[1]], plaza ? 0x99958c : cast, 0.96)
        put(0.07, [a[1] - 0.42, b[1] - 0.42], [a[1] + 0.06, b[1] + 0.06], plaza ? 0xa39f96 : cope, 1)
        const inner = [a, b].map(([x, y, z], j): V => [x + back[i - 1 + j][0] * 0.42, y + 0.06, z + back[i - 1 + j][1] * 0.42]),
          outer = [a, b].map(([x, y, z], j): V => [x - back[i - 1 + j][0] * 0.07, y + 0.06, z - back[i - 1 + j][1] * 0.07])
        stow(g)
        if (turned) g.quad(inner[0], inner[1], outer[1], outer[0], cope)
        else g.quad(outer[0], outer[1], inner[1], inner[0], cope)
        if (fence && near && Math.max(a[1], b[1]) > 9.5 && !(a[1] > 13.9 && b[1] > 13.9)) {
          const level = (x: number, z: number) => a[1] + ((b[1] - a[1]) * Math.hypot(x - a[0], z - a[2])) / Math.hypot(b[0] - a[0], b[2] - a[2])
          chainLink(g, level, 1.5, [a[0], a[2]], [b[0], b[2]])
        }
      }
    })
  }
  // The earth behind them, where the ground of the map stays below.
  const cells = new Map<string, typeof earth>()
  for (const s of earth) {
    const k = s.p[0].map((n) => Math.floor(n / 240)).join()
    cells.set(k, [...(cells.get(k) ?? []), s])
  }
  for (const list of cells.values())
    file(...list[0].p[0], (g) => {
      for (const { v } of list) {
        stow(g)
        const n = g.pos.length / 3
        // Seen from above, whichever way its corners go round.
        const turn = v.reduce((t, a, i) => ((b) => t + a[0] * b[2] - b[0] * a[2])(v[(i + 1) % v.length]), 0) > 0
        for (const [x, y, z] of v) g.vertex(x, y + 0.02, z, soil, 22000 + x + 3130, z - 1150, 0.86 + 0.24 * mottle(x, z, 5))
        for (let i = 2; i < v.length; i++) g.triangle(n, ...((turn ? [n + i, n + i - 1] : [n + i - 1, n + i]) as [number, number]))
      }
    })
}
const soil = 0x6b6a4a

// ---- The bridge over Barton Springs Road ----------------------------------------------------------
function overpass(file: File) {
  file(...road.at(21, centre), (g, _, near, bare) => {
    const bays = [roadEnds[0], ...roadPiers, roadEnds[1]],
      wide = 1.8
    for (let i = 1; i < bays.length; i++) {
      const [s, S] = [bays[i - 1], bays[i]],
        lo = i === 2 ? roadGirder.lo : roadGirder.ends,
        [y, Y] = [roadDeck(s), roadDeck(S)]
      for (const d of [centre - roadGirder.half, centre + roadGirder.half]) {
        const way = Math.sign(d - centre)
        side(g, road, s, S, d, lo, y - 0.4, shade, way, 0.78)
        flat(g, road, s, S, d - 0.17, d + 0.17, lo, shade, false, 0.7)
        flat(g, road, s, S, d - 0.17, d + 0.17, lo + 0.03, shade)
        if (near) for (let t = s + 0.7; t < S; t += 1.45) side(g, road, t - 0.05, t + 0.05, d + 0.12 * way, lo, y - 0.42, shade, way, 0.9)
      }
      for (const d of [centre - 0.5, centre + 0.5]) for (const way of [-1, 1]) side(g, road, s, S, d + 0.04 * way, lo, y - 0.4, dark, way, 0.8)
      flat(g, road, s, S, centre - wide, centre + wide, y - 0.4, dark, false, 0.8, Y - 0.4)
      flat(g, road, s, S, centre - wide, centre + wide, y - 0.12, timber, true, 1, Y - 0.12)
      for (const way of [-1, 1]) {
        side(g, road, s, S, centre + way * wide, y - 0.42, Y - 0.02, timber, way, 0.85)
        // The guard timber along the edge.
        bar(g, road, s, S, centre + way * (wide - 0.12) - 0.1, centre + way * (wide - 0.12) + 0.1, y, Y + 0.24, 0x5d5249)
      }
      const list = rests([s, S].map((t) => [...road.at(t, centre), roadDeck(t)]))
      rails(g, list[0], list[1], 0.13)
      if (near) ties(g, list[0], list[1], 0.5, 0, -1.6, 1.6, timber, 0.12)
    }
    // Two shafts at the kerbs with heads that spread; painted by hands of our own.
    roadPiers.forEach((s, i) => {
      const head = (i ? roadGirder.lo : roadGirder.lo) - 0.02,
        ring = (half: number, wide: number): Point[] => [road.at(s - half, centre - wide), road.at(s + half, centre - wide), road.at(s + half, centre + wide), road.at(s - half, centre + wide)],
        foot = Math.min(...ring(0.5, 1.75).map(([x, z]) => bare(x, z))) - 0.4
      block(g, ring(0.5, 1.75), foot, head - 0.7, 0xa9a08f, 'cast')
      block(g, ring(0.72, 2), head - 0.7, head, 0xc0793a, 'cast', 0xa9a08f, true)
      const tones = i ? [0x2f7f86, 0xd9b23f, 0xb7473b] : [0xd9b23f, 0x3c6b9a, 0x4f8a55]
      for (const way of [-1, 1]) for (let k = 0; k < 3; k++) end(g, road, s + way * 0.515, centre - 1.75, centre + 1.75, foot + 0.5 + k * 1.05, foot + 0.5 + (k + 1) * 1.05, tones[k], way, 0.95)
      if (!near) return
      for (const way of [-1, 1]) for (let k = 0; k < 7; k++) {
        const c = centre - 1.5 + k * 0.5,
          h = foot + 1.1 + 1.9 * dice(k, i, way)
        end(g, road, s + way * 0.525, c - 0.16, c + 0.16, h, h + 0.32, 0xece7da, way)
      }
    })
    if (!near) return
    // How high it is, for trucks that come from either side.
    for (const way of [-1, 1]) {
      const d = centre + way * (roadGirder.half + 0.14),
        ends = [road.at(20.2 - 1.25, d), road.at(20.2 + 1.25, d)]
      if (way < 0) ends.reverse()
      const f = wall(g, ends[0], ends[1], 0)
      side(g, road, 20.2 - 1.25, 20.2 + 1.25, d, roadGirder.lo + 0.25, roadGirder.lo + 1.05, 0xd98324, way)
      legend(f, '13 FT 7 IN', f.length / 2, roadGirder.lo + 0.65, 0.02, 0.42, 0x1d1c1b, 2.2)
    }
  })
}

/** The brush on the slopes of the bank, in the planting that each cell has. */
let brush: [number, number, number, number, number][] | undefined
export function unionBrush(x: number, z: number, planting: Planting, bare: Ground) {
  if (!brush) {
    brush = []
    for (const line of lines)
      for (const { x: a, z: b, u, w } of rests(line))
        for (const way of [-1, 1])
          for (let k = 0; k < 3; k++) {
            const d = way * (5.4 + 9.5 * dice(a, b, way * (k + 1))),
              e = 4 * (dice(b, a, way * (k + 4)) - 0.5)
            brush.push([a - w * d + u * e, b + u * d + w * e, -w * way, u * way, 0.45 + 0.75 * dice(a + k, way, b) ** 1.6])
          }
  }
  const cell = (n: number) => Math.floor(n / 240)
  if (cell(x) === cell(stair.a[0]) && cell(z) === cell(stair.a[1])) terraceBrush(planting)
  // A thicket hides the track from the street with the painted wall.
  if (cell(x) === cell(-1270) && cell(z) === cell(820))
    for (let k = 0; k < 90; k++) {
      const b = 768 + 98 * dice(k, 3),
        // From the concrete of the wall to the stones of the track.
        [d, y] = ((q) => [q.d, q.y])(toTrack(-1269, b)),
        a = -1267.6 - (d - 7.5) * dice(k, 7),
        r = 0.7 + 1.1 * dice(k, 11) ** 1.5
      if (d < 9 || Math.hypot(a + 1272.7, b - 821) < 4.6) continue
      planting.shrub([a, Math.min(bare(a, b), y) - 0.1, b], r, r * (1.1 + 0.7 * dice(b, r, a)))
    }
  for (const [a, b, u, w, r] of brush) {
    if (cell(a) !== cell(x) || cell(b) !== cell(z)) continue
    // Only where the ground falls away from the track, and not over a wall.
    const fall = bare(a - u * 1.5, b - w * 1.5) - bare(a + u * 1.5, b + w * 1.5)
    if (fall < 0.7 || fall > 2.6 || byUnion(a, b)) continue
    planting.shrub([a, bare(a, b) - 0.1, b], r, r * (1 + 0.7 * dice(b, r, a)))
  }
}

export function unionWorks(file: File) {
  pieces(file, track.north, onStones(cement))
  for (const p of [track.middle, track.last]) pieces(file, p, onStones(tie))
  // Over North Lamar it lies on the deck that src/lamarUnderpass.ts draws.
  pieces(file, track.lamar, onStones(tie, (a, b) => a.y === overDeck || b.y === overDeck))
  const lie = (bare: Ground, q: Rest) => ({ ...q, y: bare(q.x, q.z) + 0.16 })
  for (const p of [track.west, track.south]) pieces(file, p, onStones(tie), lie)
  // In asphalt up to the heads of its rails.
  pieces(file, rests(divided(siding, 8)), (g, a, b) => {
    strip(g, a, b, -1.5, 1.5, -0.03, 0x5b5650)
    for (const d of [-half, half]) strip(g, a, b, d - 0.05, d + 0.05, -0.015, iron)
  }, lie)
  closer(file)
  shelter(file)
  abutments(file)
  foldedWall(file)
  terraceWork(file)
  pole(file)
  overpass(file)
  station(file)
}
