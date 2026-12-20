import { avenue, inAvenue } from './avenuePlan'
import type { Point } from './world'
import type { Plates } from './lavacaDetails'

// Crow-Tenant, 805 Rio Grande. The City ring is the roof outline,
// including the open porch on its west side and the low lean-to at NE.
export const crowStep = [-691.64, 518.435, -1, 0, 3.06, 20.51, 19.89, 1.34]
export const crowEave = 26.47,
  porchTop = 23.5
export const crowPosts = [511.43, 514.38, 517.31, 519.64]
export const shedHeight = (v: number) => 22.61 + (v - 509.56) * 0.274
type Bounds = [number, number, number, number]
type Hip = { edge: Bounds; cap: Bounds; top: number }
// The flat-topped hip, projecting bay and rear return have distinct
// slope breaks on the 2017 flight, strip 1151. Coordinates are in metres
// in the avenue frame. The narrow eastern ridge is slightly truncated.
export const crowHips: Hip[] = [
  { edge: [-692.03, 511.74, -682.77, 521.03], cap: [-689.14, 514.69, -685.54, 518.17], top: 29.17 },
  { edge: [-692.42, 515.34, -687.72, 520.45], cap: [-689.6, 517.37, -688.54, 518.1], top: 29.08 },
  { edge: [-686.13, 514.01, -678.29, 518.67], cap: [-684.42, 516.21, -680.69, 516.34], top: 28.55 },
]
export function crowRing([x, z, X, Z]: Bounds) {
  return [avenue(x, z), avenue(x, Z), avenue(X, Z), avenue(X, z)]
}
export function crowPlates(p: Point[]): Plates {
  const cut = (i: number, j: number, axis: 0 | 1, value: number): Point => {
    const a = inAvenue(...p[i]),
      b = inAvenue(...p[j]),
      t = (value - a[axis]) / (b[axis] - a[axis])
    return [p[i][0] + (p[j][0] - p[i][0]) * t, p[i][1] + (p[j][1] - p[i][1]) * t]
  }
  const a = cut(2, 3, 0, crowStep[0]),
    b = cut(4, 5, 0, crowStep[0]),
    c = cut(11, 0, 1, 514.1),
    d = avenue(-683.06, 514.1),
    e = avenue(-683.06, 511.96),
    f = avenue(-684.48, 511.96)
  const body = [p[2], a, b, ...p.slice(5), c, d, e, f]
  const shed = [p[0], p[1], p[2], f, e, d, c]
  const result: Plates = [
    [body, null, crowEave],
    [shed, null, shedHeight(509.56)],
    [[a, p[3], p[4], b], porchTop - 0.19, porchTop],
    [crowRing([-692.21, 515.58, -691.64, 518.52]), porchTop, crowEave],
  ]
  for (let i = 0; i < 4; i++) {
    const v = 509.56 + ((514.1 - 509.56) * i) / 4
    result.push([
      crowRing([i < 2 ? -684.47 : -683.06, v, -677.64, 514.1]),
      shedHeight(v),
      shedHeight(v + 1.135),
    ])
  }
  const rail = (bounds: Bounds) => result.push([crowRing(bounds), null, crowStep[5] + 0.93])
  rail([-694.6, 511.43, -694.5, 517.31])
  rail([-694.6, 519.61, -691.64, 519.69])
  rail([-694.6, 511.39, -691.64, 511.47])
  for (const v of crowPosts)
    result.push([crowRing([-694.65, v - 0.11, -694.43, v + 0.11]), null, porchTop])
  for (const { edge, cap, top } of crowHips) {
    const n = 8
    for (let j = 0; j < n; j++) {
      const a = edge.map((x, i) => x + ((cap[i] - x) * (j + 0.5)) / n) as Bounds
      result.push([
        crowRing(a),
        crowEave + ((top - crowEave) * j) / n,
        crowEave + ((top - crowEave) * (j + 1)) / n,
      ])
    }
  }
  return result
}
