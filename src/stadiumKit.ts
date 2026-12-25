import type { Point } from './world'

// The parts a stadium is made of: banks of seats and floors laid out along a
// track round the field, ramps, walls, rails and closed blocks. Walkers, the
// infected, shots and the drawing all read the same parts, so what is seen is
// what one stands on. Nothing here may import the renderer.
export type V = [number, number, number]
type Rib = { x: number; z: number; dx: number; dz: number }
/** A place along the track, or one that shifts with the distance from it. */
export type End = number | ((d: number) => number)
export const upto = (e: End, d: number) => (typeof e === 'number' ? e : e(d))
/**
 * Ribs that lead away from the edge of the field. Whole numbers of t are ribs,
 * what lies between two of them is flat: straight along the sides, one facet
 * after another round the corners. d is the way out along a rib.
 */
export class Track {
  constructor(readonly ribs: Rib[]) {}
  sector(t: number) {
    return Math.max(0, Math.min(this.ribs.length - 2, Math.floor(t)))
  }
  at(t: number, d: number, i = this.sector(t)): Point {
    const a = this.ribs[i],
      b = this.ribs[i + 1],
      f = t - i,
      [x, z, X, Z] = [a.x + a.dx * d, a.z + a.dz * d, b.x + b.dx * d, b.z + b.dz * d]
    return [x + (X - x) * f, z + (Z - z) * f]
  }
  /** Which t and d a place has: the first sector that holds it. */
  find(x: number, z: number, far: number): Point | undefined {
    for (let i = 0; i + 1 < this.ribs.length; i++) {
      const a = this.ribs[i],
        b = this.ribs[i + 1]
      // Halve the way out until the line between the two ribs meets the place.
      const side = (d: number) => {
        const [x0, z0, x1, z1] = [a.x + a.dx * d, a.z + a.dz * d, b.x + b.dx * d, b.z + b.dz * d]
        return (x1 - x0) * (z - z0) - (z1 - z0) * (x - x0)
      }
      let [p, q] = [0.01, far]
      if (side(p) > 0 === side(q) > 0) continue
      const up = side(q) > 0
      for (let k = 0; k < 40; k++) {
        const m = (p + q) / 2
        if (side(m) > 0 === up) q = m
        else p = m
      }
      const [x0, z0] = [a.x + a.dx * p, a.z + a.dz * p],
        [x1, z1] = [b.x + b.dx * p, b.z + b.dz * p],
        f = ((x - x0) * (x1 - x0) + (z - z0) * (z1 - z0)) / ((x1 - x0) ** 2 + (z1 - z0) ** 2 || 1)
      if (f >= (i ? 0 : -0.3) && f <= (i + 2 < this.ribs.length ? 1 : 1.3)) return [i + f, p]
    }
  }
}
export type Hole = { t: Point; d: Point }
export type Look = 'bench' | 'chair' | 'club' | 'floor' | 'turf' | 'ramp' | 'stair'
/** Seats, or with no rows a floor: a strip of the track between two distances, in `parts` where the track turns too sharply for one plane. */
export type Bank = { track: Track; from: End; to: End; d: Point; y: Point; rows: number; holes: Hole[]; look: Look; parts?: number }
/** The four corners of every flat piece of a strip, its holes left out. */
export function pieces({ track, from, to, d: [d0, d1], y: [y0, y1], holes, parts = 1 }: Bank): V[][] {
  const out: V[][] = [],
    level = (d: number) => y0 + ((y1 - y0) * (d - d0)) / (d1 - d0),
    first = Math.min(upto(from, d0), upto(from, d1)),
    last = Math.max(upto(to, d0), upto(to, d1))
  for (let i = track.sector(first); i <= track.sector(last - 1e-9); i++) {
    const start = i === track.sector(first) ? from : i,
      end = i === track.sector(last - 1e-9) ? to : i + 1
    const mine = holes.filter((h) => h.t[1] > upto(start, h.d[0]) && h.t[0] < upto(end, h.d[0]))
    const cuts = [...new Set([...Array.from({ length: parts + 1 }, (_, k) => d0 + ((d1 - d0) * k) / parts), ...mine.flatMap((h) => h.d).filter((d) => d > d0 && d < d1)])].sort((a, b) => a - b)
    for (let k = 1; k < cuts.length; k++) {
      const [a, b] = [cuts[k - 1], cuts[k]]
      let left: End = start
      const lay = (right: End) => {
        if (upto(right, a) - upto(left, a) < 1e-6 && upto(right, b) - upto(left, b) < 1e-6) return
        const corner = (e: End, d: number): V => {
          const [x, z] = track.at(upto(e, d), d, i)
          return [x, level(d), z]
        }
        out.push([corner(left, a), corner(right, a), corner(right, b), corner(left, b)])
      }
      for (const h of mine.filter((h) => h.d[0] <= a + 1e-6 && h.d[1] >= b - 1e-6).sort((p, q) => p.t[0] - q.t[0])) {
        lay(Math.max(i, h.t[0]))
        left = Math.min(i + 1, h.t[1])
      }
      lay(end)
    }
  }
  return out
}

/** A flat piece to stand on. */
export type Slab = { p: Point[]; a: number; b: number; c: number; look: Look; v: V[] }
export function slab(v: V[], look: Look): Slab {
  // The plane through the first corner and the two that lie furthest from it and each other.
  const [o] = v
  let best = 0,
    pair: [V, V] = [v[1], v[2]]
  for (let i = 1; i < v.length; i++)
    for (let j = i + 1; j < v.length; j++) {
      const s = Math.abs((v[i][0] - o[0]) * (v[j][2] - o[2]) - (v[i][2] - o[2]) * (v[j][0] - o[0]))
      if (s > best) [best, pair] = [s, [v[i], v[j]]]
    }
  const [q, r] = pair,
    [e, f, g, h] = [q[0] - o[0], q[2] - o[2], r[0] - o[0], r[2] - o[2]],
    k = e * h - f * g,
    b = ((q[1] - o[1]) * h - (r[1] - o[1]) * f) / k,
    c = ((r[1] - o[1]) * e - (q[1] - o[1]) * g) / k
  return { p: v.map(([x, , z]) => [x, z]), a: o[1] - b * o[0] - c * o[2], b, c, look, v }
}
export const over = (s: Slab, x: number, z: number) => s.a + s.b * x + s.c * z

export type Skin = 'concrete' | 'brick' | 'stone' | 'steel' | 'pad' | 'white' | 'glass' | 'none'
/** An upright from one level to another at each end. Rails stop bodies, not shots. */
export type Wall = { a: Point; b: Point; lo: Point; hi: Point; rail: boolean; skin: Skin }
/** A closed mass; lo is where its underside hangs, or well below the ground. A whole one has nothing to walk on above it. */
export type Block = { id: string; p: Point[]; lo: number; hi: number; skin: Skin; whole: boolean }

const square = 6,
  spare = 3
type Shelf = { slabs: Slab[]; walls: Wall[]; blocks: Block[] }
export const inside = (x: number, z: number, p: Point[]) => {
  let hit = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b] = p[i],
      [c, d] = p[j]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) hit = !hit
  }
  return hit
}
/** All the parts of a place, on shelves six metres square. */
export class Yard {
  readonly shelves: (Shelf | undefined)[]
  private wide: number
  constructor(
    readonly box: [number, number, number, number],
    readonly slabs: Slab[],
    readonly walls: Wall[],
    readonly blocks: Block[]
  ) {
    const [x0, x1, z0, z1] = box
    this.wide = Math.ceil((x1 - x0) / square)
    this.shelves = new Array(this.wide * Math.ceil((z1 - z0) / square))
    const lay = (p: Point[], reach: number, put: (s: Shelf) => void) => {
      const xs = p.map((q) => q[0]),
        zs = p.map((q) => q[1])
      for (let j = Math.max(0, Math.floor((Math.min(...zs) - reach - z0) / square)); j * square + z0 <= Math.min(z1 - 1, Math.max(...zs) + reach); j++)
        for (let i = Math.max(0, Math.floor((Math.min(...xs) - reach - x0) / square)); i < this.wide && i * square + x0 <= Math.max(...xs) + reach; i++)
          put((this.shelves[j * this.wide + i] ??= { slabs: [], walls: [], blocks: [] }))
    }
    for (const s of slabs) lay(s.p, 1.4, (q) => q.slabs.push(s))
    for (const w of walls) lay([w.a, w.b], spare, (q) => q.walls.push(w))
    for (const b of blocks) {
      lay(b.p, spare, (q) => q.blocks.push(b))
    }
  }
  shelf(x: number, z: number) {
    const [x0, x1, z0, z1] = this.box
    if (x < x0 || x >= x1 || z < z0 || z >= z1) return
    return this.shelves[Math.floor((z - z0) / square) * this.wide + Math.floor((x - x0) / square)]
  }
  /** The highest floor here that somebody at this level can step on to. */
  deck(x: number, z: number, level?: number) {
    const s = this.shelf(x, z)
    if (!s) return
    let best: number | undefined
    for (const f of s.slabs) {
      const y = over(f, x, z)
      if ((best !== undefined && y <= best) || (level !== undefined && level < y - 1.1) || !inside(x, z, f.p)) continue
      best = y
    }
    return best
  }
  /** Every floor over a place, highest first. */
  decks(x: number, z: number) {
    return (this.shelf(x, z)?.slabs ?? [])
      .filter((f) => inside(x, z, f.p))
      .map((f) => over(f, x, z))
      .sort((a, b) => b - a)
  }
  /** Whether a wall, a rail or a block stands in the way of a body with its feet at y. */
  barrier(x: number, z: number, y: number, r: number) {
    const s = this.shelf(x, z)
    if (!s) return false
    for (const { a, b, lo, hi } of s.walls) {
      const [dx, dz] = [b[0] - a[0], b[1] - a[1]],
        t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)))
      if ((x - a[0] - dx * t) ** 2 + (z - a[1] - dz * t) ** 2 >= r * r) continue
      if (y > lo[0] + (lo[1] - lo[0]) * t - 1.7 && y < hi[0] + (hi[1] - hi[0]) * t - 0.3) return true
    }
    for (const b of s.blocks) {
      if (y <= b.lo - 1.7 || y >= b.hi - 0.3) continue
      if (inside(x, z, b.p)) return true
      for (let i = 0, j = b.p.length - 1; i < b.p.length; j = i++) {
        const [c, d] = b.p[j],
          [dx, dz] = [b.p[i][0] - c, b.p[i][1] - d],
          t = Math.max(0, Math.min(1, ((x - c) * dx + (z - d) * dz) / (dx * dx + dz * dz || 1)))
        if ((x - c - dx * t) ** 2 + (z - d - dz * t) ** 2 < r * r) return true
      }
    }
    return false
  }
  /** Whether a point lies in the thickness of a wall. */
  solid(x: number, y: number, z: number) {
    for (const { a, b, lo, hi, rail } of this.shelf(x, z)?.walls ?? []) {
      if (rail) continue
      const [dx, dz] = [b[0] - a[0], b[1] - a[1]],
        t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)))
      if ((x - a[0] - dx * t) ** 2 + (z - a[1] - dz * t) ** 2 < 0.04 && y > lo[0] + (lo[1] - lo[0]) * t && y < hi[0] + (hi[1] - hi[0]) * t) return true
    }
    return false
  }
  /** Whether a floor or a wall comes between two points. */
  crosses(p: { x: number; y: number; z: number }, q: { x: number; y: number; z: number }) {
    const [x0, x1, z0, z1] = this.box
    if (Math.max(p.x, q.x) < x0 || Math.min(p.x, q.x) > x1 || Math.max(p.z, q.z) < z0 || Math.min(p.z, q.z) > z1) return false
    const [dx, dy, dz] = [q.x - p.x, q.y - p.y, q.z - p.z],
      n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (spare * 0.9)))
    let last: Shelf | undefined
    for (let i = 0; i <= n; i++) {
      const s = this.shelf(p.x + (dx * i) / n, p.z + (dz * i) / n)
      if (!s || s === last) continue
      last = s
      for (const w of s.walls) {
        if (w.rail) continue
        const [ex, ez] = [w.b[0] - w.a[0], w.b[1] - w.a[1]],
          k = dx * ez - dz * ex
        if (Math.abs(k) < 1e-9) continue
        const [fx, fz] = [w.a[0] - p.x, w.a[1] - p.z],
          t = (fx * ez - fz * ex) / k,
          u = (fx * dz - fz * dx) / k
        if (t <= 0 || t >= 1 || u < 0 || u > 1) continue
        const y = p.y + dy * t
        if (y > w.lo[0] + (w.lo[1] - w.lo[0]) * u && y < w.hi[0] + (w.hi[1] - w.hi[0]) * u) return true
      }
      for (const f of s.slabs) {
        const a = p.y - over(f, p.x, p.z),
          b = q.y - over(f, q.x, q.z)
        if (a > 0 === b > 0) continue
        const t = a / (a - b)
        if (inside(p.x + dx * t, p.z + dz * t, f.p)) return true
      }
    }
    return false
  }
}
