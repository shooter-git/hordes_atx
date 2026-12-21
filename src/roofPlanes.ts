import type { Point } from './world'

export type Cut = [number, number, number]
export const distance = ([a, b, d]: [number, number, number], [x, z]: Point) => {
  const v = a * x + b * z - d
  return Math.abs(v) < 1e-7 ? 0 : v
}

// Split before triangulation so the cap never bridges an intersecting
// ridge. Coordinates are in the local horizontal plane.
export function roofPlanes(p: Point[], cuts: Cut[]) {
  let pieces = [p]
  for (const cut of cuts) {
    const result: Point[][] = []
    for (const p of pieces) {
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
