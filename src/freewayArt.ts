import * as T from 'three'
import data from './data/freeway.json'
import {
  freewayCeiling,
  freewayCell,
  freewayDecks,
  freewayFloor,
  freewayKind,
  freewaySheet,
  groundKinds,
  structures,
  type Deck,
} from './freeway'
import {
  bents,
  breaches,
  caps,
  columns,
  deckEdge,
  fences,
  freewayAt,
  freewayLamps,
  freewayStation,
  gantries,
  gantryFrame,
  medianAt,
  type Point3,
} from './freewayPlan'
import { laneLines } from './freewayLanes'
import { clearances, freewaySigns, signCells, signStreets } from './freewaySigns'
import { freewaySignals } from './freewaySignals'
import { mast } from './junction'
import { hash, Batch } from './mesh'
import { streetLit } from './poolLight'
import type { Point, Road, World } from './world'

// Drawing I-35: the surveyed ground sheet, the decks with their girders, bents
// and columns, barriers, paint, gantries, lamps and what is left beneath the
// bridges. It is cut into 240 m lengths, each built when the camera comes
// near. Farther off one light mesh stands for the whole freeway.

const long = 240
const lengths = Math.ceil(4800 / long)
const chunkOf = (s: number) => Math.min(lengths - 1, Math.max(0, Math.floor(s / long)))
const { earth, main, road, lot, wall, slope } = groundKinds

/** Quads with their own shade at each corner. */
class Stone extends Batch {
  face(
    a: Point3,
    b: Point3,
    c: Point3,
    d: Point3,
    color: number,
    k: number | number[] = 1,
    uv?: number[][]
  ) {
    const i = this.pos.length / 3,
      shade = typeof k === 'number' ? [k, k, k, k] : k
    ;[a, b, c, d].forEach((p, n) => this.vertex(...p, color, uv?.[n][0] ?? 0, uv?.[n][1] ?? 0, shade[n]))
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  /** A face to be seen from below. */
  ceiling(a: Point3, b: Point3, c: Point3, d: Point3, color: number, k: number | number[] = 1) {
    this.floor(a, b, c, d, color, k)
    this.idx.push(...this.idx.splice(-6).reverse())
  }
  /** A face to be seen from above, whichever way its corners run. */
  floor(
    a: Point3,
    b: Point3,
    c: Point3,
    d: Point3,
    color: number,
    k: number | number[] = 1,
    uv?: number[][]
  ) {
    this.face(a, b, c, d, color, k, uv)
    const up = (c[0] - a[0]) * (b[2] - a[2]) - (b[0] - a[0]) * (c[2] - a[2])
    if (up < 0) this.idx.push(...this.idx.splice(-6).reverse())
  }
}
type Bin = {
  stone: Stone
  deck: Stone
  paint: Stone
  marks: Stone
  lights: Batch
  signs: Stone
  top: Stone
}
const bin = (): Bin => ({
  stone: new Stone(),
  deck: new Stone(),
  paint: new Stone(),
  marks: new Stone(),
  lights: new Batch(),
  signs: new Stone(),
  top: new Stone(),
})

// ---- Light beneath the decks ----
/** How much sky reaches a point below a bridge, 1 in the open. */
export function gloom(x: number, y: number, z: number) {
  const lid = freewayCeiling(x, z, y)
  if (lid === undefined) return 1
  let open = 0
  for (const r of [2.5, 6, 11])
    for (let i = 0; i < 8; i++)
      if (
        freewayCeiling(x + Math.cos((i * Math.PI) / 4) * r, z + Math.sin((i * Math.PI) / 4) * r, y) ===
        undefined
      )
        open++
  return Math.min(1, 0.36 + (open / 24) * 0.95 + Math.max(0, lid - y - 4) * 0.02)
}

// ---- The ground sheet ----
interface Ground {
  normal: Float32Array
  /** Of the pavement alone, so that a road does not shade off into its bank. */
  flat: Float32Array
  shade: Float32Array
  /** The sheet meets the terrain here. */
  rim: Uint8Array
  chunk: Uint8Array
  /** What each triangle is drawn as. */
  look: Uint8Array
}
/** The surveyed sheet as drawn, with the edges of the paved slopes cut in. */
let drawn: {
  x: ArrayLike<number>
  y: ArrayLike<number>
  z: ArrayLike<number>
  index: ArrayLike<number>
  kind: ArrayLike<number>
} = freewaySheet
/** The surveyed point that each cut point lies nearest, for the far mesh. */
const cuts: number[] = []
/** Where a street's pavement meets the verge. */
const kerbs: [number, number, number][] = []
let prepared: Ground | undefined
/** Edges where the sheet meets the terrain, by their two points. */
const rims = new Set<number>()
const ground = () => prepared!
/** The triangles of each length of road. */
let members: Uint32Array[] = []
const squares = new Map<number, number>()
/** The length of road at a place, to the nearest four metres. */
function lengthAt(x: number, z: number) {
  const i = Math.round(x / 4),
    j = Math.round(z / 4),
    k = i * 4096 + j
  let c = squares.get(k)
  if (c === undefined) squares.set(k, (c = chunkOf(freewayStation(i * 4, j * 4)?.s ?? 0)))
  return c
}
/** Steep ground away from any built wall is only a steep bank. */
function facings() {
  const built = new Set<number>()
  for (const line of data.walls as [number, number][][])
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]],
        n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.4)
      for (let k = 0; k <= n; k++) {
        const u = Math.floor(a[0] + ((b[0] - a[0]) * k) / n),
          v = Math.floor(a[1] + ((b[1] - a[1]) * k) / n) + 2000
        for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) built.add((u + p) * 8192 + v + q)
      }
    }
  return (x: number, z: number) => built.has(Math.floor(x) * 8192 + Math.floor(z) + 2000)
}
/**
 * Paved slopes below the ends of each bridge, cut along straight edges. Where
 * the surveyed triangles are loose ground they are split at that edge, so the
 * paving does not end in their teeth. The surface itself stays the same.
 */
const paving = { reach: 17, beside: 1.3, behind: 0.8 }
function* pave(built: (x: number, z: number) => boolean): Generator<void> {
  const s = freewaySheet,
    x = Array.from(s.x),
    y = Array.from(s.y),
    z = Array.from(s.z),
    index = Array.from(s.index),
    kind = Array.from(s.kind)
  const loose = (t: number) => {
    if (kind[t] === earth) return true
    if (kind[t] !== wall) return false
    const [a, b, c] = [index[t * 3], index[t * 3 + 1], index[t * 3 + 2]]
    return !built((x[a] + x[b] + x[c]) / 3, (z[a] + z[b] + z[c]) / 3)
  }
  const soft: number[] = []
  for (let t = 0; t < kind.length; t++) {
    if (t % 6000 === 0) yield
    if (!loose(t)) continue
    kind[t] = earth
    soft.push(t)
  }
  for (const deck of structures) {
    const last = deck.rows - 1
    for (const end of [0, last]) {
      yield
      const row = end ? last - 1 : 1,
        at = (r: number, c: number): Point => [deck.x[r * deck.cols + c], deck.z[r * deck.cols + c]]
      const [a, b] = [at(end, 0), at(end, deck.cols - 1)],
        [u, v] = [at(row, 0), at(row, deck.cols - 1)]
      // Inwards along either side, and square to the end of the slab.
      const line = (p: Point, q: Point, to: Point) => {
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1,
          n: Point = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l],
          sign = (to[0] - p[0]) * n[0] + (to[1] - p[1]) * n[1] < 0 ? -1 : 1
        return (x: number, z: number) => ((x - p[0]) * n[0] + (z - p[1]) * n[1]) * sign
      }
      const into = line(a, b, [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]),
        left = line(a, u, b),
        right = line(b, v, a)
      const outside = (x: number, z: number) => {
        const d = into(x, z)
        return Math.max(
          d - paving.reach,
          -paving.behind - d,
          -paving.beside - left(x, z),
          -paving.beside - right(x, z)
        )
      }
      const [mx, mz] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
        far = Math.hypot(a[0] - b[0], a[1] - b[1]) / 2 + paving.reach + 8
      const splits = new Map<number, number>()
      for (let n = 0, count = soft.length; n < count; n++) {
        const t = soft[n]
        if (kind[t] !== earth) continue
        const tri = [index[t * 3], index[t * 3 + 1], index[t * 3 + 2]]
        if (Math.abs(x[tri[0]] - mx) > far || Math.abs(z[tri[0]] - mz) > far) continue
        const f = tri.map((i) => outside(x[i], z[i]))
        if (f.every((q) => q >= 0)) continue
        if (f.every((q) => q <= 0)) {
          kind[t] = slope
          continue
        }
        const parts: [number[], number[]] = [[], []]
        for (let e = 0; e < 3; e++) {
          const [p, q] = [tri[e], tri[(e + 1) % 3]],
            [g, h] = [f[e], f[(e + 1) % 3]]
          if (g <= 0) parts[0].push(p)
          if (g >= 0) parts[1].push(p)
          if (g * h >= 0) continue
          const key = Math.min(p, q) * 65536 + Math.max(p, q)
          let m = splits.get(key)
          if (m === undefined) {
            const k = g / (g - h)
            splits.set(key, (m = x.length))
            const near = k < 0.5 ? p : q
            cuts.push(cuts[near - freewaySheet.x.length] ?? near)
            x.push(x[p] + (x[q] - x[p]) * k)
            y.push(y[p] + (y[q] - y[p]) * k)
            z.push(z[p] + (z[q] - z[p]) * k)
          }
          parts[0].push(m)
          parts[1].push(m)
        }
        let slot: number | undefined = t
        for (const [inside, poly] of parts.entries())
          for (let i = 2; i < poly.length; i++) {
            const to: number = slot ?? kind.length
            slot = undefined
            index.splice(to * 3, 3, poly[0], poly[i - 1], poly[i])
            kind[to] = inside ? earth : slope
            if (inside && to !== t) soft.push(to)
          }
      }
    }
  }
  drawn = {
    x: new Float64Array(x),
    y: new Float64Array(y),
    z: new Float64Array(z),
    index: x.length <= 65536 ? new Uint16Array(index) : new Uint32Array(index),
    kind: new Uint8Array(kind),
  }
}
function* survey(): Generator<void> {
  if (prepared) return
  const built = facings()
  yield* pave(built)
  const { x, y, z, index, kind } = drawn
  const n = x.length,
    normal = new Float32Array(n * 3),
    flat = new Float32Array(n * 3),
    paved = (k: number) => k === main || k === road || k === lot,
    edges = new Map<number, number>(),
    look = Uint8Array.from(kind),
    rim = new Uint8Array(n),
    chunk = new Uint8Array(index.length / 3)
  for (let t = 0; t < index.length; t += 3) {
    if (t % 12000 === 0) yield
    const [a, b, c] = [index[t], index[t + 1], index[t + 2]]
    for (const [p, q] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      const k = Math.min(p, q) * 65536 + Math.max(p, q)
      const other = edges.get(k)
      edges.set(k, other === undefined ? t / 3 : -1 - other)
      if (other === undefined) continue
      const [one, two] = [kind[t / 3], kind[other]]
      if (
        (one === road && (two === earth || two === slope)) ||
        (two === road && (one === earth || one === slope))
      )
        kerbs.push([p, q, one === road ? other : t / 3])
    }
    chunk[t / 3] = lengthAt((x[a] + x[b] + x[c]) / 3, (z[a] + z[b] + z[c]) / 3)
    const ux = x[b] - x[a],
      uy = y[b] - y[a],
      uz = z[b] - z[a],
      vx = x[c] - x[a],
      vy = y[c] - y[a],
      vz = z[c] - z[a]
    let nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx
    if (ny < 0) [nx, ny, nz] = [-nx, -ny, -nz]
    for (const to of paved(kind[t / 3]) ? [normal, flat] : [normal])
      for (const p of [a, b, c]) {
        to[p * 3] += nx
        to[p * 3 + 1] += ny
        to[p * 3 + 2] += nz
      }
  }
  for (const [k, first] of edges)
    if (first >= 0) {
      rims.add(k)
      rim[Math.floor(k / 65536)] = 1
      rim[k % 65536] = 1
    }
  const shade = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    if (i % 1500 === 0) yield
    for (const to of [normal, flat]) {
      const l = Math.hypot(to[i * 3], to[i * 3 + 1], to[i * 3 + 2])
      // Pavement is never steep; a sliver beside a wall may look it.
      const sound = l && (to === normal || to[i * 3 + 1] / l > 0.7)
      for (let k = 0; k < 3; k++) to[i * 3 + k] = sound ? to[i * 3 + k] / l : k === 1 ? 1 : 0
    }
    shade[i] = gloom(x[i], y[i], z[i])
  }
  const each = new Uint32Array(lengths)
  for (const c of chunk) each[c]++
  members = Array.from(each, (n) => new Uint32Array(n))
  each.fill(0)
  chunk.forEach((c, t) => (members[c][each[c]++] = t))
  prepared = { normal, flat, shade, rim, chunk, look }
}
const tint = new T.Color()
const surfaceColor: Record<number, number> = {
  [main]: 0xf2f0ec,
  [road]: 0xd9dade,
  [lot]: 0xc4c2be,
  [wall]: 0xb4ac9d,
  [slope]: 0xa8a294,
  [earth]: 0x7d6d55,
}
/** Triangles of some kinds, with the sheet's own normals. */
function sheet(part: number, pick: (t: number, kind: number) => boolean, colored: boolean) {
  const { x, y, z, index } = drawn
  const { normal, flat: level, shade, rim, look: kind } = ground()
  const pos: number[] = [],
    nor: number[] = [],
    uv: number[] = [],
    rgb: number[] = [],
    idx: number[] = []
  const seen = new Map<number, number>()
  for (const t of members[part]) {
    const k = kind[t]
    if (!pick(t, k)) continue
    const tri = [index[t * 3], index[t * 3 + 1], index[t * 3 + 2]]
    const [a, b, c] = tri
    const up = (z[b] - z[a]) * (x[c] - x[a]) - (x[b] - x[a]) * (z[c] - z[a])
    // A wall is lit by its own face; everything else is smooth.
    let flat: number[] | undefined
    if (k === wall) {
      const u = [x[b] - x[a], y[b] - y[a], z[b] - z[a]],
        v = [x[c] - x[a], y[c] - y[a], z[c] - z[a]]
      flat = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
      const l = Math.hypot(...flat) || 1,
        sign = flat[1] < 0 ? -1 : 1
      flat = flat.map((q) => (q * sign) / l)
      // Lidar leans a wall by its point spacing. Light it as if upright.
      flat[1] *= 0.25
      // Along the road or across it: a wall keeps to one line, whatever the
      // small triangles of its face do.
      const here = freewayStation((x[a] + x[b] + x[c]) / 3, (z[a] + z[b] + z[c]) / 3)
      if (here) {
        const axis = freewayAt(here.s),
          on = flat[0] * axis.dx + flat[2] * axis.dz,
          by = flat[0] * axis.dz - flat[2] * axis.dx
        flat =
          Math.abs(by) > Math.abs(on)
            ? [axis.dz * Math.sign(by), 0.12, -axis.dx * Math.sign(by)]
            : [axis.dx * Math.sign(on), 0.12, axis.dz * Math.sign(on)]
      }
      const m = Math.hypot(...flat) || 1
      flat = flat.map((q) => q / m)
    }
    if (up < 0) tri.reverse()
    const first = idx.length
    for (const i of tri) {
      const id = i * 8 + k
      let at = flat ? undefined : seen.get(id)
      if (at === undefined) {
        at = pos.length / 3
        if (!flat) seen.set(id, at)
        // Below the slab that carries a bridge on to firm ground.
        const under =
          k === main || k === road || k === slope || k === earth
            ? freewayDecks(x[i], z[i]).some((d) => d.y - y[i] < 0.3 && d.y - y[i] > -0.15)
            : false
        pos.push(x[i], y[i] - (rim[i] ? 0.085 : under ? 0.16 : 0), z[i])
        if (flat) nor.push(...flat)
        else {
          const from = k === earth || k === slope ? normal : level
          nor.push(from[i * 3], from[i * 3 + 1], from[i * 3 + 2])
        }
        if (k === wall) {
          // Cast panels run on along the wall, or across it at a bridge end.
          const at = freewayStation(x[i], z[i]),
            axis = freewayAt(at?.s ?? 0)
          uv.push(
            9000 +
              (Math.abs(flat![0] * axis.dx + flat![2] * axis.dz) < 0.7 ? (at?.s ?? 0) : (at?.d ?? 0)),
            y[i] + 20
          )
        } else if (k === earth && !colored) uv.push(x[i] / 8, z[i] / 8)
        else uv.push(x[i] / 6, z[i] / 6)
        if (colored) {
          tint.setHex(surfaceColor[k])
          // Pale with dust under the decks, where rain never washes it.
          const dim = k === main || k === road || k === lot ? 1 + (1 - shade[i]) * 0.8 : shade[i] ** 0.6
          rgb.push(tint.r * dim, tint.g * dim, tint.b * dim)
        }
      }
      idx.push(at)
    }
    // A skirt where the terrain, which dips below its own streets, begins.
    for (let e = 0; e < 3; e++) {
      const [p, q] = [tri[e], tri[(e + 1) % 3]]
      if (!rims.has(Math.min(p, q) * 65536 + Math.max(p, q))) continue
      const [i, j] = [idx[first + e], idx[first + ((e + 1) % 3)]]
      // The sheet runs out into the lower land and streets beyond, with an
      // upright face behind to close the corners.
      const [ex, ez] = [x[q] - x[p], z[q] - z[p]],
        l = Math.hypot(ex, ez) || 1,
        o = tri[(e + 2) % 3],
        away = (x[o] - x[p]) * ez - (z[o] - z[p]) * ex > 0 ? -1 : 1,
        loose = k === earth || k === slope,
        per = k === earth && !colored ? 8 : 6
      for (const [out, drop] of k === wall
        ? [[0, 0.7]]
        : [
            [0, 0.7],
            [loose ? 1.5 : 3, loose ? 0.55 : 0.32],
          ]) {
        const [ox, oz] = [(ez * out * away) / l, (-ex * out * away) / l],
          n = pos.length / 3
        for (const v of [i, j]) {
          pos.push(pos[v * 3] + ox, pos[v * 3 + 1] - drop, pos[v * 3 + 2] + oz)
          nor.push(nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2])
          // The texture carries on, rather than smearing down the face.
          uv.push(
            uv[v * 2] + (ox || (ez * away * 0.7) / l) / per,
            uv[v * 2 + 1] + (oz || (-ex * away * 0.7) / l) / per
          )
          const d = out ? 1 : 0.8
          if (colored) rgb.push(rgb[v * 3] * d, rgb[v * 3 + 1] * d, rgb[v * 3 + 2] * d)
        }
        idx.push(i, n, j, j, n, n + 1)
      }
    }
  }
  if (!idx.length) return
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  if (colored) g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setIndex(idx)
  g.computeBoundingSphere()
  return g
}
const dark = (t: number) => {
  const { index } = drawn,
    { shade } = ground()
  return shade[index[t * 3]] + shade[index[t * 3 + 1]] + shade[index[t * 3 + 2]] < 2.7
}

// ---- Lines and sections ----
type Mark = (p: Point3) => Bin
const middle = (a: Point3, b: Point3): Point3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]
function ribbon(into: (p: Point3) => Stone, line: Point3[], width: number, color: number, lift: number) {
  const side = line.map((_, i) => {
    const a = line[Math.max(0, i - 1)],
      b = line[Math.min(line.length - 1, i + 1)],
      l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1
    return [(-(b[2] - a[2]) / l) * width * 0.5, ((b[0] - a[0]) / l) * width * 0.5]
  })
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]],
      [u, v] = [side[i - 1], side[i]],
      k = gloom(...middle(a, b))
    into(a).floor(
      [a[0] - u[0], a[1] + lift, a[2] - u[1]],
      [a[0] + u[0], a[1] + lift, a[2] + u[1]],
      [b[0] + v[0], b[1] + lift, b[2] + v[1]],
      [b[0] - v[0], b[1] + lift, b[2] - v[1]],
      color,
      k
    )
  }
}
/** Stains and form marks follow the length of a member: metres along it and up. */
const cast = (from: number, to: number, a: Point3, b: Point3, c: Point3, d: Point3) => [
  [from, a[1]],
  [to, b[1]],
  [to, c[1]],
  [from, d[1]],
]
/** A section carried along a line, capped at both ends. */
function extrude(at: Mark, line: Point3[], section: [number, number][], color: number, shade = 1) {
  const rim = line.map((p, i) => {
    const a = line[Math.max(0, i - 1)],
      b = line[Math.min(line.length - 1, i + 1)],
      l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1,
      nx = -(b[2] - a[2]) / l,
      nz = (b[0] - a[0]) / l
    return section.map(([d, h]): Point3 => [p[0] + nx * d, p[1] + h, p[2] + nz * d])
  })
  let run = 1000
  for (let i = 1; i < line.length; i++) {
    const k = shade * gloom(line[i][0], line[i][1] + 0.3, line[i][2]),
      g = at(line[i - 1]).stone,
      from = run
    run += Math.hypot(line[i][0] - line[i - 1][0], line[i][2] - line[i - 1][2])
    for (let j = 1; j < section.length; j++)
      g.face(
        rim[i - 1][j - 1],
        rim[i][j - 1],
        rim[i][j],
        rim[i - 1][j],
        color,
        [
          k * (section[j - 1][1] < 0.1 ? 0.7 : 1),
          k * (section[j - 1][1] < 0.1 ? 0.7 : 1),
          k * (section[j][1] < 0.1 ? 0.7 : 1),
          k * (section[j][1] < 0.1 ? 0.7 : 1),
        ],
        cast(from, run, rim[i - 1][j - 1], rim[i][j - 1], rim[i][j], rim[i - 1][j])
      )
  }
  for (const [i, p] of [
    [0, line[0]],
    [line.length - 1, line[line.length - 1]],
  ] as const) {
    const g = at(p).stone,
      n = section.length
    for (let j = 1; j < n - 1; j++)
      g.face(rim[i][0], rim[i][j], rim[i][j + 1], rim[i][0], color, shade * 0.9)
  }
}
const jersey: [number, number][] = [
  [-0.3, -0.05],
  [-0.3, 0.08],
  [-0.15, 0.33],
  [-0.08, 0.81],
  [0.08, 0.81],
  [0.15, 0.33],
  [0.3, 0.08],
  [0.3, -0.05],
]
const parapet: [number, number][] = [
  [-0.2, -0.05],
  [-0.12, 0.34],
  [-0.1, 0.86],
  [0.1, 0.86],
  [0.12, 0.34],
  [0.2, -0.05],
]
const coping: [number, number][] = [
  [-0.36, -0.25],
  [-0.36, 0.06],
  [-0.12, 0.3],
  [-0.1, 0.81],
  [0.1, 0.81],
  [0.12, 0.3],
  [0.36, 0.06],
  [0.36, -0.25],
]

function* barriers(at: Mark): Generator<void> {
  for (const [n, f] of fences.entries()) {
    if (n % 6 === 0) yield
    if (f.kind === 'rail') {
      // A steel beam on timber posts.
      const up = (h: number) => f.line.map(([x, y, z]): Point3 => [x, y + h, z])
      for (const [h, w] of [
        [0.46, 0.05],
        [0.58, 0.09],
        [0.7, 0.05],
      ]) {
        const line = up(h)
        for (let i = 1; i < line.length; i++) {
          const [a, b] = [line[i - 1], line[i]]
          at(a).paint.face(
            [a[0], a[1] - 0.06, a[2]],
            [b[0], b[1] - 0.06, b[2]],
            [b[0], b[1] + 0.06, b[2]],
            [a[0], a[1] + 0.06, a[2]],
            0x9aa0a1,
            0.8 + w
          )
        }
      }
      for (let i = 1; i < f.line.length; i++)
        for (const t of [0, 0.5]) {
          const [a, b] = [f.line[i - 1], f.line[i]]
          at(a).paint.box(
            0x6d5b45,
            a[0] + (b[0] - a[0]) * t,
            a[1] + (b[1] - a[1]) * t + 0.36,
            a[2] + (b[2] - a[2]) * t,
            0.16,
            0.74,
            0.16
          )
        }
      continue
    }
    const section = f.kind === 'parapet' ? parapet : f.median ? jersey : coping
    extrude(at, f.line, section, f.kind === 'parapet' ? 0xb9b4a8 : f.median ? 0xaaa79f : 0xb6afa2, 0.96)
  }
}

// ---- Decks ----
const rowAt = (d: Deck, r: number, f: number): Point3 => {
  const c = Math.min(d.cols - 2, Math.floor(f * (d.cols - 1))),
    t = f * (d.cols - 1) - c,
    i = r * d.cols + c
  return [
    d.x[i] + (d.x[i + 1] - d.x[i]) * t,
    d.y[i] + (d.y[i + 1] - d.y[i]) * t,
    d.z[i] + (d.z[i + 1] - d.z[i]) * t,
  ]
}
const drop = (p: Point3, h: number): Point3 => [p[0], p[1] - h, p[2]]
const slab = 0.24
const pour = 0xa7a196,
  deckTop = 0x8f8c86
function deckArt(at: Mark, d: Deck) {
  const width = Math.hypot(...[0, 2].map((k) => rowAt(d, 0, 0)[k] - rowAt(d, 0, 1)[k])),
    beams = Math.max(3, Math.round(width / 2.35))
  // A street over the lanes is paved in asphalt like its approaches.
  const paved = !d.freeway
  let run = 1000
  for (let r = 1; r < d.rows; r++) {
    const from = run,
      to = (run += Math.hypot(...[0, 2].map((k) => rowAt(d, r, 0.5)[k] - rowAt(d, r - 1, 0.5)[k])))
    const g = at(middle(rowAt(d, r - 1, 0.5), rowAt(d, r, 0.5)))
    for (let c = 1; c < d.cols; c++) {
      const [p, q] = [(c - 1) / (d.cols - 1), c / (d.cols - 1)]
      const quad: Point3[] = [rowAt(d, r - 1, p), rowAt(d, r - 1, q), rowAt(d, r, q), rowAt(d, r, p)]
      const shade = quad.map(([x, y, z]) => gloom(x, y + 0.2, z))
      if (paved)
        g.top.floor(
          quad[0],
          quad[1],
          quad[2],
          quad[3],
          0xdcdcde,
          shade,
          quad.map(([x, , z]) => [x / 6, z / 6])
        )
      else g.deck.floor(quad[0], quad[1], quad[2], quad[3], deckTop, shade)
      // The slab seen from below, darker towards the middle.
      const k = (f: number) => 0.34 + 0.3 * Math.abs(f - 0.5) * 2
      g.stone.ceiling(
        drop(quad[0], slab),
        drop(quad[1], slab),
        drop(quad[2], slab),
        drop(quad[3], slab),
        pour,
        [k(p), k(q), k(q), k(p)].map((v) => v * 0.8)
      )
      // Hidden inside the slab, to keep the sun off the girders: the road
      // surface itself casts nothing, or it would shade itself in stripes.
      g.stone.ceiling(
        drop(quad[0], 0.12),
        drop(quad[1], 0.12),
        drop(quad[2], 0.12),
        drop(quad[3], 0.12),
        pour,
        0.3
      )
    }
    const underground = [r - 1, r].every((k) => {
      const p = rowAt(d, k, 0.5)
      return (freewayFloor(p[0], p[2]) ?? -99) > p[1] - d.depth - 0.4
    })
    for (const side of [0, 1]) {
      // Slab edge and parapet foot.
      const [a, b] = [rowAt(d, r - 1, side), rowAt(d, r, side)]
      g.stone.face(
        drop(a, 0.42),
        drop(b, 0.42),
        b,
        a,
        0xb3ada0,
        [0.78, 0.78, 1, 1],
        cast(from, to, drop(a, 0.42), drop(b, 0.42), b, a)
      )
      const [u, v] = [
        rowAt(d, r - 1, side ? 1 - 0.3 / width : 0.3 / width),
        rowAt(d, r, side ? 1 - 0.3 / width : 0.3 / width),
      ]
      g.stone.ceiling(drop(a, 0.42), drop(b, 0.42), drop(v, 0.42), drop(u, 0.42), 0xb3ada0, 0.5)
    }
    if (underground) continue
    for (let n = 0; n < beams; n++) {
      const f = (0.7 + (n * (width - 1.4)) / (beams - 1)) / width,
        half = 0.23 / width
      const edge = n === 0 || n === beams - 1
      const [a, b, c, e] = [
        rowAt(d, r - 1, f - half),
        rowAt(d, r - 1, f + half),
        rowAt(d, r, f + half),
        rowAt(d, r, f - half),
      ]
      const lit = edge ? 0.8 : 0.5
      // Out: which web faces the open air.
      g.stone.face(
        drop(a, d.depth),
        drop(e, d.depth),
        drop(e, slab),
        drop(a, slab),
        pour,
        n === 0 ? [0.92, 0.92, 0.72, 0.72] : [lit, lit, 0.3, 0.3],
        cast(from, to, drop(a, d.depth), drop(e, d.depth), drop(e, slab), drop(a, slab)).map(([u, v]) => [
          u + n * 37,
          v,
        ])
      )
      g.stone.face(
        drop(b, d.depth),
        drop(c, d.depth),
        drop(c, slab),
        drop(b, slab),
        pour,
        n === beams - 1 ? [0.92, 0.92, 0.72, 0.72] : [lit, lit, 0.3, 0.3],
        cast(from, to, drop(b, d.depth), drop(c, d.depth), drop(c, slab), drop(b, slab)).map(([u, v]) => [
          u + n * 37 + 11,
          v,
        ])
      )
      g.stone.ceiling(
        drop(a, d.depth),
        drop(b, d.depth),
        drop(c, d.depth),
        drop(e, d.depth),
        pour,
        edge ? 0.62 : 0.46
      )
    }
  }
  // End walls between the girders, and the steel joint in the road above.
  for (const [r, q] of [
    [0, 1],
    [d.rows - 1, d.rows - 2],
  ]) {
    const [a, b, c] = [rowAt(d, r, 0), rowAt(d, r, 1), rowAt(d, q, 0.5)],
      m = rowAt(d, r, 0.5),
      l = Math.hypot(m[0] - c[0], m[2] - c[2])
    at(m).stone.face(drop(a, d.depth), drop(b, d.depth), b, a, pour, 0.6)
    const back = (p: Point3): Point3 => [
      p[0] - ((m[0] - c[0]) / l) * 0.35,
      p[1],
      p[2] - ((m[2] - c[2]) / l) * 0.35,
    ]
    const [e, f] = [rowAt(d, r, 0.02), rowAt(d, r, 0.98)].map(back)
    seam(at, e, f, d, 0.16)
  }
  abutments(at, d, width)
  if (!d.freeway) footways(at, d, width)
}
/** The seat and backwall where a deck comes off firm ground. */
function abutments(at: Mark, d: Deck, width: number) {
  const n = Math.max(4, Math.round(width / 4)),
    last = d.rows - 1
  for (const end of [0, 1]) {
    const line: (Point3 | undefined)[] = []
    for (let i = 0; i <= n; i++) {
      const f = Math.min(1 - 0.05 / width, Math.max(0.05 / width, i / n))
      let found: Point3 | undefined
      // From the end inwards, to where the ground falls away.
      search: for (let r = 0; r < last; r++) {
        const [a, b] = [end ? last - r : r, end ? last - r - 1 : r + 1].map((k) => rowAt(d, k, f)),
          l = Math.hypot(b[0] - a[0], b[2] - a[2])
        for (let t = 0; t < l; t += 0.3) {
          const p: Point3 = [0, 1, 2].map((k) => a[k] + ((b[k] - a[k]) * t) / l) as Point3,
            y = freewayFloor(p[0], p[2])
          if (y === undefined || y < p[1] - d.depth - 0.5) {
            if (r || t) found = p
            break search
          }
        }
        if (r > 4) break
      }
      line.push(found)
    }
    for (let i = 1; i <= n; i++) {
      const [a, b] = [line[i - 1], line[i]]
      if (!a || !b || Math.hypot(a[0] - b[0], a[2] - b[2]) > (width / n) * 2) continue
      const g = at(a).stone,
        q = rowAt(d, end ? 0 : last, i / n),
        l = Math.hypot(q[0] - a[0], q[2] - a[2]) || 1,
        out = (p: Point3, h: number): Point3 => [
          p[0] + ((q[0] - a[0]) / l) * 0.7,
          p[1] - h,
          p[2] + ((q[2] - a[2]) / l) * 0.7,
        ],
        low = d.depth + 0.75,
        uv = cast(
          1000 + ((i - 1) * width) / n,
          1000 + (i * width) / n,
          out(a, low),
          out(b, low),
          out(b, slab),
          out(a, slab)
        )
      g.face(out(a, low), out(b, low), out(b, slab), out(a, slab), 0xa9a397, [0.62, 0.62, 0.42, 0.42], uv)
      g.ceiling(drop(a, low), drop(b, low), out(b, low), out(a, low), pour, 0.5)
    }
  }
}
/** A joint across a deck: two steel edges and the dark gap between them. */
function seam(at: Mark, a: Point3, b: Point3, d: Deck, width: number) {
  const n = Math.max(2, Math.ceil(Math.hypot(a[0] - b[0], a[2] - b[2]) / 3))
  const line = Array.from({ length: n + 1 }, (_, i): Point3 => {
    const x = a[0] + ((b[0] - a[0]) * i) / n,
      z = a[2] + ((b[2] - a[2]) * i) / n
    return [x, d.top(x, z) ?? a[1], z]
  })
  ribbon((p) => at(p).marks, line, width, 0x24231f, 0.012)
  ribbon((p) => at(p).marks, line, width * 0.35, 0x0c0c0b, 0.02)
}
/** Raised walks along a street bridge. */
function footways(at: Mark, d: Deck, width: number) {
  for (const side of [0, 1]) {
    const f = (m: number) => (side ? 1 - m / width : m / width)
    for (let r = 1; r < d.rows; r++) {
      const [a, b, c, e] = [
        rowAt(d, r - 1, f(0.35)),
        rowAt(d, r, f(0.35)),
        rowAt(d, r, f(2.1)),
        rowAt(d, r - 1, f(2.1)),
      ].map((p) => drop(p, -0.15))
      const g = at(a).stone
      g.face(
        a,
        b,
        c,
        e,
        0xb5afa2,
        0.95,
        [a, b, c, e].map((p) => [p[0] + p[2] + 9000, 1])
      )
      g.face(e, c, drop(c, 0.17), drop(e, 0.17), 0xa8a296, [0.95, 0.95, 0.7, 0.7])
    }
  }
}

// ---- Bents ----
function* supports(at: Mark): Generator<void> {
  for (const [n, c] of columns.entries()) {
    if (n % 20 === 0) yield
    const g = at([c.x, c.foot, c.z]).stone,
      top = c.top,
      foot = c.foot - 0.3
    const sides = c.round ? 14 : 8
    const ring = Array.from({ length: sides }, (_, i): [number, number] => {
      if (c.round)
        return [Math.cos((i * 2 * Math.PI) / sides) * c.w, Math.sin((i * 2 * Math.PI) / sides) * c.w]
      // A rectangle with its corners cut.
      const cut = 0.14,
        [w, l] = [c.w, c.l]
      return (
        [
          [w, l - cut],
          [w - cut, l],
          [cut - w, l],
          [-w, l - cut],
          [-w, cut - l],
          [cut - w, -l],
          [w - cut, -l],
          [w, cut - l],
        ] as [number, number][]
      )[i]
    })
    const at2 = ([u, v]: [number, number], y: number): Point3 => [
      c.x + u * c.dx - v * c.dz,
      y,
      c.z + u * c.dz + v * c.dx,
    ]
    const k = 0.5 + 0.5 * gloom(c.x, c.foot + 0.6, c.z)
    for (let i = 0; i < sides; i++) {
      const [p, q] = [ring[i], ring[(i + 1) % sides]]
      g.face(at2(p, foot), at2(q, foot), at2(q, foot + 1.6), at2(p, foot + 1.6), pour, [
        k * 0.7,
        k * 0.7,
        k,
        k,
      ])
      g.face(at2(p, foot + 1.6), at2(q, foot + 1.6), at2(q, top), at2(p, top), pour, [
        k,
        k,
        k * 0.68,
        k * 0.68,
      ])
    }
  }
  for (const c of caps) {
    const [a, b] = [c.a, c.b],
      l = Math.hypot(b[0] - a[0], b[2] - a[2]),
      ux = (b[0] - a[0]) / l,
      uz = (b[2] - a[2]) / l,
      h = c.width / 2
    const tee = c.depth > 1.2
    // Top at the girders; the ends of a cap taper up to a shallow nose.
    const stations = tee
        ? [0, l * 0.34, l * 0.66, l]
        : [0, Math.min(1.1, l * 0.2), Math.max(l - 1.1, l * 0.8), l],
      depth = tee ? [0.8, 1.55, 1.55, 0.8] : [0.6, c.depth, c.depth, 0.6]
    const point = (i: number, side: number, low: boolean): Point3 => {
      const t = stations[i] / l
      return [
        a[0] + (b[0] - a[0]) * t - uz * h * side,
        a[1] + (b[1] - a[1]) * t - (low ? depth[i] : -0.02),
        a[2] + (b[2] - a[2]) * t + ux * h * side,
      ]
    }
    const g = at(middle(a, b)).stone
    for (let i = 1; i < 4; i++) {
      for (const s of [-1, 1])
        g.face(
          point(i - 1, s, true),
          point(i, s, true),
          point(i, s, false),
          point(i - 1, s, false),
          pour,
          [0.72, 0.72, 0.5, 0.5]
        )
      g.ceiling(
        point(i - 1, -1, true),
        point(i, -1, true),
        point(i, 1, true),
        point(i - 1, 1, true),
        pour,
        0.5
      )
    }
    for (const i of [0, 3])
      g.face(point(i, -1, true), point(i, 1, true), point(i, 1, false), point(i, -1, false), pour, 0.85)
  }
  // Joints in the road over the bents.
  for (const plan of bents) {
    const d = structures.find((k) => k.id === plan.deck)!
    if (!d.freeway) continue
    for (const s of plan.at) {
      yield
      let a: Point3 | undefined, b: Point3 | undefined
      for (let t = -48; t <= 48; t += 0.5) {
        const p = freewayAt(s, t),
          y = d.top(p.x, p.z)
        if (y === undefined) continue
        a ??= [p.x, y, p.z]
        b = [p.x, y, p.z]
      }
      if (a && b) seam(at, a, b, d, 0.07)
    }
  }
}

// ---- Signs, lamps, drains ----
function* overhead(at: Mark): Generator<void> {
  for (const g of gantries) {
    const { feet, beam } = gantryFrame(g),
      steel = 0x8b9191
    const here: Point3 = [feet[0].x, feet[0].y, feet[0].z],
      b = at(here)
    const shared = gantries.some(
      (o) => o !== g && Math.abs(o.s - g.s) < 3 && o.facing === 1 && g.facing === -1
    )
    if (!shared) {
      for (const f of feet) {
        b.paint.cyl(steel, f.x, (f.y + beam) / 2 + 0.6, f.z, 0.17, beam - f.y + 1.3, 0, 0, 10)
        b.paint.box(0x9d988d, f.x, f.y + 0.3, f.z, 0.8, 0.7, 0.8, Math.atan2(f.dx, f.dz))
      }
      // Two chords and their bracing.
      const [p, q] = feet,
        l = Math.hypot(q.x - p.x, q.z - p.z),
        yaw = Math.atan2(q.x - p.x, q.z - p.z),
        n = Math.max(3, Math.round(l / 1.7))
      for (const h of [0, 1.15])
        b.paint.box(steel, (p.x + q.x) / 2, beam + h, (p.z + q.z) / 2, 0.13, 0.13, l, yaw)
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n,
          tilt = Math.atan2(1.15, l / n) * (i % 2 ? 1 : -1)
        b.paint.box(
          steel,
          p.x + (q.x - p.x) * t,
          beam + 0.575,
          p.z + (q.z - p.z) * t,
          0.06,
          0.06,
          Math.hypot(1.15, l / n),
          yaw,
          tilt
        )
      }
    }
    for (const panel of g.panels) {
      const p = freewayAt(g.s - g.facing * 0.35, panel.d),
        h = panel.w * 0.5,
        // The reader's right hand, looking the way the traffic runs.
        rx = -p.dz * g.facing,
        rz = p.dx * g.facing,
        y = beam + 0.55
      plate(b, [p.x, y, p.z], [rx, rz], panel.w, h, panel.text.join('|'))
    }
  }
  clearances().forEach((c) => plate(at(c.at), c.at, c.right, 2.6, 0.65, c.text))
}
/** A lettered panel; right is the reader's right hand. */
function plate(b: Bin, [x, y, z]: Point3, [rx, rz]: number[], w: number, h: number, text: string) {
  const cell = signCells().get(text)
  if (!cell) return
  const at = (u: number, v: number, out = 0): Point3 => [
    x + rx * u * w * 0.5 + rz * out,
    y + v * h * 0.5,
    z + rz * u * w * 0.5 - rx * out,
  ]
  const front = [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)],
    [u0, v0, u1, v1] = cell
  b.signs.face(front[0], front[1], front[2], front[3], 0xffffff, 1, [
    [u0, v1],
    [u1, v1],
    [u1, v0],
    [u0, v0],
  ])
  // The bare aluminium behind.
  const back = [at(-1, -1, 0.05), at(1, -1, 0.05), at(1, 1, 0.05), at(-1, 1, 0.05)]
  b.paint.face(back[0], back[1], back[2], back[3], 0x7d8384, 0.8)
}
function* lamps(at: Mark): Generator<void> {
  for (const p of freewayLamps) {
    const b = at([p.x, p.y, p.z]),
      grey = 0x8f9494
    b.paint.cyl(grey, p.x, p.y + p.height / 2, p.z, 0.1, p.height, 0, 0, 8)
    b.paint.box(0x7c8080, p.x, p.y + 0.12, p.z, 0.42, 0.24, 0.42)
    for (const side of p.arms === 2 ? [-1, 1] : [1]) {
      const yaw = Math.atan2(p.dx * side, p.dz * side)
      b.paint.box(
        grey,
        p.x + p.dx * side * 1.1,
        p.y + p.height - 0.1,
        p.z + p.dz * side * 1.1,
        0.08,
        0.08,
        2.2,
        yaw,
        -0.1
      )
      const [x, z] = [p.x + p.dx * side * 2.4, p.z + p.dz * side * 2.4]
      b.paint.box(0x6f7576, x, p.y + p.height + 0.02, z, 0.3, 0.15, 0.72, yaw)
      if (!p.dead) b.lights.box(0xffe2b0, x, p.y + p.height - 0.065, z, 0.22, 0.03, 0.5, yaw)
    }
  }
}
function* signals(at: Mark, world: World): Generator<void> {
  for (const s of freewaySignals(world)) {
    const b = at([s.at[0], s.y, s.at[1]])
    mast(
      b.paint,
      b.lights,
      (along, side, up = 0) => [
        s.x + s.u * along + s.v * side,
        s.y + 0.03 + up,
        s.z + s.v * along - s.u * side,
      ],
      s.arm,
      Math.atan2(s.u, s.v),
      s.name
    )
    yield
  }
}
/** A kerb where the frontage roads and cross streets meet the verge. */
function* verges(at: Mark): Generator<void> {
  const { x, y, z, index } = drawn
  for (const [n, [p, q, other]] of kerbs.entries()) {
    if (n % 400 === 0) yield
    // The streets beyond the border bring kerbs of their own.
    if (ground().rim[p] || ground().rim[q]) continue
    const a: Point3 = [x[p], y[p], z[p]],
      b: Point3 = [x[q], y[q], z[q]],
      m = middle(a, b),
      here = freewayStation(m[0], m[2])
    // The ramps have shoulders and a barrier instead.
    if (!here || (Math.abs(here.d) < 27 && freewayDecks(m[0], m[2]).length === 0)) continue
    const c = [0, 1, 2].map((k) => index[other * 3 + k]).find((k) => k !== p && k !== q)!,
      l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1
    let nx = -(b[2] - a[2]) / l,
      nz = (b[0] - a[0]) / l
    if ((x[c] - a[0]) * nx + (z[c] - a[2]) * nz < 0) [nx, nz] = [-nx, -nz]
    const lip = (v: Point3, out: number, h: number): Point3 => [
        v[0] + nx * out,
        v[1] + h,
        v[2] + nz * out,
      ],
      g = at(m).deck,
      k = gloom(...m)
    g.face(a, b, lip(b, 0.03, 0.13), lip(a, 0.03, 0.13), 0xa8a397, [k * 0.7, k * 0.7, k, k])
    g.floor(lip(a, 0.03, 0.13), lip(b, 0.03, 0.13), lip(b, 0.2, 0.13), lip(a, 0.2, 0.13), 0xb3aea2, k)
    g.face(
      lip(a, 0.2, 0.13),
      lip(b, 0.2, 0.13),
      lip(b, 0.24, -0.1),
      lip(a, 0.24, -0.1),
      0x8f8b80,
      k * 0.8
    )
  }
}
function* drains(at: Mark): Generator<void> {
  for (let s = 24; s < 4780; s += 46) {
    const m = medianAt(s)
    if (m === undefined || breaches.some((b) => Math.abs(b - s) < 9)) continue
    for (const side of [-1, 1]) {
      const [a, b] = [-0.55, 0.55].map((k) => {
        const p = freewayAt(s + k, m + side * 0.62)
        return [p.x, freewayFloor(p.x, p.z) ?? 0, p.z] as Point3
      })
      if (freewayDecks(a[0], a[2]).some((d) => d.deck.freeway && d.deck.level === 1)) continue
      ribbon((p) => at(p).marks, [a, b], 0.5, 0x2c2b28, 0.014)
      for (let k = 0.12; k < 1; k += 0.19) {
        const p: Point3 = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k],
          q: Point3 = [p[0] + (b[0] - a[0]) * 0.07, p[1], p[2] + (b[2] - a[2]) * 0.07]
        ribbon((v) => at(v).marks, [p, q], 0.46, 0x5e5d58, 0.022)
      }
    }
  }
}

// ---- Beneath the decks ----
const lots = [
  [2404, 2453],
  [2463, 2483],
  [2511, 2530],
  [2540, 2582],
]
function* stalls(at: Mark): Generator<void> {
  const open = (s: number, d: number) => {
    const p = freewayAt(s, d)
    if (freewayKind(p.x, p.z) !== lot) return
    if (columns.some((c) => Math.abs(c.x - p.x) < 1.1 && Math.abs(c.z - p.z) < 1.1)) return
    return [p.x, freewayFloor(p.x, p.z)!, p.z] as Point3
  }
  for (const [a, b] of lots)
    for (const [from, to] of [
      [a + 0.6, a + 5.7],
      [b - 5.7, b - 0.6],
    ])
      for (let d = -25; d < 32; d += 2.75) {
        const line = [from, (from + to) / 2, to].map((s) => open(s, d)).filter((p): p is Point3 => !!p)
        if (line.length === 3) ribbon((p) => at(p).marks, line, 0.1, 0xb9b6a8, 0.016)
        // A concrete stop at the head of the stall; some have gone.
        const head = open(from === a + 0.6 ? from + 0.5 : to - 0.5, d + 1.37)
        if (head && line.length === 3 && hash('stop' + d + a) % 5) {
          const q = freewayAt(a, d)
          at(head).paint.box(
            0x9b978c,
            head[0],
            head[1] + 0.07,
            head[2],
            1.7,
            0.14,
            0.17,
            Math.atan2(q.dx, q.dz)
          )
        }
      }
}
// People lived under here before and hid here after: bedding, flattened
// boxes, bags and water jugs, never tall enough to walk into.
function* camps(at: Mark): Generator<void> {
  const places: [number, number][] = []
  for (const s of [
    180, 247, 344, 412, 512, 588, 652, 1534, 1601, 2371, 2392, 2494, 2505, 2598, 2620, 2790, 2806, 2845,
    3078, 3112, 3162, 4146, 4438,
  ])
    for (const d of [-30, -23, -12.5, 9, 23, 29]) places.push([s, d])
  for (const [s, d] of places) {
    const id = hash('camp' + s + '/' + d)
    if (id % 3 === 0) continue
    const p = freewayAt(s, d),
      y = freewayFloor(p.x, p.z),
      kind = freewayKind(p.x, p.z)
    if (y === undefined || y < 1 || freewayCeiling(p.x, p.z, y) === undefined) continue
    if (kind !== earth && kind !== slope && kind !== lot) continue
    const b = at([p.x, y, p.z]).paint,
      yaw = (id % 628) / 100
    const put = (color: number, u: number, v: number, w: number, h: number, l: number, turn = 0) => {
      const c = Math.cos(yaw),
        q = Math.sin(yaw),
        x = p.x + u * c + v * q,
        z = p.z - u * q + v * c,
        f = freewayFloor(x, z)
      if (
        f !== undefined &&
        Math.abs(f - y) < 0.6 &&
        freewayKind(x, z) !== road &&
        freewayKind(x, z) !== main
      )
        b.box(color, x, f + h / 2 - 0.01, z, w, h, l, yaw + turn)
    }
    put(0x8a6f4c, 0, 0, 1.5, 0.03, 2.1)
    put(0x7a6242, 0.7, 0.3, 1.1, 0.03, 1.6, 0.5)
    put([0x3d4a5c, 0x5c4138, 0x4b5140, 0x6b655a][id % 4], 0.05, 0.1, 0.8, 0.13, 1.85, 0.06)
    put(0xa9a191, 0, -0.75, 0.55, 0.17, 0.32, 0.1)
    if (id % 2) put([0x2c2f33, 0x55382c, 0x33402f][id % 3], 0.95, -0.5, 0.4, 0.3, 0.32, 0.7)
    if (id % 5 < 2) put(0xb8c4c6, -0.85, -0.6, 0.16, 0.27, 0.16)
    if (id % 7 < 3) put(0x8f8576, -1.1, 0.7, 0.42, 0.28, 0.5, 0.9)
  }
}

// ---- Assembly ----
export interface FreewayMaterials {
  stone: T.Material
  asphalt: T.Material
  earth: T.Material
  paint: T.Material
  lamps: T.Material
}
const bins: Bin[] = []
/** Everything but the ground, sorted into its lengths of road. */
function* sort(world: World) {
  if (bins.length) return
  signStreets(world.roads)
  const fresh = Array.from({ length: lengths }, bin)
  const at: Mark = ([x, , z]) => fresh[lengthAt(x, z)]
  // All of it stays, though few lengths are ever near: keep it small.
  const put = function* (): Generator<void> {
    for (const b of fresh) {
      streetLit(b.marks)
      for (const batch of Object.values(b)) batch.pack()
      yield
    }
  }
  for (const d of structures) {
    deckArt(at, d)
    yield
  }
  yield* put()
  for (const part of [supports, barriers, overhead, lamps, signals, verges, drains, stalls, camps]) {
    yield* part(at, world)
    yield
    yield* put()
  }
  for (const line of laneLines(world)) {
    if (!line) yield
    else
      ribbon(
        (p) => at(p).marks,
        line.points,
        line.width,
        line.color === 'white' ? 0xcfcbbd : 0xc9973f,
        0.03
      )
  }
  yield* put()
  bins.push(...fresh)
  // Only the sorting looked these up.
  squares.clear()
  kerbs.length = 0
}

/** The whole freeway for a distant eye: few triangles, no small parts. */
function* distant() {
  const { x, y, z, index } = drawn
  const { shade, rim, look: kind } = ground()
  // Gather the sheet's points into six-metre squares, two metres deep.
  const group = new Map<string, number>(),
    of = new Uint32Array(x.length),
    sum: number[][] = []
  const surveyed = x.length - cuts.length
  for (let i = 0; i < surveyed; i++) {
    const k = rim[i]
      ? 'r' + i
      : Math.floor(x[i] / 6.4) + '/' + Math.floor(z[i] / 6.4) + '/' + Math.round(y[i] / 2.4)
    let g = group.get(k)
    if (g === undefined) group.set(k, (g = sum.push([0, 0, 0, 0, 0]) - 1))
    of[i] = g
    const s = sum[g]
    s[0] += x[i]
    s[1] += y[i]
    s[2] += z[i]
    s[3] += shade[i]
    s[4]++
  }
  cuts.forEach((near, i) => (of[surveyed + i] = of[near]))
  yield
  const point = (g: number): Point3 => [
    sum[g][0] / sum[g][4],
    sum[g][1] / sum[g][4],
    sum[g][2] / sum[g][4],
  ]
  const hard = Array.from({ length: lengths }, () => new Stone()),
    soft = Array.from({ length: lengths }, () => new Batch())
  const { chunk } = ground()
  for (let t = 0; t < kind.length; t++) {
    const [a, b, c] = [0, 1, 2].map((k) => of[index[t * 3 + k]])
    if (a === b || b === c || a === c) continue
    const p = [point(a), point(b), point(c)]
    if ((p[1][2] - p[0][2]) * (p[2][0] - p[0][0]) - (p[1][0] - p[0][0]) * (p[2][2] - p[0][2]) < 0)
      p.reverse()
    const k = kind[t],
      bare = k === earth && !dark(t),
      g = bare ? soft[chunk[t]] : hard[chunk[t]]
    const n = g.pos.length / 3
    const color = k === main ? 0x57585a : k === road ? 0x4c4d50 : k === lot ? 0x55534f : surfaceColor[k]
    p.forEach((q, i) =>
      g.vertex(
        q[0],
        q[1] - (bare ? 0.05 : 0),
        q[2],
        bare ? 0xffffff : color,
        bare ? q[0] / 8 : 0,
        bare ? q[2] / 8 : 0,
        bare ? 1 : sum[[a, b, c][i]][3] / sum[[a, b, c][i]][4]
      )
    )
    g.idx.push(n, n + 1, n + 2)
    for (let e = 0; e < 3; e++) {
      const [i, j] = [e, (e + 1) % 3].map((k) => index[t * 3 + k])
      if (!rims.has(Math.min(i, j) * 65536 + Math.max(i, j))) continue
      const m = g.pos.length / 3
      for (const v of [i, j])
        for (const h of [0.05, 0.75])
          g.vertex(
            x[v],
            y[v] - h,
            z[v],
            bare ? 0xffffff : color,
            bare ? x[v] / 8 : 0,
            bare ? z[v] / 8 : 0,
            bare ? 1 : shade[v]
          )
      g.idx.push(m, m + 1, m + 2, m + 2, m + 1, m + 3)
    }
  }
  yield
  for (const d of structures) {
    const step = Math.max(
      1,
      Math.round(9 / Math.max(1, Math.hypot(d.x[0] - d.x[d.cols], d.z[0] - d.z[d.cols])))
    )
    for (let r = 0; r < d.rows - 1; r += step) {
      const e = Math.min(d.rows - 1, r + step)
      const [a, b, c, f] = [rowAt(d, r, 0), rowAt(d, r, 1), rowAt(d, e, 1), rowAt(d, e, 0)]
      const g =
        hard[chunkOf(freewayStation(...([(a[0] + c[0]) / 2, (a[2] + c[2]) / 2] as Point))?.s ?? 0)]
      g.face(a, b, c, f, d.freeway ? 0x7c7973 : 0x505153)
      const low = (p: Point3) => drop(p, d.depth)
      g.ceiling(low(a), low(b), low(c), low(f), pour, 0.36)
      g.face(low(a), low(f), drop(f, -0.8), drop(a, -0.8), 0xaaa498, [0.7, 0.7, 1, 1])
      g.face(low(b), low(c), drop(c, -0.8), drop(b, -0.8), 0xaaa498, [0.7, 0.7, 1, 1])
    }
  }
  for (const c of columns) {
    const g = hard[chunkOf(freewayStation(c.x, c.z)?.s ?? 0)],
      w = c.round ? c.w * 0.85 : c.w,
      l = c.round ? c.w * 0.85 : c.l
    const ring = [
      [w, l],
      [-w, l],
      [-w, -l],
      [w, -l],
    ].map(([u, v]) => [c.x + u * c.dx - v * c.dz, c.z + u * c.dz + v * c.dx])
    for (let i = 0; i < 4; i++) {
      const [p, q] = [ring[i], ring[(i + 1) % 4]]
      g.face(
        [p[0], c.foot, p[1]],
        [q[0], c.foot, q[1]],
        [q[0], c.top + 1, q[1]],
        [p[0], c.top + 1, p[1]],
        pour,
        0.62
      )
    }
  }
  return { hard, soft }
}

interface Length {
  x: number
  z: number
  r: number
  near?: T.Group
}
export class FreewayArt extends T.Group {
  private lengths: Length[] = []
  private far = new T.Group()
  private bands: { mesh: T.Mesh; whole: Uint32Array; spans: [number, number][] }[] = []
  private shown = ''
  ready = false
  constructor(private material: FreewayMaterials) {
    super()
    this.name = 'I-35'
    for (let i = 0; i < lengths; i++) {
      const p = freewayAt((i + 0.5) * long, 0)
      this.lengths.push({ x: p.x, z: p.z, r: 150 })
    }
    this.add(this.far)
  }
  /** Work done once, in steps short enough to share the page. */
  *prepare(world: World) {
    yield* survey()
    yield* sort(world)
    const { hard, soft } = yield* distant()
    for (const [parts, material] of [
      [hard, this.material.stone],
      [soft, this.material.earth],
    ] as const) {
      // One buffer for the whole freeway; the index leaves out what is near.
      const all = new Batch(),
        spans: [number, number][] = []
      for (const b of parts) {
        const from = all.size.indices
        all.take(b)
        spans.push([from, all.size.indices])
      }
      const mesh = all.mesh(material),
        whole = new Uint32Array(mesh.geometry.index!.array)
      mesh.castShadow = false
      mesh.geometry.setIndex(new T.BufferAttribute(whole.slice(), 1).setUsage(T.DynamicDrawUsage))
      this.bands.push({ mesh, whole, spans })
      this.far.add(mesh)
      yield
    }
    this.ready = true
  }
  private *build(i: number) {
    const g = new T.Group()
    const add = (geometry: T.BufferGeometry | undefined, material: T.Material, shadow = false) => {
      if (!geometry) return
      const m = new T.Mesh(geometry, material)
      m.receiveShadow = true
      m.castShadow = shadow
      g.add(m)
    }
    add(
      sheet(i, (t, k) => k === main || k === road || k === lot, true),
      this.material.asphalt
    )
    add(
      sheet(i, (t, k) => k === earth && !dark(t), false),
      this.material.earth
    )
    yield
    add(
      sheet(i, (t, k) => k === wall || k === slope || (k === earth && dark(t)), true),
      this.material.stone
    )
    const b = bins[i]
    streetLit(b.marks)
    for (const [batch, material, shadow] of [
      [b.stone, this.material.stone, true],
      [b.deck, this.material.stone, false],
      [b.top, this.material.asphalt, false],
      [b.paint, this.material.paint, true],
      [b.marks, this.material.paint, false],
      [b.lights, this.material.lamps, false],
    ] as const) {
      if (!batch.size.vertices) continue
      const m = batch.mesh(material)
      m.castShadow = shadow
      // Wheels and dropped things rest on it, and bullets mark it.
      m.userData.deck = batch === b.deck
      g.add(m)
      yield
    }
    if (b.signs.size.vertices) {
      const m = b.signs.mesh(freewaySigns())
      m.castShadow = false
      g.add(m)
    }
    return g
  }
  /** Bring lengths in and out round the camera. */
  *stream(
    x: number,
    z: number,
    quality: number,
    immediate: boolean,
    settled?: (g: T.Group) => void
  ): Generator<void, boolean> {
    if (!this.ready) return false
    const near = [170, 260, 430, 620][quality]
    let changed = false,
      made = 0
    for (const [i, l] of this.lengths.entries()) {
      const d = Math.hypot(l.x - x, l.z - z) - l.r
      if (!l.near && d < near && (immediate || made < 1)) {
        l.near = yield* this.build(i)
        settled?.(l.near)
        this.add(l.near)
        made++
        changed = true
      } else if (l.near && d > near + (quality ? 90 : 50)) {
        l.near.traverse((o) => {
          if (o instanceof T.Mesh) o.geometry.dispose()
        })
        this.remove(l.near)
        l.near = undefined
        changed = true
      }
    }
    const shown = this.lengths.map((l) => (l.near ? 1 : 0)).join('')
    if (shown !== this.shown) {
      this.shown = shown
      for (const { mesh, whole, spans } of this.bands) {
        const index = mesh.geometry.index!
        let used = 0
        spans.forEach(([a, b], i) => {
          if (this.lengths[i].near) return
          index.array.set(whole.subarray(a, b), used)
          used += b - a
        })
        mesh.geometry.setDrawRange(0, used)
        index.clearUpdateRanges()
        index.addUpdateRange(0, used)
        index.needsUpdate = true
        mesh.visible = used > 0
      }
    }
    return changed
  }
  get here() {
    return this.lengths.flatMap((l) => (l.near ? [l.near] : []))
  }
}

// ---- Making room in the rest of the city ----
/** Terrain triangles outside the freeway's squares. */
export function outsideFreewayIndex(
  index: ArrayLike<number>,
  position: T.BufferAttribute | T.InterleavedBufferAttribute
) {
  const out: number[] = []
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i], index[i + 1], index[i + 2]]
    const x = (position.getX(a) + position.getX(b) + position.getX(c)) / 3,
      z = (position.getZ(a) + position.getZ(b) + position.getZ(c)) / 3
    if (!inSquare(x, z)) out.push(a, b, c)
  }
  return out
}
const inSquare = (x: number, z: number) =>
  freewayCell(Math.floor((x + 2500) / 10), Math.floor((z + 2400) / 10))
/** Pavement, a wall or a bridge: nowhere for a tree to stand. */
export function onFreeway(x: number, z: number) {
  const k = freewayKind(x, z)
  if (k !== undefined && k !== earth) return true
  // A crown needs room beside a bridge.
  return [0, 2.5].some((r) =>
    [0, 1, 2, 3].some(
      (q) => freewayDecks(x + Math.cos(q * 1.571) * r, z + Math.sin(q * 1.571) * r).length > 0
    )
  )
}
/** A street or walk without the parts that this module draws. */
export function outsideFreeway(r: Road, walk = !!r.foot): Road[] {
  const raised = /\b35\b/.test(r.name ?? '') || (r.bridge ?? 0) > 5
  const mine = (x: number, z: number) => {
    if (x < 90 || x > 1710 || z < -1550 || z > 3270) return false
    const over = freewayDecks(x, z)
    // At the lake the drives and trails below the bridges stay.
    if (!walk) return inSquare(x, z) || (raised && over.length > 0)
    if (over.some((d) => !d.deck.freeway)) return true
    const k = freewayKind(x, z)
    return k === undefined
      ? !r.foot && over.length > 0
      : k === main || k === road || k === wall || k === slope
  }
  if (!r.p.some(([x, z]) => x > 60 && x < 1740 && z > -1580 && z < 3300)) return [r]
  const runs: Point[][] = []
  let run: Point[] = [],
    cut = false
  const close = () => {
    if (run.length > 1) runs.push(run)
    run = []
  }
  for (let i = 0; i < r.p.length; i++) {
    const [x, z] = r.p[i]
    if (i) {
      const [a, b] = r.p[i - 1],
        l = Math.hypot(x - a, z - b),
        n = Math.max(1, Math.ceil(l / 1.5))
      let was = mine(a, b)
      for (let k = 1; k <= n; k++) {
        const p: Point = [a + ((x - a) * k) / n, b + ((z - b) * k) / n],
          is = mine(...p)
        if (is !== was) {
          cut = true
          // Lap a step under the surveyed sheet.
          if (is) {
            run.push(p)
            close()
          } else run = [[a + ((x - a) * (k - 1)) / n, b + ((z - b) * (k - 1)) / n], p]
        }
        was = is
      }
      if (!was) {
        const last = run[run.length - 1]
        if (!last || Math.hypot(last[0] - x, last[1] - z) > 0.01) run.push([x, z])
      }
    } else if (!mine(x, z)) run.push([x, z])
    else cut = true
  }
  close()
  return cut ? runs.map((p) => ({ ...r, p })) : [r]
}
export { deckEdge }
