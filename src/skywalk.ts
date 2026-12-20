import { countyPoint as p } from './civicGrade'
import { wall } from './frontage'
import { windowBand } from './windowGrid'
import type { Batch, V } from './mesh'
import type { Point } from './world'
import { crossingStart, turn, northEdge, southEdge, spanHeight, bend, returnHeight } from './skywalkPlan'

const trim = 0xb9af9d,
  alloy = 0x685f54,
  fascia = 0xb4a390,
  underside = 0x706457
const at = (u: number, v: number, y: number): V => {
  const [x, z] = p(u, v)
  return [x, y, z]
}
// The long span has a slight fall and a skew to the street grid. The end
// bay turns toward the historic court under two intersecting sloped planes.
export function skywalk(g: Batch, near: boolean) {
  function panel(a: Point, b: Point, h: number, H: number, glass = true) {
    const f = wall(g, p(...a), p(...b), 0),
      l = f.length
    const band = (lo: number, hi: number, y: number, Y: number, depth: number, c: number) => {
      g.quad(f.at(0, lo, depth), f.at(l, hi, depth), f.at(l, Y, depth), f.at(0, y, depth), c)
    }
    band(35, 35, h, H, 0, fascia)
    band(h - 0.14, H - 0.14, h, H, 0.035, alloy)
    if (!glass) return
    band(35.51, 35.51, h - 0.44, H - 0.44, 0.034, 0x27393c)
    const n = Math.max(1, Math.round(l / 1.43))
    windowBand(g, n, 0, 4584)
    f.box(trim, f.m, 35.21, 0.042, l, 0.28, 0.14)
    f.plate(0x332f2b, f.m, 35.47, 0.068, l, 0.088)
    band(h - 0.48, H - 0.48, h - 0.28, H - 0.28, 0.065, trim)
    if (near) {
      band(h - 1.09, H - 1.09, h - 1.02, H - 1.02, 0.078, 0x453f37)
      for (let j = 0; j <= n; j++) {
        const top = h + ((H - h) * j) / n - 0.4
        f.box(
          0x4c463d,
          (j * (l - 0.082)) / n + 0.041,
          (35.43 + top) * 0.5,
          0.062,
          0.079,
          top - 35.43,
          0.106
        )
      }
    }
  }
  for (const [a, b] of [
    [crossingStart, 15],
    [15, turn],
  ]) {
    const h = spanHeight(a),
      H = spanHeight(b)
    const A = northEdge(a),
      B = northEdge(b),
      C = southEdge(a),
      D = southEdge(b)
    g.quad(at(a, A, h), at(a, C, h), at(b, D, H), at(b, B, H), 0x897d70)
    g.quad(at(a, A, 35), at(b, B, 35), at(b, D, 35), at(a, C, 35), underside)
    panel([a, C], [b, D], h, H)
    panel([b, B], [a, A], H, h)
    if (near) {
      const f = wall(g, p(a, A), p(b, B), 0)
      for (let j = 0; j < 8; j++) f.box(0x574e45, (j * f.length) / 8, 35.013, 1.59, 0.034, 0.04, 3.16)
    }
  }
  // Divide the hip into planar faces, with the same height function used
  // by sight lines. The chamfer runs into the north-west face of Sweatt.
  const [A, B, C, D, E] = bend
  const I: Point = [30.5, -11.1],
    J: Point = [turn, -11.1],
    K: Point = [34.56, -7.966],
    L: Point = [turn, -7.966],
    M: Point = [35.62, -7.966],
    F: Point = [34.56, -12.285]
  const roof = (a: Point, b: Point, c: Point, d: Point, color: number) => {
    const v = (q: Point) => at(...q, returnHeight(...q))
    g.quad(v(a), v(b), v(c), v(d), color)
  }
  roof(A, J, I, E, 0x857e70)
  roof(J, L, K, I, 0xa89a82)
  roof(K, M, D, F, 0x948979)
  roof(I, K, F, E, 0x908575)
  roof(L, B, C, M, 0x948979)
  g.cap(
    bend.map((q) => p(...q)),
    35,
    underside
  )
  for (const [a, b] of [
    [A, J],
    [J, L],
    [L, B],
    [B, C],
    [C, M],
    [M, D],
    [D, F],
    [F, E],
    [E, A],
  ]) {
    panel(a, b, returnHeight(...a), returnHeight(...b), a !== A)
  }
}
