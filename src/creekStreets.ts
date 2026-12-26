import rows from './data/creekStreets.json'
import viaduct from './data/viaduct.json'
import type { Point, Road } from './world'

// The streets over Waller Creek and upper Shoal Creek. The elevation raster
// has no bridges, so each of them ran down into the bed and climbed out. Deck
// edges, slanted ends and heights come from the 2017 USGS flight, which marks
// bridges apart: see pipeline/creek_streets.py and docs/creek-streets.md.
type Row = {
  name: string
  road: number
  o: number[]
  u: number[]
  // Both ends of the deck, each as a station and its slant across the street.
  open: number[] | null
  edge: number[]
  kerb: number
  span: number[]
  // Heights along the left edge, the middle and the right edge.
  y: number[][]
  // Where the street stands above the ground beside it, left and right.
  walls: (number[] | null)[]
  clear: number
  rails: number[]
  // How far the street's middle strays from the straight line, where it does.
  bend?: number[]
  // The side, left 0 or right 1, that carries tracks and no footway.
  bare?: number
  // Stations of the piers of a viaduct, which has other streets beneath it.
  piers?: number[]
}
/** Nobody walks under a deck lower than this. */
const headroom = 2.1,
  below = 1.1
/** Radius of a viaduct's columns. */
export const girth = 0.42

export class CreekStreet {
  readonly name: string
  readonly kerb: number
  readonly left: number
  readonly right: number
  readonly from: number
  readonly to: number
  readonly rails: number[]
  readonly walls: (number[] | null)[]
  /** Whether the creek can be walked or waded beneath it. */
  readonly passable: boolean
  readonly bridged: boolean
  readonly clear: number
  readonly bounds: [number, number, number, number]
  /** Round columns under a viaduct, four to a row. */
  readonly columns: Point[]
  private readonly ends: number[]
  constructor(readonly row: Row) {
    this.name = row.name
    this.kerb = row.kerb
    ;[this.left, this.right] = row.edge
    ;[this.from, this.to] = row.span
    this.rails = row.rails
    this.walls = row.walls
    this.clear = row.clear
    this.bridged = !!row.open
    this.ends = row.open ?? [0, 0, 0, 0]
    this.passable = this.bridged && row.clear > headroom
    this.columns = (row.piers ?? []).flatMap((s) =>
      [0, 1, 2, 3].map((k): Point => [s, this.left + 1.7 + ((this.right - this.left - 3.4) * k) / 3])
    )
    const c = [this.from, this.to].flatMap((s) => [this.left, this.right].map((d) => this.at(s, d))),
      r = 14
    this.bounds = [
      Math.min(...c.map((p) => p[0])) - r,
      Math.min(...c.map((p) => p[1])) - r,
      Math.max(...c.map((p) => p[0])) + r,
      Math.max(...c.map((p) => p[1])) + r,
    ]
  }
  at(s: number, d: number): Point {
    const { o, u } = this.row
    return [o[0] + s * u[0] + d * u[1], o[1] + s * u[1] - d * u[0]]
  }
  near(x: number, z: number) {
    const [a, b, c, d] = this.bounds
    return x >= a && x <= c && z >= b && z <= d
  }
  along(x: number, z: number) {
    const { o, u } = this.row
    return (x - o[0]) * u[0] + (z - o[1]) * u[1]
  }
  across(x: number, z: number) {
    const { o, u } = this.row
    return (x - o[0]) * u[1] - (z - o[1]) * u[0]
  }
  /** The deck's two ends at an offset from the middle. */
  start(d: number) {
    return this.ends[0] + this.ends[1] * d
  }
  stop(d: number) {
    return this.ends[2] + this.ends[3] * d
  }
  over(s: number, d: number) {
    return this.bridged && s > this.start(d) && s < this.stop(d)
  }
  /** Where the middle of the lanes is, off the straight line. */
  middle(s: number) {
    const { bend } = this.row
    if (!bend) return 0
    const q = Math.max(0, Math.min(1, (s - this.from) / (this.to - this.from))) * (bend.length - 1),
      i = Math.min(bend.length - 2, Math.floor(q))
    return bend[i] + (bend[i + 1] - bend[i]) * (q - i)
  }
  height(s: number, d: number) {
    const { y } = this.row,
      n = y[1].length - 1,
      q = Math.max(0, Math.min(n, ((s - this.from) / (this.to - this.from)) * n)),
      i = Math.min(n - 1, Math.floor(q)),
      side = d < 0 ? y[0] : y[2],
      edge = d < 0 ? this.left : this.right,
      t = Math.min(1, d / edge),
      a = y[1][i] + (side[i] - y[1][i]) * t,
      b = y[1][i + 1] + (side[i + 1] - y[1][i + 1]) * t
    return a + (b - a) * (q - i)
  }
}
// West Fifteenth comes last: pipeline/fifteenth_viaduct.py, docs/fifteenth-viaduct.md.
export const creekStreets = [...(rows as Row[]), ...(viaduct as unknown as Row[])].map((r) => new CreekStreet(r))
const viaducts = creekStreets.filter((c) => c.row.piers)
/** Under a viaduct or up to 14 m beside it, where streets, walks and grass keep to the ground. */
export const byViaduct = (x: number, z: number, beyond = 0) =>
  viaducts.some((c) => {
    if (!c.near(x, z)) return false
    const s = c.along(x, z),
      d = c.across(x, z)
    return d > c.left - beyond && d < c.right + beyond && s > c.from - beyond && s < c.to + beyond
  })
const lower = new WeakMap<Road, boolean>()
/** Whether a street passes beneath a viaduct. */
export function passesUnder(r: Road) {
  let under = lower.get(r)
  if (under === undefined) lower.set(r, (under = crossesUnder(r)))
  return under
}
function crossesUnder(r: Road) {
  return viaducts.some((c) => r.name !== c.name && r.p.some(([x, z], i) => {
    if (!i) return false
    const [a, b] = r.p[i - 1],
      n = Math.ceil(Math.hypot(x - a, z - b) / 4)
    for (let k = 0; k <= n; k++) {
      const X = a + ((x - a) * k) / n,
        Z = b + ((z - b) * k) / n
      if (c.near(X, Z) && c.over(c.along(X, Z), 0) && Math.abs(c.across(X, Z)) < c.right) return true
    }
    return false
  }))
}

// Asked for every step of everybody: only the streets of that 64 m square.
const square = 64,
  key = (x: number, z: number) => Math.floor(x / square) * 4096 + Math.floor(z / square)
const grid = new Map<number, CreekStreet[]>()
for (const c of creekStreets)
  for (let x = Math.floor(c.bounds[0] / square); x <= Math.floor(c.bounds[2] / square); x++)
    for (let z = Math.floor(c.bounds[1] / square); z <= Math.floor(c.bounds[3] / square); z++) {
      const k = x * 4096 + z
      grid.set(k, [...(grid.get(k) ?? []), c])
    }
const none: CreekStreet[] = []
export const beside = (x: number, z: number) => grid.get(key(x, z)) ?? none

export const byCreekStreet = (x: number, z: number) => beside(x, z).some((c) => c.near(x, z))

/** The street's surface, unless whoever asks is in the creek under it. */
export function creekStreet(x: number, z: number, level?: number) {
  let best: number | undefined
  for (const c of beside(x, z)) {
    const s = c.along(x, z),
      d = c.across(x, z)
    if (s < c.from || s > c.to || d < c.left || d > c.right) continue
    const y = c.height(s, d)
    if (level !== undefined && level < y - below && c.passable && c.over(s, d)) continue
    if (best === undefined || y > best) best = y
  }
  return best
}

/** Rails over the water, and the fill of the street for those beside or under it. */
export function creekStreetBarrier(x: number, z: number, y: number, r: number) {
  for (const c of beside(x, z)) {
    const s = c.along(x, z),
      d = c.across(x, z)
    if (s < c.from || s > c.to || d < c.left - r || d > c.right + r) continue
    const open = c.passable && s > c.start(d) + 0.5 + r && s < c.stop(d) - 0.5 - r
    if (y < c.height(s, d) - below) {
      if (!open || c.columns.some(([a, b]) => Math.abs(a - s) < girth + r && (a - s) ** 2 + (b - d) ** 2 < (girth + r) ** 2)) return true
      continue
    }
    if (!c.over(s, d)) continue
    if ((c.rails[0] && Math.abs(d - c.left - 0.15) < r) || (c.rails[1] && Math.abs(d - c.right + 0.15) < r)) return true
  }
  return false
}

/** Paving that would reach out past the wall, drawn in to the edge. */
export function keepOn(x: number, z: number): Point {
  for (const c of beside(x, z)) {
    if (c.row.piers) continue
    const s = c.along(x, z),
      d = c.across(x, z),
      side = d < 0 ? 0 : 1,
      wall = c.walls[side],
      edge = side ? c.right - 0.3 : c.left + 0.3,
      past = side ? d - edge : edge - d
    if (wall && past > 0 && past < 2.9 && s > wall[0] - 0.5 && s < wall[1] + 0.5 && (past < 0.3 || creekStreet(x, z) === undefined)) return c.at(s, edge)
  }
  return [x, z]
}
/** Over the water beside or on a bridge, where no tree or lamp can stand. */
export function overCreek(x: number, z: number, beyond = 0) {
  return beside(x, z).some((c) => {
    const s = c.along(x, z),
      d = c.across(x, z)
    return d > c.left - beyond && d < c.right + beyond && s > c.start(d) - 0.6 && s < c.stop(d) + 0.6 && c.bridged
  })
}
/** On the raised part of a street, or close beside it: no tree grows up through it, no old kerb runs down there. */
export function byRaised(x: number, z: number, beyond = 0) {
  return beside(x, z).some((c) => {
    if (c.row.piers) return false
    const s = c.along(x, z),
      d = c.across(x, z),
      wall = c.walls[d < (c.left + c.right) / 2 ? 0 : 1]
    return !!wall && s > wall[0] && s < wall[1] && d > c.left - beyond && d < c.right + beyond
  })
}
/** The street whose raised side a place is on or beside. */
function sideOf(c: CreekStreet, x: number, z: number) {
  const s = c.along(x, z),
    d = c.across(x, z)
  return d > c.left && d < c.right && s > c.from && s < c.to
}
/** Whether a piece of paving would hang from the edge of a street down its wall. */
export function hangs(ring: readonly Point[]) {
  for (const c of beside(...ring[0])) {
    if (c.row.piers) continue
    const on = ring.map(([x, z]) => sideOf(c, x, z))
    if (!on.some(Boolean)) continue
    // On the bridge itself there is a footway of its own.
    if (ring.some(([x, z]) => c.over(c.along(x, z), c.across(x, z)) && sideOf(c, x, z))) return true
    if (on.every(Boolean)) continue
    const [x, z] = ring[on.indexOf(false)],
      s = c.along(x, z),
      wall = c.walls[c.across(x, z) < 0 ? 0 : 1]
    if (wall && s > wall[0] - 0.5 && s < wall[1] + 0.5) return true
  }
  return false
}
/** A mapped walk without the stretch that runs along a bridge. Paths below keep theirs. */
export function walksBeside(r: Road): Road[] {
  const parts: Point[][] = [[]]
  let changed = false
  r.p.forEach((q, i) => {
    if (i) {
      const [x, z] = r.p[i - 1],
        l = Math.hypot(q[0] - x, q[1] - z),
        n = Math.max(1, Math.ceil(l / 1.5))
      for (let k = 0; k < n; k++) {
        const m: Point = [x + ((q[0] - x) * (k + 0.5)) / n, z + ((q[1] - z) * (k + 0.5)) / n]
        const cut = beside(...m).some((c) => {
          const s = c.along(...m),
            d = c.across(...m),
            wall = c.walls[d < (c.left + c.right) / 2 ? 0 : 1],
            along = Math.abs((q[0] - x) * c.row.u[0] + (q[1] - z) * c.row.u[1]) / (l || 1)
          return along > 0.7 && !!wall && s > wall[0] && s < wall[1] && d > c.left - 1.6 && d < c.right + 1.6
        })
        if (cut) {
          changed = true
          if (parts.at(-1)!.length) parts.push([])
        } else {
          const part = parts.at(-1)!
          if (!part.length) part.push(k ? [x + ((q[0] - x) * k) / n, z + ((q[1] - z) * k) / n] : r.p[i - 1])
          if (k === n - 1) part.push(q)
          else if (beside(...m).length) part.push([x + ((q[0] - x) * (k + 1)) / n, z + ((q[1] - z) * (k + 1)) / n])
        }
      }
    }
  })
  return changed ? parts.filter((p) => p.length > 1).map((p) => ({ ...r, p })) : [r]
}
