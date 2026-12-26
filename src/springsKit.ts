import { free } from './free'
import type { Face } from './frontage'
import { shade, type Batch, type V } from './mesh'
import { lettering } from './rioLetters'
import type { Point } from './world'

// Shapes that Barton Springs is built of: coursed limestone, slabs, tubes.

/** Marks of the city's paint: bricks and blocks, tiles, formed concrete, aggregate. */
const blocks = 1000,
  tiles = 3000,
  formed = 11000,
  pebbles = 22000
/** Sheet metal and printed cloth, without the streaks of rain that masonry has. */
export const sleek = 8500
export type Look = 'stone' | 'tile' | 'cast' | 'plain'
/** A number between nought and one that stays the same for the same place. */
export const dice = (a: number, b = 0, c = 0) => {
  const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453
  return s - Math.floor(s)
}
/**
 * Packs a batch between two shapes, before its lists grow long. A long list is
 * copied each time it grows, and the browser leaves the copies lying for a
 * minute: thirty megabytes for the pool, on a phone in the middle of a run.
 * The city's own batches keep their room from block to block and stay as they are.
 */
export function stow(g: Batch) {
  if (g.pos.length > 9000 && Array.isArray(g.pos)) g.pack()
}
/** Gives what is drawn, no more than a few faces at a time, the look of sheet metal or cloth. */
export function polish(g: Batch, draw: () => void) {
  const n = g.uv.length
  draw()
  // It may have been packed away on the way.
  for (let i = g.uv.length < n ? 0 : n; i < g.uv.length; i += 2) g.uv[i] = sleek
}
/** Numbers in a row that gives its memory back when it grows and when it is done. */
export class Row<A extends Float32Array | Uint32Array> {
  length = 0
  constructor(private held: A) {}
  push(...more: number[]) {
    if (this.length + more.length > this.held.length) {
      const old = this.held
      this.held = new (old.constructor as new (n: number) => A)(old.length * 2)
      this.held.set(old)
      free(old)
    }
    this.held.set(more, this.length)
    this.length += more.length
  }
  /** What it holds, at its own size. The row is empty from then on. */
  done() {
    const out = this.held.slice(0, this.length) as A
    free(this.held)
    this.length = 0
    return out
  }
}
/** An upright face from a to b. Limestone is darker under its head, where the rain has run, and at its foot. */
export function face(g: Batch, a: Point, b: Point, lo: number, hi: number, c: number, look: Look = 'plain') {
  stow(g)
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    start = Math.floor(dice(a[0], a[1]) * 200)
  const [wide, high, from] = look === 'stone' ? [0.52, 0.235, blocks] : look === 'tile' ? [0.6, 0.3, tiles] : [1, 1, look === 'cast' ? formed : 0]
  const rows: [number, number][] =
    look === 'stone' && hi - lo > 1.6
      ? [[lo, 0.82], [lo + 0.7, 1], [hi - 1.05, 0.98], [hi - 0.45, 0.68], [hi, 0.5]]
      : [[lo, look === 'plain' ? 0.94 : 0.88], [hi, 1]]
  for (let i = 1; i < rows.length; i++) {
    const n = g.pos.length / 3,
      [y0, k0] = rows[i - 1],
      [y1, k1] = rows[i],
      u = from ? from + start : 0
    g.vertex(a[0], y0, a[1], c, u, y0 / high, k0)
    g.vertex(b[0], y0, b[1], c, u + (from ? l / wide : 0), y0 / high, k0)
    g.vertex(b[0], y1, b[1], c, u + (from ? l / wide : 0), y1 / high, k1)
    g.vertex(a[0], y1, a[1], c, u, y1 / high, k1)
    g.triangle(n, n + 1, n + 2)
    g.triangle(n, n + 2, n + 3)
  }
}
/** A level sheet of aggregate, or plain. */
export function level(g: Batch, p: Point[], y: number, c: number, rough = true) {
  stow(g)
  const i = g.uv.length
  g.cap(p, y, c)
  if (rough)
    p.forEach(([x, z], k) => {
      g.uv[i + k * 2] = pebbles + x + 3130
      g.uv[i + k * 2 + 1] = z - 1150
    })
}
/** A block with upright sides over any outline. */
export function block(g: Batch, p: Point[], lo: number, hi: number, c: number, look: Look = 'plain', top = c, under = false) {
  p.forEach((a, i) => face(g, a, p[(i + 1) % p.length], lo, hi, c, look))
  level(g, p, hi, top, false)
  if (under) level(g, p, lo, c, false)
}
/** Steps down a line that is told from its top: each as wide as the way, and as deep as a tread. */
export function flight(g: Batch, line: readonly (readonly [number, number, number])[], half: number, tone: number, edge: number) {
  for (let i = 1; i < line.length; i++) {
    const [ax, az, ay] = line[i - 1],
      [bx, bz, by] = line[i],
      l = Math.hypot(bx - ax, bz - az),
      n = Math.max(1, Math.round((ay - by) / 0.16)),
      [u, v] = [(bx - ax) / l, (bz - az) / l]
    if (ay - by < 0.1) continue
    for (let k = 0; k < n; k++) {
      const [s, e] = [(k * l) / n, ((k + 1) * l) / n],
        y = ay + ((by - ay) * (k + 0.45)) / n + 0.02,
        at = (t: number, d: number): Point => [ax + u * t - v * d, az + v * t + u * d],
        p = [at(s, -half), at(e, -half), at(e, half), at(s, half)]
      level(g, p, y, tone)
      face(g, p[1], p[2], y - (ay - by) / n - 0.06, y, tone, 'cast')
      face(g, p[0], p[1], y - 0.3, y, tone, 'cast')
      face(g, p[3], p[2], y - 0.3, y, tone, 'cast')
      level(g, [at(e - 0.05, -half), at(e, -half), at(e, half), at(e - 0.05, half)], y + 0.004, edge, false)
    }
  }
}
/** Two crossed strips from one place to another: a pipe or a pole from a few steps away. */
export function tube(g: Batch, a: V, b: V, w: number, c: number) {
  stow(g)
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    l = Math.hypot(...d) || 1,
    flat = Math.hypot(d[0], d[2]),
    s: V = flat < 0.01 * l ? [w / 2, 0, 0] : [(-d[2] / flat) * (w / 2), 0, (d[0] / flat) * (w / 2)],
    u: V = [(s[1] * d[2] - s[2] * d[1]) / l, (s[2] * d[0] - s[0] * d[2]) / l, (s[0] * d[1] - s[1] * d[0]) / l]
  for (const o of [s, u]) g.quad([a[0] - o[0], a[1] - o[1], a[2] - o[2]], [a[0] + o[0], a[1] + o[1], a[2] + o[2]], [b[0] + o[0], b[1] + o[1], b[2] + o[2]], [b[0] - o[0], b[1] - o[1], b[2] - o[2]], c)
}
export const tubes = (g: Batch, w: number, c: number, ...p: V[]) => p.slice(1).forEach((q, i) => tube(g, p[i], q, w, c))
/** A weathered boulder or a ledge's slab: its outline crooked, its top smaller than its foot. */
export function boulder(g: Batch, x: number, y: number, z: number, u: number, h: number, v: number, turn: number, c: number) {
  stow(g)
  const n = 7,
    at = (i: number, k: number, up: number): V => {
      const t = (i / n) * Math.PI * 2 + 0.4 * dice(x, z, i),
        r = k * (0.8 + 0.28 * dice(z, x, i + 9)),
        [p, q] = [Math.cos(t) * u * r, Math.sin(t) * v * r]
      return [x + p * Math.cos(turn) - q * Math.sin(turn), y + up * (0.88 + 0.2 * dice(x + i, z)), z + p * Math.sin(turn) + q * Math.cos(turn)]
    }
  const tint = shade(c),
    put = (p: V, k: number) => {
      g.pos.push(...p)
      g.rgb.push(tint[0] * k, tint[1] * k, tint[2] * k)
      g.uv.push(0, 0)
    }
  for (let i = 0; i < n; i++) {
    const m = g.pos.length / 3
    for (const [j, k, up, tone] of [[i, 1, -0.3 * h, 0.66], [i + 1, 1, -0.3 * h, 0.66], [i + 1, 0.98, h * 0.7, 0.9], [i, 0.98, h * 0.7, 0.9], [i, 0.82, h, 1.04], [i + 1, 0.82, h, 1.04]]) put(at(j % n, k, up), tone)
    put([x, y + h, z], 1.08)
    for (const t of [[0, 1, 2], [0, 2, 3], [3, 2, 5], [3, 5, 4], [4, 5, 6]]) g.idx.push(m + t[0], m + t[1], m + t[2])
  }
}
/**
 * Words to be read from some way off: strokes thin enough that a W keeps its
 * gaps, and each letter as wide as it needs. No wider in all than `most`, and
 * drawn out in height by `tall`.
 */
export function legend(f: Face, words: string, x: number, y: number, d: number, size: number, c: number, most = Infinity, tall = 1) {
  const stroke = 0.46,
    gap = 1.5,
    broad = (k: string) => k === 'M' || k === 'W',
    wide = (k: string) => (k === ' ' ? 1.2 : k === 'I' ? 0 : k === '1' ? 2 : broad(k) ? 5.4 : 4) + 2 * stroke,
    all = [...words].reduce((n, k) => n + wide(k) + gap, -gap),
    s = Math.min(size / 6, most / all)
  let from = x - (all * s) / 2
  for (const k of words) {
    const o = from + (wide(k) * s) / 2,
      by = broad(k) ? 1.35 : 1
    lettering({ ...f, at: (t, h, e) => f.at(o + (t - o) * by, y + (h - y) * tall, e) }, k, o, y, d, s * 6, c, undefined, stroke, true)
    from += (wide(k) + gap) * s
  }
}
/** Something to letter on that lies flat: read by one who looks along `turn`, clockwise from the north. */
export function lying(g: Batch, x: number, y: number, z: number, turn: number): Face {
  const [u, v] = [Math.cos(turn), Math.sin(turn)],
    at = (t: number, h: number, d: number): V => [x + t * u + h * v, y + d, z + t * v - h * u]
  return {
    at, box: () => {}, length: 0, m: 0, g,
    plate: (c, t, h, d, w, r, b = g) => b.quad(at(t - w / 2, h - r / 2, d), at(t + w / 2, h - r / 2, d), at(t + w / 2, h + r / 2, d), at(t - w / 2, h + r / 2, d), c),
  }
}
