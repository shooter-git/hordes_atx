import type { Point } from './world'

export type Cut = [number, number, number]
export const distance = (cut: Cut, p: Point) => {
  const v = cut[0] * p[0] + cut[1] * p[1] - cut[2]
  return Math.abs(v) < 1e-7 ? 0 : v
}

// Split before triangulation so the cap never bridges an intersecting
// ridge. Coordinates are in the local horizontal plane.
export function roofPlanes(p: Point[], cuts: Cut[]) {
  let pieces = [p]
  for (const cut of cuts) {
    const result: Point[][] = []
    for (const p of pieces) {
      // Most ridges pass a piece by: all of it lies strictly to one side.
      const side = Math.sign(distance(cut, p[0]))
      let whole = side !== 0 && p.length >= 3
      for (let i = 1; i < p.length && whole; i++) whole = Math.sign(distance(cut, p[i])) === side
      if (whole) {
        result.push(p)
        continue
      }
      const lower: Point[] = [],
        upper: Point[] = []
      for (let i = 0; i < p.length; i++) {
        const l = p[i],
          r = p[(i + 1) % p.length],
          x = distance(cut, l),
          y = distance(cut, r)
        if (x <= 0) lower.push(l)
        if (x >= 0) upper.push(l)
        if (x * y < 0) {
          const f = x / (x - y),
            q: Point = [l[0] + (r[0] - l[0]) * f, l[1] + (r[1] - l[1]) * f]
          lower.push(q)
          upper.push(q)
        }
      }
      for (const poly of [lower, upper]) if (poly.length >= 3) result.push(poly)
    }
    pieces = result
  }
  return pieces
}
