import type { Point } from './world'
import type { Ground } from './lavacaDetails'
import { hash, type Batch, type V } from './mesh'
import { courses } from './creekBeds'
import { canopy, onConfluence, paving, piers, strips, terraces, walls, type Strip } from './confluencePlan'
import { creekStreet } from './creekStreets'
import type { Planting } from './trees'
import { wall } from './parks'
import { rod } from './substation'
import { pairs } from './sportsPlan'

// The Confluence as open photographs of 2025 and 2026 show it: a boardwalk of
// pale concrete planks between dark rails, paths on walls of split limestone,
// stepped and tilted beds of it in the banks, boulders in the creek and the
// hotel's Canopy Walk above. src/confluencePlan.ts has what can be walked on.
type Work = (g: Batch, ground: Ground, near: boolean, bare: Ground) => void
type File = (x: number, z: number, work: Work) => void
type Lay = (g: Batch, ground: Ground, near: boolean, ring: Point[], kind: string, more?: number) => void

// Any paler, and the level ones would wear through to asphalt as old lane paint does.
const plank = [0xa59c8b, 0x9e9584, 0xaaa292, 0x999080],
  board = [0x80705f, 0x776857, 0x8a7a68, 0x6e6051],
  slab = [0xbfb7a8, 0xb9b1a2],
  stone = [0xb59a72, 0xa98d66, 0xbfa67e, 0x9c835e, 0xb39c79],
  worn = [0x928469, 0x897b63, 0x9a8c74],
  steel = 0x2a3238,
  shade = 0x6f6555,
  concrete = 0xc9c7bf
const pick = <T>(list: T[], k: string) => list[hash(k) % list.length]
const roll = (k: string) => (hash(k) % 1000) / 1000

/** Cut a length into even pieces no longer than so much. */
const cuts = (from: number, to: number, long: number) => {
  const n = Math.max(1, Math.ceil((to - from) / long - 1e-6))
  return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n)
}

/** The top, the edges and the underside of one stretch. */
function surface(g: Batch, s: Strip, from: number, to: number, near: boolean) {
  const wood = s.id === 'pond',
    tones = wood ? board : s.free ? plank : slab,
    deep = s.free ? 0.3 : 0.55,
    lift = near ? 0.012 : 0.05,
    at = (t: number, d: number, h: number): V => {
      const [x, z] = s.at(t, d)
      return [x, s.height(t) + h, z]
    }
  const row = cuts(from, to, near ? (wood ? 0.3 : s.free ? 0.6 : 1.9) : 6)
  for (let i = 1; i < row.length; i++) {
    const [a, b] = [row[i - 1], row[i]],
      gap = near ? (wood ? 0.02 : 0.015) : 0
    g.quad(at(a, -s.w, lift), at(a, s.w, lift), at(b - gap, s.w, lift), at(b - gap, -s.w, lift), pick(tones, `${s.id}/${i}/${from}`), 1, 1, 0.98)
    // The joint, a hair lower.
    if (near) g.quad(at(b - gap, -s.w, lift - 0.004), at(b - gap, s.w, lift - 0.004), at(b, s.w, lift - 0.004), at(b, -s.w, lift - 0.004), shade)
  }
  for (const [a, b] of pieces(s, from, to))
    for (const e of [-1, 1]) {
      const [p, q] = e > 0 ? [a, b] : [b, a]
      g.quad(at(p, e * s.w, -deep), at(q, e * s.w, -deep), at(q, e * s.w, lift), at(p, e * s.w, lift), s.free && !wood ? 0x8f887a : tones[0], 1, 1, 0.8)
    }
  if (s.free)
    for (const [a, b] of pieces(s, from, to)) g.quad(at(a, s.w, -deep), at(a, -s.w, -deep), at(b, -s.w, -deep), at(b, s.w, -deep), 0x77705f, 1, 1, 0.6)
}
/** A stretch cut where its line bends. */
function pieces(s: Strip, from: number, to: number): [number, number][] {
  const stops = [from, ...s.legs.map((q) => q.s).filter((t) => t > from + 0.05 && t < to - 0.05), to]
  return stops.slice(1).map((t, i) => [stops[i], t])
}

function railing(g: Batch, s: Strip, from: number, to: number, side: number, near: boolean) {
  const range = s.row.rails[side > 0 ? 1 : 0]
  if (!range || typeof range === 'number') return
  const [a, b] = [Math.max(from, range[0]), Math.min(to, range[1], s.length)]
  if (b - a < 0.2) return
  const d = side * (s.w - 0.06),
    at = (t: number, h: number, o = 0): V => {
      const [x, z] = s.at(t, d + o)
      return [x, s.height(t) + h, z]
    }
  const bar = (p: number, q: number, h: number, w: number) => {
    // Three sides of a tube: the top and both faces.
    g.quad(at(p, h, w), at(q, h, w), at(q, h + 2 * w, w), at(p, h + 2 * w, w), steel)
    g.quad(at(q, h, -w), at(p, h, -w), at(p, h + 2 * w, -w), at(q, h + 2 * w, -w), steel)
    g.quad(at(p, h + 2 * w, -w), at(p, h + 2 * w, w), at(q, h + 2 * w, w), at(q, h + 2 * w, -w), 0x3b454c)
  }
  for (const [p, q] of pieces(s, a, b)) {
    bar(p, q, 1.04, 0.03)
    bar(p, q, 0.1, 0.022)
    if (near) for (const h of [0.27, 0.42, 0.57, 0.72, 0.87]) bar(p, q, h, 0.006)
    else {
      g.quad(at(p, 0.5), at(q, 0.5), at(q, 0.56), at(p, 0.56), steel)
      g.quad(at(q, 0.5), at(p, 0.5), at(p, 0.56), at(q, 0.56), steel)
    }
  }
  const posts = cuts(a, b, near ? 1.5 : 4.5)
  for (const t of posts) {
    if (t > b - 0.01 && to < Math.min(range[1], s.length)) continue
    const [x, y, z] = at(t, 0.5),
      q = s.at(Math.min(s.length, t + 0.1)),
      r = s.at(Math.max(0, t - 0.1))
    g.box(steel, x, y, z, 0.045, 1.24, 0.06, Math.atan2(q[0] - r[0], q[1] - r[1]))
  }
}

/** Two steel columns with a beam across, from the bed up to the deck. */
function columns(g: Batch, s: Strip, t: number, near: boolean, bare: Ground) {
  const y = s.height(t) - 0.3,
    e = s.w - 0.35,
    ends = [-e, e].map((d) => s.at(t, d))
  for (const [x, z] of ends) {
    const foot = bare(x, z) - 0.4
    g.cyl(steel, x, (y + foot) / 2, z, 0.13, y - foot, 0, 0, near ? 8 : 4)
  }
  rod(g, steel, [ends[0][0], y - 0.14, ends[0][1]], [ends[1][0], y - 0.14, ends[1][1]], 0.24)
}
/** Two chords and their web hung low along the edges of a footbridge. */
function chords(g: Batch, s: Strip, from: number, to: number, near: boolean) {
  const n = Math.max(1, Math.round((to - from) / 2.6)),
    at = (t: number, d: number, h: number): V => {
      const [x, z] = s.at(t, d)
      return [x, s.height(t) + h, z]
    }
  for (const e of [-1, 1]) {
    const o = e * (s.w + 0.04)
    for (const [p, q] of pieces(s, from, to)) {
      rod(g, steel, at(p, o, -0.18), at(q, o, -0.18), 0.17)
      rod(g, steel, at(p, o * 0.8, -0.66), at(q, o * 0.8, -0.66), 0.13)
    }
    if (near)
      for (let k = 0; k < n; k++) {
        const [a, b, m] = [from + ((to - from) * k) / n, from + ((to - from) * (k + 1)) / n, from + ((to - from) * (k + 0.5)) / n]
        rod(g, steel, at(a, o, -0.2), at(m, o * 0.8, -0.64), 0.07)
        rod(g, steel, at(m, o * 0.8, -0.64), at(b, o, -0.2), 0.07)
      }
  }
}

/** A block of limestone in a bank: its flat top, its split face and the joint beside it. */
function block(g: Batch, near: boolean, k: string, q: (t: 0 | 1, d: 0 | 1, h: number) => V, tall: number, face = stone) {
  const c = pick(face, k),
    lit = pick(stone, k + 't')
  g.quad(q(0, 0, 0), q(0, 1, 0), q(1, 1, 0), q(1, 0, 0), near ? lit : c, 1, 1, 1)
  g.quad(q(0, 1, -tall), q(1, 1, -tall), q(1, 1, 0), q(0, 1, 0), c, 1, 1, 0.84)
  if (!near) return
  const slit = (h: number): V => {
    const [a, b] = [q(1, 1, h), q(0, 1, h)],
      t = 0.035 / Math.max(0.1, Math.hypot(b[0] - a[0], b[2] - a[2])),
      up = (v: number, w: number) => v + (w - v) * t
    return [up(a[0], b[0]), up(a[1], b[1]), up(a[2], b[2])]
  }
  const push = (v: V): V => {
    // A finger's breadth out from the face.
    const [a, b] = [q(1, 0, 0), q(1, 1, 0)],
      l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1
    return [v[0] + ((b[0] - a[0]) / l) * 0.006, v[1], v[2] + ((b[2] - a[2]) / l) * 0.006]
  }
  g.quad(push(slit(-tall)), push(q(1, 1, -tall)), push(q(1, 1, 0)), push(slit(0)), shade)
}

/** The wall of a path down to the creek, every course a little further out. */
function courseWork(g: Batch, s: Strip, from: number, to: number, near: boolean, bare: Ground) {
  const side = s.row.side!,
    high = near ? 0.5 : 1,
    lean = 1.55,
    row = cuts(from, to, near ? 1.7 : 5.5)
  for (let i = 1; i < row.length; i++) {
    const [a, b] = side > 0 ? [row[i - 1], row[i]] : [row[i], row[i - 1]],
      m = (a + b) / 2
    let inner = s.w - 0.04
    for (let k = 0; k < 12; k++) {
      const id = `${s.id}/${from.toFixed(1)}/${i}/${k}`,
        out = s.w + 0.72 + ((k + 1) * high - 0.11) / lean + (near ? 0.09 * roll(id) : 0.05),
        drop = 0.04 + k * high + (near ? 0.05 * roll(id + 'h') : 0),
        foot = bare(...s.at(m, side * out)),
        top = s.height(m) - drop
      if (k && top < foot + 0.1) break
      const last = top - high < bare(...s.at(m, side * (out + high / lean))) - 0.02
      block(
        g,
        near,
        id,
        (t, d, h) => {
          const u = t ? b : a,
            [x, z] = s.at(u, side * (d ? out : inner))
          return [x, s.height(u) - drop + h, z]
        },
        last ? Math.max(high, top - foot + 0.5) : high + 0.07,
        k ? stone : [...stone, ...worn]
      )
      inner = out - 0.12
      if (last) break
    }
  }
}

/** The low wall on the other side, level with the path and backed by the bank. */
function seatWall(g: Batch, s: Strip, from: number, to: number, near: boolean, bare: Ground) {
  const side = -s.row.side!,
    row = cuts(from, to, near ? 2.1 : 6)
  for (let i = 1; i < row.length; i++) {
    const [a, b] = side > 0 ? [row[i - 1], row[i]] : [row[i], row[i - 1]],
      m = (a + b) / 2,
      high = 0.42 + (near ? 0.05 * roll(`${s.id}/seat/${from}/${i}`) : 0),
      foot = Math.min(s.height(m), bare(...s.at(m, side * (s.w + 0.6)))) - 0.4,
      at = (t: 0 | 1, d: number, h: number): V => {
        const u = t ? b : a,
          [x, z] = s.at(u, side * (s.w + d))
        return [x, h < 0 ? foot : s.height(u) + high, z]
      },
      c = pick(stone, `${s.id}/seat/${i}/${from}`)
    g.quad(at(0, 0.08, 1), at(0, 0.56, 1), at(1, 0.56, 1), at(1, 0.08, 1), pick(stone, `${i}/top/${from}`))
    g.quad(at(1, 0.08, -1), at(0, 0.08, -1), at(0, 0.08, 1), at(1, 0.08, 1), c, 1, 1, 0.86)
    g.quad(at(0, 0.56, -1), at(1, 0.56, -1), at(1, 0.56, 1), at(0, 0.56, 1), c, 1, 1, 0.86)
    // The ends show where the wall begins and stops, and as joints between.
    if (near || i === 1) g.quad(at(0, 0.08, -1), at(0, 0.56, -1), at(0, 0.56, 1), at(0, 0.08, 1), shade)
    if (i === row.length - 1) g.quad(at(1, 0.56, -1), at(1, 0.08, -1), at(1, 0.08, 1), at(1, 0.56, 1), shade)
  }
}

/** Rows of blocks that step down a bank, some of them tilted beds. */
function terrace(file: File, [rows, apart, lean, ...q]: number[]) {
  const p = pairs(q)
  for (let i = 1; i < p.length; i++) {
    const [a, b] = p[i - 1],
      [c, d] = p[i],
      l = Math.hypot(c - a, d - b),
      [u, v] = [(c - a) / l, (d - b) / l],
      at = (t: number, o: number): Point => [a + u * t - v * o, b + v * t + u * o]
    file((a + c) / 2, (b + d) / 2, (g, _, near, bare) => {
      for (let r = 0; r < rows; r++) {
        const row = cuts(0, l, near ? 1.9 : 6)
        for (let k = 1; k < row.length; k++) {
          const [s, t] = [row[k - 1], row[k]],
            m = (s + t) / 2,
            id = `${a}/${r}/${k}`
          if (lean && r > 1 && roll(id) < 0.25) continue
          const back = bare(...at(m, r * apart)),
            front = bare(...at(m, (r + 1) * apart)),
            top = back * 0.62 + front * 0.38 + 0.12 + (near ? 0.1 * roll(id + 'h') : 0),
            tip = lean * (t - s) * (0.6 + roll(id + 'l')) * (near ? 1 : 0.4)
          block(
            g,
            near,
            id,
            (e, o, h) => {
              const [x, z] = at(e ? t : s, (r + o) * apart + (o ? 0.12 + (near ? 0.12 * roll(id + 'o') : 0) : 0))
              return [x, top + h + (e ? tip : 0) + (lean && !o ? lean * 1.4 : 0), z]
            },
            Math.max(0.5, top - front + 0.55 + tip)
          )
        }
      }
    })
  }
}

/** A boulder, split and pale, every side a face of its own. */
function boulder(g: Batch, x: number, y: number, z: number, r: number, k: string, near: boolean) {
  const n = near ? (r > 0.5 ? 6 : 5) : 4,
    c = pick([0xad9f88, 0xa2947c, 0xb6a891, 0xa89277], k),
    turn = roll(k) * 6.28,
    high = r * (0.5 + 0.45 * roll(k + 'h')),
    lean = (roll(k + 'l') - 0.5) * 0.5 * r
  const ring = (wide: number, h: number, m: string): V[] =>
    Array.from({ length: n }, (_, j) => {
      const t = turn + ((j + 0.35 * roll(`${k}/${j}${m}`)) / n) * Math.PI * 2,
        w = r * wide * (0.85 + 0.3 * roll(`${k}/${j}/${m}`))
      return [x + Math.cos(t) * w + (h > 0 ? lean * h : 0), y + high * h * (0.9 + 0.2 * roll(`${k}${j}${m}`)) - (h < 0 ? 0.35 * r : 0), z + Math.sin(t) * w * 0.8]
    })
  const foot = ring(1, -0.01, 'a'),
    waist = near ? ring(0.98, 0.5, 'b') : foot,
    top = ring(0.6, 1, 'c')
  for (let j = 0; j < n; j++) {
    const i = (j + 1) % n,
      tone = roll(`${k}/${j}`) * 0.16
    if (near) g.quad(foot[i], foot[j], waist[j], waist[i], c, 1, 1, 0.66 + tone)
    g.quad(waist[i], waist[j], top[j], top[i], c, 1, 1, 0.82 + tone)
  }
  const first = g.pos.length / 3
  for (const q of top) g.vertex(...q, c, 1)
  for (let j = 1; j < n - 1; j++) g.idx.push(first, first + j + 1, first + j)
}
/** A clump of long grass. */
function tuft(g: Batch, x: number, y: number, z: number, r: number, k: string) {
  const turn = roll(k) * 6.28,
    dry = roll(k + 'd') > 0.6
  for (let j = 0; j < 7; j++) {
    const t = turn + j * 2.39996,
      [u, v] = [Math.cos(t), Math.sin(t)],
      w = 0.04 + r * 0.06,
      [a, b] = [x + u * r * 0.3, z + v * r * 0.3],
      first = g.pos.length / 3
    g.vertex(a + w * v, y - 0.15, b - w * u, 0x3c4a2b)
    g.vertex(a - w * v, y - 0.15, b + w * u, 0x465430)
    g.vertex(a + u * r * 0.35, y + r * (0.6 + 0.8 * roll(`${k}${j}`)), b + v * r * 0.35, dry ? 0xa39a56 : 0x748a45)
    g.idx.push(first, first + 1, first + 2)
  }
}

/** Where the banks are planted: x, z, breadth, and whether with grass. */
let planted: [number, number, number, boolean, string][] | undefined
function plants() {
  if (planted) return planted
  planted = []
  const clear = (x: number, z: number) =>
    !onConfluence(x, z, 0.9) &&
    creekStreet(x, z) === undefined &&
    piers.every(([a, b]) => Math.hypot(a - x, b - z) > 1.4)
  for (const course of courses)
    course.forEach((s, i) => {
      if (s.x < -30 || s.x > 326 || s.z < 1200 || s.z > 1522) return
      for (const e of [-1, 1])
        for (let k = 0; k < 16; k++) {
          const id = `plant/${i}/${e}/${k}`,
            o = e * ((e < 0 ? s.left : s.right) + 0.2 + 7.5 * roll(id) ** 1.5),
            t = (roll(id + 't') - 0.5) * 5,
            [x, z] = [s.x + s.u * t - s.v * o, s.z + s.v * t + s.u * o]
          if (roll(`gap/${Math.floor(i / 2)}/${e}`) < 0.14 || !clear(x, z)) continue
          planted!.push([x, z, 0.4 + 0.8 * roll(id + 'r') ** 1.6, roll(id + 'g') < 0.45, id])
        }
    })
  return planted
}
/** The shrubs of one cell of 240 metres, in the planting the other small green shares. */
export function creekside(x: number, z: number, planting: Planting, bare: Ground) {
  const cell = (n: number) => Math.floor(n / 240)
  for (const [a, b, r, grass, id] of plants())
    if (!grass && cell(a) === cell(x) && cell(b) === cell(z)) planting.shrub([a, bare(a, b) - 0.08, b], r, r * (1 + 0.7 * roll(id + 'h')))
}

/** The Canopy Walk: a floor and a roof that wind alike, on four tall piers. */
const canopyFloor = 17.4,
  canopyRoof = 21.8
function canopyWalk(g: Batch, near: boolean, from: number, to: number) {
  const n = canopy.length / 3
  // The outline, smoothed between its measured places.
  const knot = (i: number) => canopy.slice(Math.max(0, Math.min(n - 1, i)) * 3, Math.max(0, Math.min(n - 1, i)) * 3 + 3)
  const mid = (t: number) => {
    const i = Math.min(n - 2, Math.floor(t)),
      f = t - i,
      [a, b, c, d] = [knot(i - 1), knot(i), knot(i + 1), knot(i + 2)]
    return [0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3))
  }
  const at = (t: number, e: number, y: number, grow = 0): V => {
    const [x, z, w] = mid(t),
      [a, b] = [mid(Math.max(0, t - 0.05)), mid(Math.min(n - 1.0001, t + 0.05))],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      o = e * (w + grow)
    return [x - ((b[1] - a[1]) / l) * o, y, z + ((b[0] - a[0]) / l) * o]
  }
  const m = near ? 5 : 2
  for (let k = from * m; k < to * m; k++) {
    const [a, b] = [k / m, Math.min(n - 1.0001, (k + 1) / m)]
    for (const [y, deep, grow] of [[canopyFloor, 0.4, 0], [canopyRoof, 0.3, 0.35]]) {
      g.quad(at(a, -1, y, grow), at(a, 1, y, grow), at(b, 1, y, grow), at(b, -1, y, grow), 0xa9a79f)
      g.quad(at(a, 1, y - deep, grow), at(a, -1, y - deep, grow), at(b, -1, y - deep, grow), at(b, 1, y - deep, grow), 0xb2afa6, 1, 1, 0.8)
      g.quad(at(a, 1, y - deep, grow), at(b, 1, y - deep, grow), at(b, 1, y, grow), at(a, 1, y, grow), concrete, 1, 1, 0.9)
      g.quad(at(b, -1, y - deep, grow), at(a, -1, y - deep, grow), at(a, -1, y, grow), at(b, -1, y, grow), concrete, 1, 1, 0.9)
    }
    for (const e of [-0.94, 0.94]) {
      if (near) rod(g, steel, at(a, e, canopyFloor), at(a, e, canopyFloor + 1.1), 0.05)
      rod(g, steel, at(a, e, canopyFloor + 1.08), at(b, e, canopyFloor + 1.08), 0.06)
      if (near) rod(g, steel, at(a, e, canopyFloor + 0.55), at(b, e, canopyFloor + 0.55), 0.03)
    }
  }
}

export function confluenceWorks(file: File, lay: Lay) {
  for (const s of strips) {
    const stops = cuts(0, s.length, 16)
    for (let i = 1; i < stops.length; i++) {
      const [a, b] = [stops[i - 1], stops[i]],
        [x, z] = s.at((a + b) / 2)
      file(x, z, (g, _, near, bare) => {
        surface(g, s, a, b, near)
        for (const side of [-1, 1]) railing(g, s, a, b, side, near)
        for (const t of s.columns) if (t >= a && t < b) columns(g, s, t, near, bare)
        if (s.row.open && !s.columns.length) chords(g, s, Math.max(a, s.row.open![0] - 1), Math.min(b, s.row.open![1] + 1), near)
        if (s.row.side) {
          courseWork(g, s, a, b, near, bare)
          seatWall(g, s, a, b, near, bare)
        }
      })
    }
  }
  for (const [w, ...q] of paving) {
    const p = pairs(q)
    for (let i = 1; i < p.length; i++) {
      // Both edges cut to meet the next stretch.
      const edge = (k: number, e: number): Point => {
        const a = p[Math.max(0, k - 1)],
          b = p[k],
          c = p[Math.min(p.length - 1, k + 1)],
          l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1
        return [b[0] - ((c[1] - a[1]) / l) * w * e, b[1] + ((c[0] - a[0]) / l) * w * e]
      }
      const ring = [edge(i - 1, -1), edge(i - 1, 1), edge(i, 1), edge(i, -1)]
      file((p[i - 1][0] + p[i][0]) / 2, (p[i - 1][1] + p[i][1]) / 2, (g, ground, near) => lay(g, ground, near, ring, 'slab'))
    }
  }
  for (const t of terraces) terrace(file, t)
  for (const [high, ...q] of walls) file(q[0], q[1], (g, _, near, bare) => wall(g, bare, near, high, 0.5, pairs(q)))
  const last = canopy.length / 3 - 1
  file(90, 1355, (g, _, near) => canopyWalk(g, near, 0, last))
  for (const [x, z] of piers)
    file(x, z, (g, _, near, bare) => {
      const y = bare(x, z) - 0.5
      g.box(concrete, x, (y + canopyRoof) / 2, z, 0.95, canopyRoof - y, 1.15, 0.35)
    })
  for (const [x, z, r, grass, id] of plants())
    if (grass)
      file(x, z, (g, _, near, bare) => {
        if (near) tuft(g, x, bare(x, z), z, r, id)
      })
  // Boulders along the creek's edges, more of them where the photographs show most.
  for (const course of courses)
    course.forEach((s, i) => {
      if (s.x < -30 || s.x > 326 || s.z < 1200 || s.z > 1522) return
      // In heaps, with open bank between them.
      const heap = roll(`heap/${Math.floor(i / 3)}/${course.length}`)
      if (heap < 0.4) return
      const many = Math.round((s.z < 1312 ? 7 : s.z > 1435 ? 6 : 4) * heap)
      for (let k = 0; k < many; k++) {
        const id = `${i}/${k}/${s.x}`,
          e = roll(`side/${Math.floor(i / 3)}`) < 0.5 === roll(id) < 0.8 ? -1 : 1,
          o = e * ((e < 0 ? s.left : s.right) * (0.45 + 0.75 * roll(id + 'o'))),
          t = (roll(id + 't') - 0.5) * 5,
          [x, z] = [s.x + s.u * t - s.v * o, s.z + s.v * t + s.u * o],
          r = 0.25 + 0.95 * roll(id + 'r') ** 2.5
        if (onConfluence(x, z, r + 0.5)) continue
        file(x, z, (g, _, near, bare) => {
          if (near || r > 0.55) boulder(g, x, Math.max(bare(x, z), s.y - 0.35), z, r, id, near)
        })
      }
    })
}
