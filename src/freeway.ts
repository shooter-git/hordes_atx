import data from './data/freeway.json'
import type { World } from './world'

// I-35 as surveyed: the ground of the corridor (main lanes, ramps, frontage
// roads, slopes and walls) as one triangulated sheet, and every bridge deck as
// its own sheet above it. pipeline/freeway.py measures both from the 2017 USGS
// lidar. The walkers, the vehicles and the drawing all read these same sheets.
// Heights are metres above the lake datum, x is east and z is south.

const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const words = (s: string) => {
  const b = bytes(s)
  return new Uint16Array(b.buffer, 0, b.length >> 1)
}
const [ox, oz] = data.origin
const [plan, rise, base] = data.unit
const spread = (v: Uint16Array, unit: number, from: number) =>
  Float32Array.from(v, (n) => from + n * unit)

export const groundKinds = { earth: 0, main: 1, road: 2, lot: 3, wall: 4, slope: 5 } as const
export interface Sheet {
  x: Float32Array
  y: Float32Array
  z: Float32Array
  index: Uint16Array
}
export interface Deck extends Sheet {
  id: string
  name: string
  /** Road surface to girder soffit. */
  depth: number
  /** 2 for the upper decks, 1 for every other bridge. */
  level: number
  /** Whether it carries the freeway, rather than a street above the lanes. */
  freeway: boolean
  /** Points are rows of cols, each row across the deck from its first edge. */
  rows: number
  cols: number
  /** Plan of the deck, x and z. */
  outline: [number, number][]
  top(x: number, z: number): number | undefined
  underside(x: number, z: number): number | undefined
}

/** Triangles filed by plan square, for the height under a point. */
class Finder {
  // The corridor leans across its frame, so most squares of a row lie outside:
  // each row files only those from its first to its last.
  private rows: Int32Array
  private first: Uint16Array
  private start: Uint32Array
  private list: Uint16Array | Uint32Array
  private x0 = Infinity
  private z0 = Infinity
  private across: number
  private down: number
  constructor(
    private s: Sheet,
    private size = 4
  ) {
    let x1 = -Infinity,
      z1 = -Infinity
    for (let i = 0; i < s.x.length; i++) {
      this.x0 = Math.min(this.x0, s.x[i])
      this.z0 = Math.min(this.z0, s.z[i])
      x1 = Math.max(x1, s.x[i])
      z1 = Math.max(z1, s.z[i])
    }
    this.across = Math.floor((x1 - this.x0) / size) + 1
    this.down = Math.floor((z1 - this.z0) / size) + 1
    const each = (use: (j: number, i0: number, i1: number, t: number) => void) => {
      for (let t = 0; t < s.index.length; t += 3) {
        const a = s.index[t],
          b = s.index[t + 1],
          c = s.index[t + 2]
        const i0 = Math.floor((Math.min(s.x[a], s.x[b], s.x[c]) - this.x0) / size),
          i1 = Math.floor((Math.max(s.x[a], s.x[b], s.x[c]) - this.x0) / size),
          j0 = Math.floor((Math.min(s.z[a], s.z[b], s.z[c]) - this.z0) / size),
          j1 = Math.floor((Math.max(s.z[a], s.z[b], s.z[c]) - this.z0) / size)
        for (let j = j0; j <= j1; j++) use(j, i0, i1, t)
      }
    }
    const first = new Uint16Array(this.down).fill(65535),
      last = new Int32Array(this.down).fill(-1)
    each((j, i0, i1) => {
      if (i0 < first[j]) first[j] = i0
      if (i1 > last[j]) last[j] = i1
    })
    // Where each row's squares begin; the next row's beginning ends them.
    this.rows = new Int32Array(this.down + 1)
    for (let j = 0; j < this.down; j++) this.rows[j + 1] = this.rows[j] + Math.max(0, last[j] - first[j] + 1)
    this.first = first
    const count = new Uint32Array(this.rows[this.down] + 1)
    each((j, i0, i1) => {
      const from = this.rows[j] - first[j]
      for (let i = i0; i <= i1; i++) count[from + i + 1]++
    })
    for (let k = 1; k < count.length; k++) count[k] += count[k - 1]
    this.start = count
    // Triangles by number: three times that, their first index, may not fit in 16 bits.
    const total = count[count.length - 1]
    this.list = s.index.length <= 65536 * 3 ? new Uint16Array(total) : new Uint32Array(total)
    const at = count.slice()
    each((j, i0, i1, t) => {
      const from = this.rows[j] - first[j]
      for (let i = i0; i <= i1; i++) this.list[at[from + i]++] = t / 3
    })
  }
  private inside(t: number, x: number, z: number) {
    const { s } = this
    const a = s.index[t],
      b = s.index[t + 1],
      c = s.index[t + 2]
    const ux = s.x[b] - s.x[a],
      uz = s.z[b] - s.z[a],
      vx = s.x[c] - s.x[a],
      vz = s.z[c] - s.z[a],
      d = ux * vz - uz * vx
    if (!d) return
    const px = x - s.x[a],
      pz = z - s.z[a]
    const v = (px * vz - pz * vx) / d,
      w = (ux * pz - uz * px) / d
    if (v < -1e-4 || w < -1e-4 || v + w > 1.0001) return
    return s.y[a] + (s.y[b] - s.y[a]) * v + (s.y[c] - s.y[a]) * w
  }
  /** The triangle's first index is kept, so kind() can follow height(). */
  hit = -1
  // The last few answers: a walker asks about the same point several times.
  private asked = new Float64Array(16).fill(NaN)
  private answers: (number | undefined)[] = Array(8).fill(undefined)
  private hits = new Int32Array(8)
  private turn = 0
  height(x: number, z: number) {
    for (let k = 0; k < 8; k++)
      if (this.asked[k * 2] === x && this.asked[k * 2 + 1] === z) {
        this.hit = this.hits[k]
        return this.answers[k]
      }
    const y = this.search(x, z),
      k = (this.turn = (this.turn + 1) & 7)
    this.asked[k * 2] = x
    this.asked[k * 2 + 1] = z
    this.answers[k] = y
    this.hits[k] = this.hit
    return y
  }
  private search(x: number, z: number) {
    const i = Math.floor((x - this.x0) / this.size),
      j = Math.floor((z - this.z0) / this.size)
    this.hit = -1
    if (i < 0 || j < 0 || i >= this.across || j >= this.down) return
    const k = this.rows[j] + i - this.first[j]
    if (k < this.rows[j] || k >= this.rows[j + 1]) return
    for (let n = this.start[k]; n < this.start[k + 1]; n++) {
      const t = this.list[n] * 3,
        y = this.inside(t, x, z)
      if (y !== undefined) {
        this.hit = t
        return y
      }
    }
  }
}

const read = (g: { x: string; y: string; z: string }) => ({
  x: spread(words(g.x), plan, ox),
  y: spread(words(g.y), rise, base),
  z: spread(words(g.z), plan, oz),
})

/** The ground sheet, with what each triangle is made of. */
export const freewaySheet: Sheet & { kind: Uint8Array } = {
  ...read(data.ground),
  index: words(data.ground.index),
  kind: bytes(data.ground.kind),
}
const floor = new Finder(freewaySheet, 2)

/**
 * An approach slab at each end of a bridge. The survey's sheet sinks beside an
 * abutment within a metre or two, so carry the deck on to the first firm
 * ground beyond, where its edge meets the road.
 */
function approach(p: { x: Float32Array; y: Float32Array; z: Float32Array }, cols: number) {
  const row = (r: number) =>
    Array.from({ length: cols }, (_, c) => [p.x[r * cols + c], p.y[r * cols + c], p.z[r * cols + c]])
  const rows = p.x.length / cols
  const reach = (end: number[][], inner: number[][]) => {
    const out = end.map(([x, , z], c) => {
      const l = Math.hypot(x - inner[c][0], z - inner[c][2])
      return [(x - inner[c][0]) / l, (z - inner[c][2]) / l]
    })
    const firm = (c: number, e: number) => {
      const [x, y, z] = end[c],
        [u, v] = out[c]
      const h = [e, e + 0.7].map((t) => floor.height(x + u * t, z + v * t))
      const kind = floor.hit < 0 ? groundKinds.wall : freewaySheet.kind[floor.hit / 3]
      if (h[0] === undefined || h[1] === undefined || kind === groundKinds.wall) return
      return Math.abs(h[0] - y) < 0.1 + e * 0.055 && Math.abs(h[0] - h[1]) < 0.12 ? h[0] : undefined
    }
    let best: { e: number; y: (number | undefined)[]; n: number } | undefined
    for (let e = 1.5; e <= 8; e += 0.5) {
      const y = end.map((_, c) => firm(c, e)),
        n = y.filter((h) => h !== undefined).length
      if (n > (best?.n ?? Math.floor(cols * 0.3))) best = { e, y, n }
    }
    if (!best) return
    const { e, y } = best
    return end.map(([x, h, z], c) => {
      const near = y.map((v, k) => [Math.abs(k - c), v] as const).filter((v) => v[1] !== undefined)
      return [x + out[c][0] * e, (near.sort((a, b) => a[0] - b[0])[0][1] ?? h) + 0.012, z + out[c][1] * e]
    })
  }
  const all = Array.from({ length: rows }, (_, r) => row(r))
  const first = reach(all[0], all[1]),
    last = reach(all[rows - 1], all[rows - 2])
  if (first) all.unshift(first)
  if (last) all.push(last)
  const flat = all.flat()
  const pick = (k: number) => Float32Array.from(flat, (v) => v[k])
  return { rows: all.length, x: pick(0), y: pick(1), z: pick(2) }
}

/** Every bridge, north to south, with its top and underside. */
export const structures: Deck[] = data.decks.map((k) => {
  const { rows, ...points } = approach(read(k), k.cols),
    index: number[] = []
  const at = (r: number, c: number) => r * k.cols + c
  for (let r = 0; r + 1 < rows; r++)
    for (let c = 0; c + 1 < k.cols; c++) {
      const a = at(r, c),
        b = at(r, c + 1),
        d = at(r + 1, c),
        e = at(r + 1, c + 1)
      index.push(a, b, d, b, e, d)
    }
  const sheet = { ...points, index: Uint16Array.from(index) }
  const [a, b, c] = index
  const turn =
    (sheet.x[b] - sheet.x[a]) * (sheet.z[c] - sheet.z[a]) -
    (sheet.z[b] - sheet.z[a]) * (sheet.x[c] - sheet.x[a])
  if (turn > 0)
    for (let i = 0; i < index.length; i += 3)
      [sheet.index[i + 1], sheet.index[i + 2]] = [index[i + 2], index[i + 1]]
  const find = new Finder(sheet)
  const outline: [number, number][] = []
  const put = (r: number, q: number) => outline.push([sheet.x[at(r, q)], sheet.z[at(r, q)]])
  for (let q = 0; q < k.cols; q++) put(0, q)
  for (let r = 1; r < rows; r++) put(r, k.cols - 1)
  for (let q = k.cols - 2; q >= 0; q--) put(rows - 1, q)
  for (let r = rows - 2; r > 0; r--) put(r, 0)
  return {
    ...sheet,
    id: k.id,
    name: k.name,
    depth: k.depth,
    level: k.level,
    freeway: k.under === 'n',
    rows,
    cols: k.cols,
    outline,
    top: (x, z) => find.height(x, z),
    underside: (x, z) => {
      const y = find.height(x, z)
      return y === undefined ? undefined : y - k.depth
    },
  }
})

const terrainCells = new Set<number>()
{
  const c = words(data.cells)
  for (let i = 0; i < c.length; i += 2) terrainCells.add(c[i] * 4096 + c[i + 1])
}
/** Whether this module owns a 10 m square of the terrain grid (column, row). */
export const freewayCell = (column: number, row: number) => terrainCells.has(column * 4096 + row)

export const hasFreeway = (world: World) =>
  world.roads.some((r) => r.name === 'N IH 35 UPPER DECK SB' || r.name === 'N IH 35 SB')

/** The surface on the earth: lanes, slopes, streets below the bridges. */
export function freewayFloor(x: number, z: number) {
  if (x < 100 || x > 1700 || z < -1540 || z > 3260) return
  return floor.height(x, z)
}
/** What the ground is made of there; see groundKinds. */
export function freewayKind(x: number, z: number) {
  if (freewayFloor(x, z) === undefined) return
  return freewaySheet.kind[floor.hit / 3]
}
/** Within the corridor's ground or on one of its bridges. */
export const byFreeway = (x: number, z: number) => freewayGround(x, z) !== undefined

// Bridges by 16 m square, so that the rest of the city never asks them.
const over: (Deck[] | undefined)[] = []
const square = (x: number, z: number) => Math.floor(x / 16) * 320 + Math.floor(z / 16) + 100
for (const deck of structures)
  for (let t = 0; t < deck.index.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => deck.index[t + k])
    for (
      let x = Math.floor(Math.min(deck.x[a], deck.x[b], deck.x[c]) / 16);
      x <= Math.floor(Math.max(deck.x[a], deck.x[b], deck.x[c]) / 16);
      x++
    )
      for (
        let z = Math.floor(Math.min(deck.z[a], deck.z[b], deck.z[c]) / 16);
        z <= Math.floor(Math.max(deck.z[a], deck.z[b], deck.z[c]) / 16);
        z++
      ) {
        const k = square(x * 16 + 1, z * 16 + 1)
        const list = (over[k] ??= [])
        if (!list.includes(deck)) list.push(deck)
      }
  }
const none: Deck[] = []

/** How far a body may step up on to a surface. */
export const freewayStep = 0.6

/** Tops of the bridges over a point, highest first. */
export function freewayDecks(x: number, z: number) {
  const out: { deck: Deck; y: number }[] = []
  if (x < 100 || x > 1700 || z < -1540 || z > 3260) return out
  for (const deck of over[square(x, z)] ?? none) {
    const y = deck.top(x, z)
    if (y !== undefined) out.push({ deck, y })
  }
  return out.sort((a, b) => b.y - a.y)
}

/**
 * The surface that carries a body at height y: the highest one it has not
 * passed below. Without y, the topmost. Undefined off the corridor.
 */
export function freewayGround(x: number, z: number, y?: number): number | undefined {
  if (x < 100 || x > 1700 || z < -1540 || z > 3260) return
  let best = floor.height(x, z)
  for (const deck of over[square(x, z)] ?? none) {
    const top = deck.top(x, z)
    if (top === undefined || (y !== undefined && top > y + freewayStep)) continue
    if (best === undefined || top > best) best = top
  }
  return best
}

/** The lowest soffit above a body standing at y, for headroom. */
export function freewayCeiling(x: number, z: number, y: number) {
  let low: number | undefined
  for (const { deck, y: top } of freewayDecks(x, z)) {
    if (top <= y + freewayStep) continue
    const soffit = top - deck.depth
    if (low === undefined || soffit < low) low = soffit
  }
  return low
}
