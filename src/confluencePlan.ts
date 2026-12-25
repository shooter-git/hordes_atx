import type { Point, Road } from './world'
import data from './data/confluence.json'

// The Confluence, where Waller Creek runs down to the lake: which walks there
// stand free or lie on earth, where their rails are, and where one can pass
// beneath. pipeline/confluence.mjs has the plan and docs/confluence.md the
// sources. Nothing here may import the renderer.
type Row = {
  id: string
  kind: string
  /** Half the width. */
  w: number
  /** The side that falls to the creek, 1 to the right of the heading. */
  side?: number
  /** Rails left and right: from and to in metres along, or 0. */
  rails: (number[] | number)[]
  /** From where to where there is room to pass beneath. */
  open?: number[] | null
  columns?: number[]
  /** Middle and level, three numbers to a place. */
  p: number[]
}
const plan = data as unknown as {
  strips: Row[]
  paving: number[][]
  terraces: number[][]
  walls: number[][]
  canopy: number[]
  stream: number[][]
  bed: { cells: number[]; cuts: number[] }
}
export const { paving, terraces, walls, canopy, stream, bed } = plan
type Leg = { a: number; b: number; y: number; u: number; v: number; l: number; rise: number; s: number }
export class Strip {
  readonly id: string
  readonly w: number
  readonly free: boolean
  readonly legs: Leg[] = []
  readonly length: number
  /** Where a pair of columns stands; the footbridges span the creek without any. */
  readonly columns: number[]
  constructor(readonly row: Row) {
    this.id = row.id
    this.w = row.w
    this.free = row.kind === 'deck'
    this.columns = row.columns ?? []
    let s = 0
    for (let i = 3; i < row.p.length; i += 3) {
      const [a, b, y, c, d, Y] = row.p.slice(i - 3, i + 3),
        l = Math.hypot(c - a, d - b)
      this.legs.push({ a, b, y, u: (c - a) / l, v: (d - b) / l, l, rise: (Y - y) / l, s })
      s += l
    }
    this.length = s
  }
  /** A place so far along and so far to the right, mitred at the bends. */
  at(s: number, d = 0): Point {
    const i = this.leg(s),
      q = this.legs[i],
      t = s - q.s
    const turn = (j: number) => {
      const o = this.legs[j]
      return o ? (o.u * q.v - o.v * q.u) / (1 + o.u * q.u + o.v * q.v) : 0
    }
    // Both cuts of a leg lie where the edges of the next one meet its own.
    const A = turn(i - 1),
      B = -turn(i + 1),
      m = t + d * (A * (1 - t / q.l) - B * (t / q.l))
    return [q.a + q.u * m - q.v * d, q.b + q.v * m + q.u * d]
  }
  height(s: number) {
    const q = this.legs[this.leg(s)]
    return q.y + q.rise * Math.max(0, Math.min(q.l, s - q.s))
  }
  private leg(s: number) {
    let i = 0
    while (i < this.legs.length - 1 && s > this.legs[i + 1].s) i++
    return i
  }
  passable(s: number) {
    const o = this.row.open
    return !!o && s > o[0] && s < o[1]
  }
}
export const strips = plan.strips.map((r) => new Strip(r))

// Asked for every step of everybody near the creek: only the legs of its 8 m square.
const west = -90,
  east = 335,
  north = 1155,
  south = 1620,
  square = 8,
  wide = Math.ceil((east - west) / square)
type Entry = { strip: Strip; leg: Leg; first: boolean; last: boolean }
const grid: Entry[][] = []
for (const strip of strips)
  strip.legs.forEach((leg, i) => {
    const reach = strip.w + 0.8,
      entry = { strip, leg, first: i === 0, last: i === strip.legs.length - 1 }
    const [X, Z] = [leg.a + leg.u * leg.l, leg.b + leg.v * leg.l]
    for (let j = Math.floor((Math.min(leg.b, Z) - reach - north) / square); j <= Math.floor((Math.max(leg.b, Z) + reach - north) / square); j++)
      for (let k = Math.floor((Math.min(leg.a, X) - reach - west) / square); k <= Math.floor((Math.max(leg.a, X) + reach - west) / square); k++) (grid[j * wide + k] ??= []).push(entry)
  })
const none: Entry[] = []
const around = (x: number, z: number) =>
  x < west || x > east || z < north || z > south ? none : (grid[Math.floor((z - north) / square) * wide + Math.floor((x - west) / square)] ?? none)
export const byConfluence = (x: number, z: number) => around(x, z) !== none

const below = 1.1
type Spot = { strip: Strip; s: number; d: number; y: number }
/**
 * Every walk over a place: along it, off its middle (right is positive), its
 * level. Where a walk bends, the nearer of its two stretches counts.
 */
function over(x: number, z: number, reach = 0) {
  const spots: Spot[] = []
  for (const { strip, leg, first, last } of around(x, z)) {
    const e = x - leg.a,
      f = z - leg.b,
      raw = e * leg.u + f * leg.v
    if ((first && raw < 0) || (last && raw > leg.l)) continue
    const t = Math.max(0, Math.min(leg.l, raw)),
      far = Math.hypot(e - leg.u * t, f - leg.v * t)
    if (far > strip.w + reach) continue
    const spot = { strip, s: leg.s + t, d: f * leg.u - e * leg.v < 0 ? -far : far, y: leg.y + leg.rise * t },
      n = spots.length - 1
    // The stretches of one walk follow each other in the list.
    if (n < 0 || spots[n].strip !== strip) spots.push(spot)
    else if (far < Math.abs(spots[n].d)) spots[n] = spot
  }
  return spots
}
/** The level of the walk one stands on, unless one is in the creek beneath it. */
export function confluenceDeck(x: number, z: number, level?: number) {
  let best: number | undefined
  if (around(x, z) === none) return
  for (const { strip, s, y } of over(x, z)) {
    if (level !== undefined && level < y - below && strip.passable(s)) continue
    if (best === undefined || y > best) best = y
  }
  return best
}
const girth = 0.14
/** Rails, and for those beneath the columns and the low ends. */
export function confluenceBarrier(x: number, z: number, y: number, r: number) {
  if (around(x, z) === none) return false
  for (const { strip, s, d, y: top } of over(x, z, r)) {
    if (y < top - below) {
      if (!strip.free) continue
      if (!strip.passable(s)) return true
      const out = Math.abs(d) - strip.w + 0.35
      if (Math.abs(out) < girth + r && strip.columns.some((c) => (c - s) ** 2 + out ** 2 < (girth + r) ** 2)) return true
      continue
    }
    if (y > top + 1.6) continue
    const rail = strip.row.rails[d < 0 ? 0 : 1]
    if (rail && typeof rail !== 'number' && s > rail[0] && s < rail[1] && Math.abs(Math.abs(d) - strip.w + 0.08) < r) return true
  }
  return false
}
/** On one of the walks or close beside it, where nothing grows. */
export function onConfluence(x: number, z: number, beyond = 0) {
  if (x < west || x > east || z < north || z > south + 90) return false
  for (const s of strips) for (const q of s.legs) if (off(x, z, q.a, q.b, q.a + q.u * q.l, q.b + q.v * q.l) < s.w + beyond) return true
  return paving.some(([w, ...p]) => {
    for (let i = 2; i < p.length; i += 2) if (off(x, z, p[i - 2], p[i - 1], p[i], p[i + 1]) < w + beyond) return true
    return false
  })
}
const off = (x: number, z: number, a: number, b: number, c: number, d: number) => {
  const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1)))
  return Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t)
}
/** The piers of the Canopy Walk, which stand on the banks. */
export const piers: Point[] = [
  [88.2, 1347.4],
  [101, 1359.6],
  [115.2, 1367.5],
]
export const confluencePosts = () => piers.map(([x, z]) => ({ x, z, r: 0.62 }))
/** The trail of the older map, which ran through the creek here. */
export const replacesTrail = (r: Road) =>
  !!r.foot && r.name === 'Waterloo Park to Colorado River' && r.p.every(([x, z]) => x > -80 && x < 326 && z > 1150 && z < 1710)
