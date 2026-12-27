import type { Point } from './world'
import type { Batch, V } from './mesh'
import type { Plates } from './lavacaDetails'

// Roofs that slope from an eave to a ring further in: tiled skirts round a
// sunken flat middle, hips whose ring is a line, and single slopes whose ring
// is one of their own edges. Nothing here may import the renderer.
/** Corner for corner, the eave (o) at y and the upper edge (i) at Y. */
export type Slope = { o: Point[]; i: Point[]; y: number; Y: number }
const signed = (p: Point[]) => p.reduce((s, [x, z], i) => s + x * p[(i + 1) % p.length][1] - z * p[(i + 1) % p.length][0], 0)
const between = ({ o, i }: Slope, t: number) => o.map(([x, z], k): Point => [x + (i[k][0] - x) * t, z + (i[k][1] - z) * t])

/** What holds a person up there: a few level steps, each halfway up its part of the slope. */
export function steps(s: Slope, from: number | null): Plates {
  const n = Math.max(1, Math.ceil((s.Y - s.y) / 1.6))
  return Array.from({ length: n }, (_, k): Plates[number] => {
    const p = between(s, k / n)
    return [[...p, p[0], ...s.i, s.i[0]], from, s.y + ((s.Y - s.y) * (k + 0.5)) / n]
  })
}
/** The slopes themselves, with the courses of clay tile along them or plain. */
export function slopes(g: Batch, { o, i, y, Y }: Slope, color: (k: number) => number, tile: boolean) {
  for (let k = 0; k < o.length; k++) {
    const m = (k + 1) % o.length,
      [ax, az] = o[k],
      [bx, bz] = o[m],
      l = Math.hypot(bx - ax, bz - az)
    if (l < 0.01) continue
    const q: V[] = [[ax, y, az], [bx, y, bz], [i[m][0], Y, i[m][1]], [i[k][0], Y, i[k][1]]]
    // Whichever way round the ring runs, the slope faces the sky, and an upright end faces out.
    const rise = (bx - ax) * (i[k][1] + i[m][1] - az - bz) - (bz - az) * (i[k][0] + i[m][0] - ax - bx)
    if (Math.abs(rise) > 0.01 ? rise > 0 : signed(o) > 0) q.reverse()
    const at = g.pos.length / 3
    for (const [x, h, z] of q) g.vertex(x, h, z, color(k), tile ? 6600 + ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l / 0.25 : 0, tile ? (h - y) / 0.17 : 0)
    g.idx.push(at, at + 1, at + 2, at, at + 2, at + 3)
  }
}
/** Upright faces along a ring, seen from outside or from within. */
export function curb(g: Batch, p: Point[], lo: number, hi: number, color: number, within = false) {
  const flip = signed(p) > 0 !== within
  for (let k = 0; k < p.length; k++) {
    const [a, b] = [p[k], p[(k + 1) % p.length]],
      [c, d] = flip ? [b, a] : [a, b]
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.01) g.quad([c[0], lo, c[1]], [d[0], lo, d[1]], [d[0], hi, d[1]], [c[0], hi, c[1]], color)
  }
}
