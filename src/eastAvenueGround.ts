import type { Point } from './world'
import type { Ground } from './lavacaDetails'
import type { Planting } from './trees'
import { hash, type Batch, type V } from './mesh'
import { wall } from './frontage'
import { lettering } from './rioLetters'
import { inside, siteFrame } from './siteFrame'
import { siteProps } from './siteProps'
import { billboard } from './eastAvenueBoards'
import { isRefined, pitch } from './eastAvenueLevel'
import { freewayCell } from './freeway'
import { inBed } from './creekBeds'
import { onPlay } from './sportsPlan'
import { onTerrace, paved } from './lbjPlan'
import { waterlooCleared } from './waterlooPlan'
import { onStones } from './railPlan'
import { porchPath } from './frontSteps'
import { byCorner, siteCleared } from './worksPlan'
import { onGrounds } from './groundsPlan'
import { byCreekStreet } from './creekStreets'
import { slabRow } from './slabRow'
import { byLamar, straddles } from './lamarPlan'
import { byTrack, cutAtTerrace } from './unionPlan'
import { isGone } from './nowPlan'
import { museumGround } from './blantonPlan'
import { ShapeUtils, Vector2 } from 'three'
import { lines } from './eastAvenuePack'
import sheets from './data/eastAvenueLots.json'
import cover from './data/groundCover.json'
import data from './data/eastAvenueSite.json'

// Everything on the ground beside the freeway: measured lots with kerbs and
// stalls, fences, courts, playing fields, substations, the cemetery and the
// signs on poles. Work is filed under the 240 m cell that draws it.
type Lot = Record<string, string | undefined> & { s?: number[][]; k?: string }
/** Triangles of one kind of paving, from its outlines. A line of one point parts two lots. */
export function paving(text: string, left: number, top: number) {
  const out: Point[][] = []
  let rings: Point[][] = []
  for (const line of lines(text, left, top)) {
    if (line.length > 1) {
      rings.push(line)
      continue
    }
    const [outer, ...holes] = rings.map((r) => r.map(([x, z]) => new Vector2(x, z))),
      p = rings.flat()
    for (const t of ShapeUtils.triangulateShape(outer, holes)) {
      const [a, b, c] = t.map((i) => p[i]),
        turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
      if (Math.abs(turn) > 1e-6) out.push(turn < 0 ? [a, b, c] : [a, c, b])
    }
    rings = []
  }
  return out
}
const lots = sheets as unknown as Record<string, Lot>
// The same for the rest of the map: pipeline/ground_cover.py.
const covers = cover as unknown as Record<string, Lot>
export const site = data as unknown as {
  fence: number[][]
  court: number[][]
  field: number[][]
  board: number[][]
  lamp: number[][]
  sign: [string, number, number, number][]
  shrub: Point[]
  grave: number[]
  garden: number[]
  /** Retaining walls: x, z, foot and crown, the low side on the right. */
  wall: number[][]
}
const size = 240
const keyOf = (x: number, z: number) => `${Math.floor(x / size)},${Math.floor(z / size)}`
const pairs = (q: number[]): Point[] => Array.from({ length: q.length / 2 }, (_, i) => [q[2 * i], q[2 * i + 1]])
export const lotCells = Object.keys(lots)
export const coverCells = Object.keys(covers)
const porchCell = keyOf(...porchPath[0])

const gravel = [0xa79f8f, 0x9c9484]
const pale = [0xb8b2a5, 0xaea89b, 0xc0b9ab]
/** Lots, drives and yards of one cell, over the ground both renderers share. */
const finer = (x: number, z: number) => byLamar(x, z) || byCreekStreet(x, z) || inBed(x, z) || isRefined(x, z) || freewayCell(Math.floor((x + 2500) / 10), Math.floor((z + 2400) / 10))
const middle = (q: Point[], k: 0 | 1) => q.reduce((s, p) => s + p[k], 0) / q.length
/** Cut a convex ring along the ground's rows, columns and diagonals. */
export function drape(ring: Point[], step: number) {
  let out = [ring]
  for (const f of [(p: Point) => p[0] / step, (p: Point) => p[1] / step, (p: Point) => (p[0] + p[1]) / step]) {
    const next: Point[][] = []
    for (let q of out) {
      const v = q.map(f),
        last = Math.ceil(Math.max(...v) - 1e-6)
      for (let k = Math.floor(Math.min(...v) + 1e-6) + 1; k < last; k++) {
        const low: Point[] = [],
          high: Point[] = []
        q.forEach((a, i) => {
          const b = q[(i + 1) % q.length],
            s = f(a) - k,
            t = f(b) - k
          if (s <= 0) low.push(a)
          if (s >= 0) high.push(a)
          if (s * t < 0) {
            const w = s / (s - t),
              c: Point = [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w]
            low.push(c)
            high.push(c)
          }
        })
        if (low.length > 2) next.push(low)
        q = high
      }
      if (q.length > 2) next.push(q)
    }
    out = next
  }
  return out
}

/** The convex pieces of one cell's surveyed ground. */
export function coverRings(key: string) {
  const [left, top] = key.split(',').map((v) => Number(v) * size)
  return ([0, 1, 2, 3] as const).flatMap((kind) => {
    const sheet = covers[key]?.[kind]
    return sheet ? coverPaving(key, kind, sheet, left, top) : []
  })
}
/** One kind of the survey's paving in a cell, with the walk that was brought to a porch. */
const coverPaving = (key: string, kind: number, sheet: string, left: number, top: number) =>
  kind === 1 && key === porchCell ? [...paving(sheet, left, top), porchPath] : paving(sheet, left, top)

export function lotSheets(x: number, z: number, walk: Batch, parking: Batch, paint: Batch, ground: Ground) {
  const key = keyOf(x, z)
  if (lots[key]) laySheets(lots[key], x, z, walk, parking, paint, ground)
  if (covers[key]) laySheets(covers[key], x, z, walk, parking, paint, ground, key)
}
function laySheets(row: Lot, x: number, z: number, walk: Batch, parking: Batch, paint: Batch, ground: Ground, cover = '') {
  const left = Math.floor(x / size) * size,
    top = Math.floor(z / size) * size
  const lift = [0.05, 0.062, 0.044, 0.04]
  for (const kind of [0, 1, 2, 3]) {
    const sheet = row[kind]
    if (!sheet) continue
    const g = kind === 0 ? parking : kind === 1 ? walk : paint,
      seen = new Map<number, number>()
    const put = ([a, b]: Point) => {
      const key = Math.round((a - left) * 100) * 1e5 + Math.round((b - top) * 100),
        old = seen.get(key)
      if (old !== undefined) return old
      seen.set(key, g.pos.length / 3)
      const y = ground(a, b) + lift[kind],
        n = Math.abs(Math.round(a / 9) * 7 + Math.round(b / 9) * 13)
      if (kind === 0) g.vertex(a, y, b, 0xb0adaa, a / 6, b / 6)
      else if (kind === 1) g.vertex(a, y, b, pale[n % 3], a * 0.72, slabRow(b * 0.53))
      else if (kind === 2) g.vertex(a, y, b, gravel[n % 2])
      else g.vertex(a, y, b, 0x3f8fa6)
      return seen.get(key)!
    }
    for (const ring of coverPaving(cover, kind, sheet, left, top)) {
      // The terrain bends along these lines, and more finely where refined.
      for (const q of drape(ring, 10))
        for (const r of (finer(middle(q, 0), middle(q, 1)) ? drape(q, pitch) : [q]).flatMap(cutAtTerrace)) {
          // The skate bowl was taken for a pool, and its slab lies too steep to cover old paving.
          const at = [middle(r, 0), middle(r, 1)] as const
          if (straddles(r) || ((kind === 3 || inBed(...at)) && onPlay(...at))) continue
          // The LBJ Library's plaza, court and fountain have paving of their own, and so have Waterloo Park and the Blanton Museum.
          if (r.some((p) => onTerrace(...p, 0.05)) || paved(...at) || waterlooCleared(at) || siteCleared(...at) || byCorner(...at) || onStones(...at) || museumGround(...at)) continue
          // The railway's gravel lies on its bed: unionArt.ts.
          if (kind === 2 && byTrack(...at)) continue
          // So have the plazas round the stadium.
          if (onGrounds(...at) && r.every((p) => onGrounds(...p))) continue
          const k = r.map(put)
          for (let n = 2; n < k.length; n++) if (k[0] !== k[n - 1] && k[n - 1] !== k[n] && k[n] !== k[0]) g.idx.push(k[0], k[n - 1], k[n])
        }
    }
  }
  const line = (a: Point, b: Point, half: number, c: number, h = 0.066) => {
    if (siteCleared(...a) || byCorner(...a) || museumGround(...a)) return
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.ceil(l / 2.8)),
      nx = (-(b[1] - a[1]) / l) * half,
      nz = ((b[0] - a[0]) / l) * half
    for (let k = 0; k < n; k++) {
      const p = (t: number, s: number): V => {
        const u = a[0] + (b[0] - a[0]) * t + nx * s,
          v = a[1] + (b[1] - a[1]) * t + nz * s
        return [u, ground(u, v) + h, v]
      }
      paint.quad(p(k / n, 1), p((k + 1) / n, 1), p((k + 1) / n, -1), p(k / n, -1), c)
    }
  }
  for (const [a, b, turn, count, side] of row.s ?? []) {
    const c = Math.cos(turn),
      s = Math.sin(turn),
      at = (u: number, v: number): Point => [a + u * c - v * s * side, b + u * s + v * c * side]
    for (let k = 0; k < count; k++) {
      line(at(k * 2.7, 0), at(k * 2.7, 5.2), 0.05, 0xc7c3af)
      if (k + 1 < count && count > 7 && (k + count) % 3) {
        const [u, v] = at((k + 0.5) * 2.7, 0.55)
        paint.box(0xaaa69a, u, ground(u, v) + 0.1, v, 1.7, 0.12, 0.17, -turn)
      }
    }
  }
  for (const p of lines(row.k, left, top)) {
    for (let i = 1; i < p.length; i++) {
      const [a, b] = p[i - 1],
        [c, d] = p[i],
        l = Math.hypot(c - a, d - b),
        n = Math.ceil(l / 4)
      if (l < 0.3) continue
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n,
          u = a + (c - a) * t,
          v = b + (d - b) * t
        if (onTerrace(u, v, 0.6) || waterlooCleared([u, v]) || siteCleared(u, v) || museumGround(u, v)) continue
        const y0 = ground(a + ((c - a) * k) / n, b + ((d - b) * k) / n),
          y1 = ground(a + ((c - a) * (k + 1)) / n, b + ((d - b) * (k + 1)) / n)
        paint.box(0xb9b4a7, u, (y0 + y1) / 2 + 0.06, v, l / n + 0.02, 0.24, 0.15, -Math.atan2(d - b, c - a), 0, Math.atan2(y1 - y0, l / n))
      }
    }
  }
}

type Work = (g: Batch, light: Batch, ground: Ground, near: boolean) => void
let works: Map<string, Work[]> | undefined
const file = (x: number, z: number, work: Work) => {
  const k = keyOf(x, z)
  works!.set(k, [...(works!.get(k) ?? []), work])
}
/** Standing things that are seen from the freeway, near or far. */
export function roadsideWorks(x: number, z: number, g: Batch, light: Batch, ground: Ground, near: boolean) {
  if (!works) collect()
  for (const work of works!.get(keyOf(x, z)) ?? []) work(g, light, ground, near)
}
export function verge(x: number, z: number, planting: Planting, ground: Ground) {
  const k = keyOf(x, z)
  for (const [a, b] of site.shrub) {
    if (keyOf(a, b) !== k) continue
    const n = hash(a + ',' + b)
    planting.shrub([a, ground(a, b) - 0.05, b], 0.5 + (n % 7) * 0.09, 0.6 + (n % 5) * 0.16)
  }
}

const names: Record<string, [string, string?, number?]> = {
  '486605': ['LONE STAR', 'GAS 3 09', 0x1f5f73], '508206': ['HILLTOP', 'GAS 3 15', 0xa93a2c], '591998': ['RED RIVER', 'GAS 3 11', 0x2f4c86],
  '652720': ['PECAN', 'GAS 3 12', 0x2d6b53], '652563': ['LAKESIDE', 'GAS 3 19', 0x2d6b53], '611797': ['MOTEL', 'VACANCY', 0x9b3f2e],
  '527841': ['CAPITAL', 'INN', 0xb5532e], '657371': ['DINER', 'ALL NIGHT', 0x2f7378], '622591': ['PANCAKES', undefined, 0x2e5f94],
  '676568': ['CREDIT', 'UNION', 0x33516b], '591536': ['CAR HIRE', undefined, 0xb98a1f], '551262': ['VAN HIRE', undefined, 0xb05f22],
  '699620': ['BANK', undefined, 0x33516b], '549475': ['HOTEL', undefined, 0x7a4b39], '594279': ['LAKE', 'HOTEL', 0x8e4536],
  '718635': ['BURGERS', 'DRIVE THRU', 0xb9563f], '592812': ['INJERA', 'AND COFFEE', 0x7a3b2c], '614707': ['MINI GOLF', 'INSIDE', 0x4b6d3e],
}
/** Drape a four-sided patch over the ground. */
export function patch(g: Batch, ground: Ground, q: Point[], c: number | ((i: number, j: number) => number), lift: number, step = 5) {
  const mix = (s: number, t: number): V => {
    const x = (q[0][0] * (1 - s) + q[1][0] * s) * (1 - t) + (q[3][0] * (1 - s) + q[2][0] * s) * t,
      z = (q[0][1] * (1 - s) + q[1][1] * s) * (1 - t) + (q[3][1] * (1 - s) + q[2][1] * s) * t
    return [x, ground(x, z) + lift, z]
  }
  const n = Math.max(1, Math.ceil(Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) / step)),
    m = Math.max(1, Math.ceil(Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]) / step))
  const up = (q[1][0] - q[0][0]) * (q[3][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[3][0] - q[0][0]) < 0
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const a = mix(i / n, j / m), b = mix((i + 1) / n, j / m), d = mix((i + 1) / n, (j + 1) / m), e = mix(i / n, (j + 1) / m)
      const k = typeof c === 'number' ? c : c(i, j)
      if (up) g.quad(a, b, d, e, k)
      else g.quad(e, d, b, a, k)
    }
}
/** The frame of a mapped rectangle, long side along u. */
function rectangle(p: Point[]) {
  const [a, b, c] = p,
    l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    w = Math.hypot(c[0] - b[0], c[1] - b[1]),
    mid: Point = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]
  const turn = l > w ? Math.atan2(b[1] - a[1], b[0] - a[0]) : Math.atan2(c[1] - b[1], c[0] - b[0])
  return { f: siteFrame(mid, turn), l: Math.max(l, w) / 2, w: Math.min(l, w) / 2, mid }
}

function collect() {
  works = new Map()
  for (const [x, z, turn] of site.board) file(x, z, (g, light, ground, near) => billboard(g, light, ground, near, x, z, turn))
  for (const [id, x, z, turn] of site.sign) if (!isGone(id)) file(x, z, (g, light, ground, near) => pylon(g, light, ground, near, id, x, z, turn))
  for (const [x, z, turn] of site.lamp)
    file(x, z, (g, light, ground, near) => {
      const y = ground(x, z),
        c = Math.cos(turn),
        s = Math.sin(turn)
      g.cyl(0xa9a498, x, y + 0.3, z, 0.27, 0.75, 0, 0, near ? 10 : 6)
      g.cyl(0x4b4f50, x, y + 4.2, z, 0.075, 8, 0, 0, near ? 7 : 4)
      g.box(0x4b4f50, x + c * 0.45, y + 8.2, z + s * 0.45, 0.9, 0.09, 0.09, -turn)
      g.box(0x3d4142, x + c * 1.05, y + 8.2, z + s * 1.05, 0.72, 0.14, 0.36, -turn)
      light.box(0xffe3b6, x + c * 1.05, y + 8.11, z + s * 1.05, 0.52, 0.05, 0.26, -turn)
    })
  for (const row of site.fence) {
    const [kind] = row,
      p = pairs(row.slice(1))
    for (let i = 1; i < p.length; i++) {
      const [a, b] = [p[i - 1], p[i]]
      file((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (g, _l, ground, near) => (near || kind > 1) && fence(g, ground, near, kind, a, b))
    }
  }
  site.wall.forEach((q, n) => {
    const m = Math.floor(q.length / 8) * 4
    file(q[m], q[m + 1], (g, _l, _ground, near) => retaining(g, q, near, n))
  })
  for (const q of site.court) {
    const r = rectangle(pairs(q))
    file(r.mid[0], r.mid[1], (g, _l, ground, near) => court(g, ground, near, r))
  }
  for (const q of site.field) {
    const p = pairs(q)
    if (p.length !== 4) continue
    const r = rectangle(p)
    file(r.mid[0], r.mid[1], (g, _l, ground) => gridiron(g, ground, r))
  }
  file(1310, -556, ballpark)
  file(690, 215, (g, _l, ground, near) => near && substation(g, ground, [681, 215], 0.3, 5, 4))
  file(196, 1985, (g, _l, ground, near) => near && substation(g, ground, [193, 1983], 1.33, 3, 3))
  graves()
  garden()
}

export const wallRows = (q: number[]) => Array.from({ length: q.length / 4 }, (_, i) => q.slice(i * 4, i * 4 + 4))
/** Limestone courses at the foot of a bank, a cap and a gravel bed behind. */
function retaining(g: Batch, q: number[], near: boolean, seed: number) {
  const rows = wallRows(q),
    tint = [0xc4b593, 0xb9a985, 0xaba79c][seed % 3]
  for (let i = 1; i < rows.length; i++) {
    const [a, b] = [rows[i - 1], rows[i]]
    const f = wall(g, [a[0], a[1]], [b[0], b[1]], 0),
      crown = Math.max(a[3], b[3]) + 0.12,
      foot = Math.min(a[2], b[2]) - 0.5
    if (f.length < 0.3) continue
    f.box(tint, f.m, (crown + foot) / 2, 0.75, f.length + 0.12, crown - foot, 0.34)
    f.box(0xd2c7af, f.m, crown + 0.05, 0.75, f.length + 0.16, 0.11, 0.46)
    // The survey's step is spread over a couple of metres of drawn ground.
    f.box(0x8d8573, f.m, crown - 0.35, -0.45, f.length + 0.1, 0.5, 2.1)
    if (!near) continue
    for (let y = foot + 0.9, k = 0; y < crown - 0.1; y += 0.42, k++) {
      f.box(0x8f8469, f.m, y, 0.93, f.length, 0.025, 0.02)
      for (let t = 0.5 + (k % 2) * 0.55; t < f.length; t += 1.1) f.box(0x8f8469, t, y + 0.21, 0.93, 0.025, 0.4, 0.02)
    }
  }
}

function fence(g: Batch, ground: Ground, near: boolean, kind: number, a: Point, b: Point) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1])
  if (l < 0.4) return
  const f = wall(g, a, b, 0),
    foot = (t: number) => {
      const [x, , z] = f.at(t, 0, 0)
      return ground(x, z)
    }
  if (kind > 1) {
    // Masonry stepped with the grade, in panels no longer than five metres.
    const n = Math.ceil(l / 5),
      tall = kind === 2 ? 2.3 : 0.85
    for (let i = 0; i < n; i++) {
      const t = (i * l) / n,
        T = ((i + 1) * l) / n,
        lo = Math.min(foot(t), foot(T)),
        top = Math.max(foot(t), foot(T)) + tall
      f.box(kind === 2 ? 0xa98a6c : 0xcbbd9f, (t + T) / 2, (lo - 0.4 + top) / 2, 0, T - t, top - lo + 0.4, 0.3)
      f.box(0xd2c7af, (t + T) / 2, top + 0.05, 0, T - t + 0.02, 0.12, 0.42)
    }
    return
  }
  const h = kind === 0 ? 2.05 : 1.75,
    c = kind === 0 ? 0x9a9f9d : 0x25292a,
    n = Math.max(1, Math.round(l / 2.9))
  for (let i = 0; i < n; i++) {
    const t = (i * l) / n,
      T = ((i + 1) * l) / n,
      y = foot(t),
      Y = foot(T)
    f.box(c, t, y + h / 2, 0, 0.07, h + 0.1, 0.07)
    const bar = (lo: number, hi: number) => g.quad(f.at(t, y + lo, 0), f.at(T, Y + lo, 0), f.at(T, Y + hi, 0), f.at(t, y + hi, 0), c)
    bar(h - 0.07, h - 0.02)
    bar(0.12, 0.16)
    const m = kind === 0 ? 7 : 14
    for (let k = 1; k < m; k++) {
      const s = k / m,
        u = t + (T - t) * s,
        v = y + (Y - y) * s,
        r = kind === 0 ? 0.006 : 0.012
      g.quad(f.at(u - r, v + 0.1, 0), f.at(u + r, v + 0.1, 0), f.at(u + r, v + h, 0), f.at(u - r, v + h, 0), c)
    }
    if (kind === 0) for (const e of [0.5, 0.9, 1.3, 1.7]) bar(e, e + 0.012)
  }
  f.box(c, l, foot(l) + h / 2, 0, 0.07, h + 0.1, 0.07)
}

function pylon(g: Batch, light: Batch, ground: Ground, near: boolean, id: string, x: number, z: number, turn: number) {
  const [first, second, paint = 0x33516b] = names[id] ?? ['OPEN'],
    y = ground(x, z),
    tall = second?.startsWith('GAS') ? 7.4 : 8.6
  const c = Math.cos(turn + Math.PI / 2),
    s = Math.sin(turn + Math.PI / 2),
    w = 3.9
  for (const k of [-1.35, 1.35]) g.box(0x54595a, x + c * k, y + tall / 2, z + s * k, 0.2, tall, 0.2, -turn)
  g.box(0xb0aa9c, x, y + 0.15, z, 3.6, 0.5, 0.9, -turn - Math.PI / 2)
  // The two faces look up and down the frontage road.
  for (const d of [-1, 1]) {
    const f = wall(g, [x - c * d * (w / 2), z - s * d * (w / 2)], [x + c * d * (w / 2), z + s * d * (w / 2)], y)
    const panel = (lo: number, hi: number, k: number, word: string, ink: number) => {
      g.quad(f.at(0, lo, 0.24), f.at(w, lo, 0.24), f.at(w, hi, 0.24), f.at(0, hi, 0.24), k)
      if (near) lettering(f, word, w / 2, (lo + hi) / 2, 0.26, Math.min((hi - lo) * 0.62, (w - 0.3) / word.length), ink, light)
    }
    panel(tall - 1.9, tall, paint, first, 0xf3eddc)
    if (second) panel(tall - 3.3, tall - 2, 0xeee9dc, second, paint)
  }
  for (const [lo, hi] of second ? [[tall - 1.95, tall + 0.05], [tall - 3.35, tall - 1.95]] : [[tall - 1.95, tall + 0.05]])
    g.box(0x3d4142, x, y + (lo + hi) / 2, z, w + 0.1, hi - lo, 0.44, -turn - Math.PI / 2)
}

function court(g: Batch, ground: Ground, near: boolean, { f, l, w }: ReturnType<typeof rectangle>) {
  const quad = (u: number, v: number, U: number, V: number) => [f.point(u, v), f.point(U, v), f.point(U, V), f.point(u, V)] as Point[]
  patch(g, ground, quad(-l - 5.6, -w - 3.6, l + 5.6, w + 3.6), 0x4d6f55, 0.052)
  patch(g, ground, quad(-l, -w, l, w), 0x3d5f86, 0.066)
  if (!near) return
  const line = (u: number, v: number, U: number, V: number) => patch(g, ground, quad(Math.min(u, U) - 0.035, Math.min(v, V) - 0.035, Math.max(u, U) + 0.035, Math.max(v, V) + 0.035), 0xe9e8e0, 0.08)
  const alley = w - 1.37
  for (const v of [-w, w, -alley, alley]) line(-l, v, l, v)
  for (const u of [-l, l]) line(u, -w, u, w)
  for (const u of [-6.4, 6.4]) line(u, -alley, u, alley)
  line(-6.4, 0, 6.4, 0)
  const p = siteProps(f, g, ground, near)
  for (const v of [-w - 0.9, w + 0.9]) p.box(0x25292a, 0, p.height(0, v) + 0.55, v, 0.1, 1.1, 0.1)
  const y = p.height(0, 0)
  g.quad(p.at(0, y + 0.12, -w - 0.9), p.at(0, y + 0.12, w + 0.9), p.at(0, y + 0.92, w + 0.9), p.at(0, y + 0.92, -w - 0.9), 0x2b302f)
  g.quad(p.at(0.01, y + 0.92, -w - 0.9), p.at(0.01, y + 0.92, w + 0.9), p.at(0.01, y + 1, w + 0.9), p.at(0.01, y + 1, -w - 0.9), 0xe9e8e0)
}
function gridiron(g: Batch, ground: Ground, { f, l, w }: ReturnType<typeof rectangle>) {
  const quad = (u: number, v: number, U: number, V: number) => [f.point(u, v), f.point(U, v), f.point(U, V), f.point(u, V)] as Point[]
  patch(g, ground, quad(-l, -w, l, w), (i) => (i % 2 ? 0x4d7a3f : 0x558546), 0.05, 4.57)
  for (let u = -l; u <= l + 0.1; u += 4.572) patch(g, ground, quad(u - 0.06, -w, u + 0.06, w), 0xdfe2d6, 0.066, 9)
  for (const v of [-w, w]) patch(g, ground, quad(-l, v - 0.09, l, v + 0.09), 0xdfe2d6, 0.068, 9)
}

const home: Point = [1296.3, -536.6]
const fenceLine: Point[] = [
  [1278.2, -567], [1278.6, -641], [1310, -645.5], [1355, -644], [1380.5, -628.5], [1391, -592], [1394.5, -555.5],
]
function ballpark(g: Batch, light: Batch, ground: Ground, near: boolean) {
  const ring: Point[] = [[1283, -533], [1278.2, -567], ...fenceLine.slice(1), [1343, -540], [1295, -526]]
  // Mown turf in bands, cut to the outfield wall on a five-metre raster.
  const step = near ? 4 : 8
  for (let x = 1276; x < 1396; x += step)
    for (let z = -648; z < -522; z += step) {
      if (!inside(x + step / 2, z + step / 2, ring)) continue
      const q: Point[] = [[x, z], [x + step, z], [x + step, z + step], [x, z + step]]
      patch(g, ground, q, Math.floor(x / 8) % 2 ? 0x2f7d62 : 0x378a6c, 0.05, step)
    }
  const p0 = siteFrame(home, Math.atan2(-15.9, 11.2))
  // Infield: a dirt arc from foul line to foul line around the mound.
  const n = near ? 20 : 10
  const arc = (r: number, R: number, c: number, lift: number, from = -Math.PI / 4, to = Math.PI / 4) => {
    for (let i = 0; i < n; i++) {
      const a = from + ((to - from) * i) / n,
        b = from + ((to - from) * (i + 1)) / n
      patch(g, ground, [p0.point(r * Math.cos(a), r * Math.sin(a)), p0.point(R * Math.cos(a), R * Math.sin(a)), p0.point(R * Math.cos(b), R * Math.sin(b)), p0.point(r * Math.cos(b), r * Math.sin(b))], c, lift, 12)
    }
  }
  arc(26, 45, 0xa9744c, 0.07)
  arc(0, 4, 0xa9744c, 0.071, -Math.PI, Math.PI)
  for (const s of [-1, 1]) {
    const a = (s * Math.PI) / 4,
      at = (r: number, o: number): Point => p0.point(r * Math.cos(a) - o * Math.sin(a), r * Math.sin(a) + o * Math.cos(a))
    patch(g, ground, [at(2, -0.9), at(27, -0.9), at(27, 0.9), at(2, 0.9)], 0xa9744c, 0.069)
    patch(g, ground, [at(1, -0.05), at(94, -0.05), at(94, 0.05), at(1, 0.05)], 0xecebe2, 0.082, 8)
  }
  const [mx, mz] = p0.point(18.4, 0),
    my = ground(mx, mz)
  g.cyl(0xa9744c, mx, my + 0.1, mz, 2.7, 0.26, 0, 0, 14)
  for (const [u, v] of [[19.4, 19.4], [38.8, 0], [19.4, -19.4]]) {
    const [x, z] = p0.point(u, v)
    g.box(0xf0efe8, x, ground(x, z) + 0.14, z, 0.4, 0.1, 0.4, 0.8)
  }
  for (let i = 1; i < fenceLine.length; i++) {
    const f = wall(g, fenceLine[i - 1], fenceLine[i], 0),
      y = Math.min(...[0, f.length].map((t) => { const [x, , z] = f.at(t, 0, 0); return ground(x, z) }))
    f.box(0x2f4a3b, f.m, y + 1.3, 0, f.length + 0.2, 3.4, 0.25)
    f.box(0xc9a23f, f.m, y + 3.04, 0, f.length + 0.2, 0.1, 0.3)
  }
  // Scoreboard over left centre, and six light masts.
  const s = wall(g, [1350, -650], [1326, -650.6], ground(1338, -650))
  s.box(0xb5532e, s.m, 8.2, -0.2, 23, 9, 0.8)
  s.box(0x1f3a30, s.m, 8.2, 0, 21, 7.4, 0.8)
  for (const t of [3, s.m, s.length - 3]) s.box(0xb5532e, t, 3, -0.2, 0.6, 6, 0.6)
  if (near) lettering(s, 'HOME 0  GUEST 0', s.m, 9.8, 0.45, 1.3, 0xe9c25a, light)
  for (const [x, z] of [[1262, -585], [1290, -652], [1378, -642], [1400, -575], [1362, -523], [1255, -530]]) {
    const y = ground(x, z)
    g.cyl(0x8c9190, x, y + 16, z, 0.32, 32, 0, 0, near ? 8 : 5)
    const turn = -Math.atan2(-585 - z, 1330 - x) + Math.PI / 2
    for (let k = 0; k < 4; k++) {
      g.box(0x5a5f5f, x, y + 28.4 + k * 1.15, z, 6.2, 0.16, 0.2, turn)
      for (let j = 0; j < (near ? 7 : 3); j++) {
        const o = near ? (j - 3) * 0.88 : (j - 1) * 2.1
        g.box(0xb9bfbf, x + o * Math.cos(turn), y + 28.8 + k * 1.15, z - o * Math.sin(turn), near ? 0.62 : 1.7, 0.6, 0.34, turn)
      }
    }
  }
}

/** Transformer bays: gantries, tanks with fins, breakers and bushings. */
function substation(g: Batch, ground: Ground, at: Point, turn: number, bays: number, rows: number) {
  const f = siteFrame(at, turn),
    p = siteProps(f, g, ground, true),
    steel = 0x9da3a2
  for (let j = 0; j < rows; j++) {
    const v = (j - (rows - 1) / 2) * 11
    for (let i = 0; i <= bays; i++) {
      const u = (i - bays / 2) * 7,
        y = p.height(u, v)
      for (const d of [-0.5, 0.5]) p.box(steel, u + d, y + 4.4, v, 0.12, 8.8, 0.12)
      for (let k = 0; k < 7; k++) p.box(steel, u, y + 0.8 + k * 1.25, v, 1, 0.07, 0.07)
      if (i === bays) continue
      p.box(steel, u + 3.5, y + 8.7, v, 7, 0.34, 0.34)
      for (const d of [1.6, 3.5, 5.4]) {
        g.cyl(0x7a5440, ...p.at(u + d, y + 8, v), 0.13, 1.1, 0, 0, 7)
        g.cyl(0x7f8584, ...p.at(u + d, y + 7.42, v + 5.5), 0.028, 11, Math.PI / 2, 0, 4)
      }
      const w = v + 5.4,
        Y = p.height(u + 3.5, w)
      if ((i + j) % 3 === 0) {
        p.box(0x8f9894, u + 3.5, Y + 1.7, w, 3.2, 2.7, 2)
        for (let k = 0; k < 9; k++) for (const s of [-1, 1]) p.box(0x7d8682, u + 2.1 + k * 0.35, Y + 1.6, w + s * 1.35, 0.08, 2.1, 0.7)
        for (const d of [-1, 0, 1]) g.cyl(0x7a5440, ...p.at(u + 3.5 + d, Y + 3.6, w), 0.15, 1.2, 0, 0, 8)
        p.box(0xb0aa9c, u + 3.5, Y + 0.1, w, 4.6, 0.5, 4)
      } else
        for (const d of [1.6, 3.5, 5.4]) {
          p.box(0x9aa19e, u + d, Y + 0.9, w, 0.7, 1.5, 0.7)
          g.cyl(0x7a5440, ...p.at(u + d, Y + 2.3, w), 0.13, 1.4, 0, 0, 7)
        }
    }
  }
}

const stone = [0xb9b4a7, 0xa39f95, 0xcfc9ba, 0x8f8c86, 0xb0968c]
export function graveRows(): Point[] {
  const p = pairs(site.grave),
    out: Point[] = []
  if (p.length < 3) return out
  const f = siteFrame(p[0], 1.42)
  const q = p.map(([x, z]) => f.local(x, z)),
    [u0, u1, v0, v1] = [Math.min(...q.map((a) => a[0])), Math.max(...q.map((a) => a[0])), Math.min(...q.map((a) => a[1])), Math.max(...q.map((a) => a[1]))]
  for (let v = v0 + 3; v < v1; v += 4.4)
    for (let u = u0 + 3; u < u1; u += 2.5) {
      const n = hash(Math.round(u) + ':' + Math.round(v))
      // Family plots leave gaps, and a drive runs through every ninth row.
      if (n % 100 < 46 || Math.round((v - v0) / 4.4) % 9 === 0) continue
      const x = f.point(u + ((n >> 4) % 9) * 0.06, v)
      if ([[-3, 0], [3, 0], [0, -3], [0, 3]].every(([a, b]) => inside(x[0] + a, x[1] + b, p))) out.push(x)
    }
  return out
}
function graves() {
  const rows = new Map<string, Point[]>()
  for (const p of graveRows()) rows.set(keyOf(...p), [...(rows.get(keyOf(...p)) ?? []), p])
  for (const list of rows.values())
    file(list[0][0], list[0][1], (g, _l, ground, near) => {
      if (!near) return
      for (const [x, z] of list) {
        const n = hash(x.toFixed(1) + z.toFixed(1)),
          y = ground(x, z),
          c = stone[n % 5],
          turn = -1.42 + ((n >> 3) % 7) * 0.012 - 0.04,
          kind = (n >> 6) % 12
        g.box(0xa8a397, x, y + 0.06, z, 0.35, 0.22, 1.05, turn)
        if (kind === 0) {
          g.box(c, x, y + 0.85, z, 0.16, 1.5, 0.2, turn)
          g.box(c, x, y + 1.15, z, 0.16, 0.2, 0.8, turn)
        } else if (kind === 1) {
          g.box(c, x, y + 0.42, z, 0.62, 0.6, 0.62, turn)
          g.box(c, x, y + 1.35, z, 0.34, 1.4, 0.34, turn)
        } else g.box(c, x, y + 0.45 + (kind % 4) * 0.05, z, 0.17, 0.66 + (kind % 4) * 0.1, 0.62 + (kind % 3) * 0.12, turn)
      }
    })
}
/** Raised beds and a few sheds in the community garden by the lake. */
/** A plant of six crossed leaves, wide at the top. */
function tuft(g: Batch, c: number, x: number, y: number, z: number, r: number, h: number, turn: number) {
  for (let i = 0; i < 6; i++) {
    const a = turn + (i * Math.PI) / 3,
      [u, v] = [Math.cos(a), Math.sin(a)],
      k = h * (i % 2 ? 1 : 0.72)
    const p: V[] = [[x, y, z], [x + u * r * 0.7 - v * 0.13, y + k * 0.6, z + v * r * 0.7 + u * 0.13], [x + u * r, y + k, z + v * r], [x + u * r * 0.7 + v * 0.13, y + k * 0.6, z + v * r * 0.7 - u * 0.13]]
    g.quad(p[0], p[1], p[2], p[3], c)
    g.quad(p[3], p[2], p[1], p[0], c)
  }
}

function garden() {
  const p = pairs(site.garden)
  if (p.length < 3) return
  const [x0, x1, z0, z1] = [Math.min(...p.map((a) => a[0])), Math.max(...p.map((a) => a[0])), Math.min(...p.map((a) => a[1])), Math.max(...p.map((a) => a[1]))]
  for (let x = x0 + 4; x < x1; x += 7)
    for (let z = z0 + 4; z < z1; z += 5) {
      if (![[-3, 0], [3, 0], [0, -2], [0, 2]].every(([a, b]) => inside(x + a, z + b, p))) continue
      const n = hash(Math.round(x) + '/' + Math.round(z))
      if (n % 9 === 0) continue
      file(x, z, (g, _l, ground, near) => {
        if (!near) return
        const y = ground(x, z)
        g.box(0x7a6248, x, y + 0.12, z, 5.2, 0.36, 2.2, 0.1)
        g.box(0x4a3a2b, x, y + 0.29, z, 5, 0.06, 2, 0.1)
        for (let k = 0; k < 8; k++)
          tuft(g, [0x4f6b34, 0x647d3c, 0x3f5a2b, 0x76823f][(n + k) % 4], x - 2.1 + k * 0.6, y + 0.3, z + ((n >> k) % 3) * 0.4 - 0.4, 0.3 + ((n >> k) % 4) * 0.06, 0.4 + ((n >> k) % 5) * 0.16, k * 0.7)
      })
    }
}

/** Poles, walls and columns a walker bumps into, for the simulation's post list. */
export function avenuePosts() {
  const out: { x: number; z: number; r: number }[] = []
  const row = (a: number[], b: number[], d: number) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.round(l / 0.5))
    if (l < 0.3) return
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n
      out.push({ x: a[0] + (b[0] - a[0]) * t - ((b[1] - a[1]) / l) * d, z: a[1] + (b[1] - a[1]) * t + ((b[0] - a[0]) / l) * d, r: 0.26 })
    }
  }
  for (const q of site.wall) wallRows(q).forEach((b, i, all) => i && row(all[i - 1], b, 0.75))
  // Masonry holds; the chain-link is drawn only, so nobody is penned in.
  for (const [kind, ...q] of site.fence) if (kind > 1) pairs(q).forEach((b, i, all) => i && row(all[i - 1], b, 0))
  for (const [x, z] of site.board) out.push({ x, z, r: 0.75 })
  for (const [x, z] of site.lamp) out.push({ x, z, r: 0.28 })
  for (const [, x, z, turn] of site.sign) for (const k of [-1.35, 1.35]) out.push({ x: x + Math.cos(turn + Math.PI / 2) * k, z: z + Math.sin(turn + Math.PI / 2) * k, r: 0.32 })
  return out
}
