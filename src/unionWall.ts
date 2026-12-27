import { Color } from 'three'
import type { File } from './unionArt'
import type { Ground } from './lavacaDetails'
import type { Batch, V } from './mesh'
import { dice, stow } from './springsKit'
import { screen } from './unionPlan'
import type { Point } from './world'
import { linedGrey, linedWall } from './windowGrid'

// The folded wall along Walter Seaholm Drive. In life every panel is painted
// with black lines on white, by an artist; these are bundles of lines of our
// own, laid by numbers: docs/union-pacific.md.
const cope = 0xa7a193,
  top = 0x8f8a7c

/** What lies of a shape between two uprights, a foot and a head. */
function clipped(p: Point[], l: number, lo: number, hi: number): Point[] {
  for (const [k, edge, way] of [[0, 0, 1], [0, l, -1], [1, lo, 1], [1, hi, -1]] as const) {
    const out: Point[] = []
    p.forEach((b, i) => {
      const a = p[(i + p.length - 1) % p.length],
        [s, t] = [(a[k] - edge) * way, (b[k] - edge) * way]
      if (s >= 0 !== t >= 0) {
        const f = s / (s - t)
        out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f])
      }
      if (t >= 0) out.push(b)
    })
    p = out
  }
  return p
}
/** Bundles of straight and bent lines for one panel, each line a chain of four-cornered pieces, with its width. */
function* strokes(k: number, l: number, lo: number, hi: number): Generator<[Point[], number]> {
  const at = (n: number) => dice(k + 1, n, 3.7),
    tall = hi - lo
  // One wide bow of thin lines, or two.
  for (let b = 0; b < 1 + Math.floor(at(1) * 1.7); b++) {
    const r = (n: number) => at(10 + b * 9 + n),
      x = l * (r(0) * 1.8 - 0.4),
      y = lo + tall * (r(1) * 1.3 - 0.15),
      from = 0.9 + 1.7 * r(2),
      pitch = 0.15 + 0.1 * r(3),
      lines = 6 + Math.floor(5 * r(4)),
      start = Math.PI * 2 * r(5),
      sweep = Math.PI * (0.8 + 0.7 * r(6)),
      parts = 9
    for (let i = 0; i < lines; i++) {
      const s = from + i * pitch,
        t = s + pitch * (0.22 + 0.4 * dice(k, b, i) ** 2)
      for (let j = 0; j < parts; j++) {
        const [p, q] = [start + (sweep * j) / parts, start + (sweep * (j + 1)) / parts]
        yield [[[x + Math.cos(p) * s, y + Math.sin(p) * s], [x + Math.cos(p) * t, y + Math.sin(p) * t], [x + Math.cos(q) * t, y + Math.sin(q) * t], [x + Math.cos(q) * s, y + Math.sin(q) * s]], t - s]
      }
    }
  }
  // And three straight ones across it: nearly level, nearly upright, and aslant.
  for (let b = 0; b < 3; b++) {
    const r = (n: number) => at(40 + b * 9 + n),
      slope = b === 0 ? (r(0) - 0.5) * 0.35 : b === 1 ? Math.PI / 2 + (r(0) - 0.5) * 0.2 : (r(0) < 0.5 ? -1 : 1) * (0.45 + 0.5 * r(7)),
      [u, w] = [Math.cos(slope), Math.sin(slope)],
      [x, y] = [l * r(1), lo + tall * (0.12 + 0.76 * r(2))],
      pitch = 0.12 + 0.13 * r(3),
      lines = b === 1 ? 3 + Math.floor(3 * r(4)) : 4 + Math.floor(4 * r(4))
    for (let i = 0; i < lines; i++) {
      const s = i * pitch,
        t = s + pitch * (0.2 + 0.5 * dice(b, k, i) ** 1.5),
        // They begin and end raggedly, like strokes of a wide brush.
        [a, c] = [-(0.7 + 3.4 * r(5)) - 0.5 * dice(i, k, b), 0.7 + 3.4 * r(6) + 0.5 * dice(i, b, k)]
      yield [[[x + u * a - w * s, y + w * a + u * s], [x + u * c - w * s, y + w * c + u * s], [x + u * c - w * t, y + w * c + u * t], [x + u * a - w * t, y + w * a + u * t]], t - s]
    }
  }
}

const area = (p: Point[]) => p.reduce((n, a, i) => ((b) => n + (a[0] * b[1] - b[0] * a[1]) / 2)(p[(i + 1) % p.length]), 0)
type Panel = { lines: { p: Point[]; wide: number }[]; usual: number; black: (t: number, h: number) => number }
/** What is painted on a panel, and how black it is on the whole here: a plane, which every triangle keeps exactly. */
function painted(k: number, l: number, lo: number, hi: number, corners: Point[]): Panel {
  const lines: Panel['lines'] = [],
    tall = hi - lo
  if (tall < 0.8) return { lines, usual: 0.05, black: () => 0 }
  let all = 0,
    widths = 0,
    along = 0,
    up = 0
  for (const [q, wide] of strokes(k, l, lo, hi)) {
    const p = clipped(q, l, lo, hi),
      n = area(p)
    if (p.length < 3 || Math.abs(n) < 0.002) continue
    // Counted round so that it is seen from the street.
    lines.push({ p: n > 0 ? p : p.reverse(), wide })
    widths += Math.abs(n) * wide
    const m = Math.abs(n) / p.length
    for (const [t, h] of p) [all, along, up] = [all + m, along + m * (t - l / 2), up + m * (h - (lo + hi) / 2)]
  }
  // Where lines cross they are black only once.
  const box = l * tall,
    whole = 1 - Math.exp(-all / box),
    [a, b] = [(along * 12) / (box * l * l), (up * 12) / (box * tall * tall)].map((n) => n * (1 - whole)),
    lean = (t: number, h: number) => a * (t - l / 2) + b * (h - (lo + hi) / 2),
    // Not past white or black at any corner of the panel.
    s = Math.min(1, ...corners.map(([t, h]) => ((n) => (0.95 * (n < 0 ? whole : 1 - whole)) / Math.max(Math.abs(n), 1e-6))(lean(t, h))))
  return { lines, usual: widths / all, black: (t, h) => whole + s * lean(t, h) }
}
const encoded = new Color()
/** The shade at a corner in the red, the share of black in the blue: src/windowGrid.ts reads them. */
const code = (black: number, shaded: number) => encoded.setRGB(shaded, 0, black).getHex()
/** The same grey as a plain colour. */
const grey = (black: number) => encoded.setRGB(...(linedGrey(black) as V)).getHex()

/** The walk between the wall and the kerb, with bare soil in the folds. */
function foot(g: Batch, bare: Ground) {
  const corners = screen.filter((q) => q.tip),
    laid = (x: number, z: number, h: number): V => [x, bare(x, z) + h, z],
    out = ({ face: [x, , z], back }: (typeof screen)[number], d: number, h: number) => laid(x - back[0] * d, z - back[1] * d, h)
  for (let i = 1; i < corners.length; i++) {
    const [p, q] = [corners[i - 1], corners[i]],
      n = screen.indexOf(p),
      m: Point = [(p.face[0] + q.face[0]) / 2, (p.face[2] + q.face[2]) / 2]
    stow(g)
    // From the wall out, and from the north to the south: seen from above.
    for (const [a, b] of [[p.face, [m[0], 0, m[1]]], [[m[0], 0, m[1]], q.face]] as [V, V][]) {
      const [e, f] = [[a[0] - p.back[0] * 0.8, a[2] - p.back[1] * 0.8], [b[0] - q.back[0] * 0.8, b[2] - q.back[1] * 0.8]]
      g.quad(laid(e[0], e[1], 0.15), laid(a[0], a[2], 0.15), laid(b[0], b[2], 0.15), laid(f[0], f[1], 0.15), 0xa8a294)
    }
    const [a, b] = [screen[n + 1], screen[n + 2]]
    g.quad(out(p, 0, 0.14), out(a, 0, 0.14), out(b, 0, 0.14), out(q, 0, 0.14), 0x5a4a3b)
  }
}

const panels: Panel[] = []
export function foldedWall(file: File) {
  file(-1261, 819, (g, _, near, bare) => {
    if (near) foot(g, bare)
    const feet = screen.map(({ face: [x, , z], back }) => Math.min(bare(x - back[0] * 0.6, z - back[1] * 0.6), bare(x - back[0] * 1.6, z - back[1] * 1.6)) - 0.35)
    for (let i = 1; i < screen.length; i++) {
      // From the left to the right for one who stands in the street.
      const [p, q] = [screen[i], screen[i - 1]],
        [a, b]: Point[] = [[p.face[0], p.face[2]], [q.face[0], q.face[2]]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        [u, w] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
        on = (t: number, y: number, d: number): V => [a[0] + u * t - w * d, y, a[1] + w * t + u * d]
      const lo = Math.max(feet[i], feet[i - 1]) + 0.3,
        hi = Math.min(p.face[1], q.face[1]) - 0.17,
        { lines, usual, black } = (panels[i] ??= painted(i, l, lo, hi, [[0, feet[i]], [l, feet[i - 1]], [l, q.face[1]], [0, p.face[1]]])),
        from = (i * 7.3) % 35,
        // A little darker towards the foot.
        shaded = (t: number, h: number) => {
          const [f, e] = [feet[i] + ((feet[i - 1] - feet[i]) * t) / l, p.face[1] + ((q.face[1] - p.face[1]) * t) / l]
          return 0.74 + (0.26 * (h - f)) / (e - f)
        },
        put = (t: number, h: number, d: number, wide?: number) => {
          if (near) g.vertex(...on(t, h, d), code(black(t, h), shaded(t, h)), linedWall(from + t, wide ?? usual, !!wide), h)
          else g.vertex(...on(t, h, d), grey(black(t, h)), 11000 + from + t, h, shaded(t, h))
        }
      stow(g)
      const n = g.pos.length / 3
      put(0, feet[i], 0)
      put(l, feet[i - 1], 0)
      put(l, q.face[1], 0)
      put(0, p.face[1], 0)
      g.triangle(n, n + 1, n + 2)
      g.triangle(n, n + 2, n + 3)
      // The coping, a hand high and two fingers proud of the face.
      stow(g)
      const [y, Y] = [p.face[1], q.face[1]]
      g.quad(on(0, y - 0.17, 0.05), on(l, Y - 0.17, 0.05), on(l, Y + 0.04, 0.05), on(0, y + 0.04, 0.05), cope)
      g.quad(on(0, y + 0.04, 0.05), on(l, Y + 0.04, 0.05), [q.rear[0], Y + 0.04, q.rear[2]], [p.rear[0], y + 0.04, p.rear[2]], top)
      if (!near) continue
      for (const { p: c, wide } of lines) {
        stow(g)
        const m = g.pos.length / 3
        for (const [t, h] of c) put(t, h, 0.014, wide)
        for (let j = 2; j < c.length; j++) g.triangle(m, m + j - 1, m + j)
      }
    }
  })
}
