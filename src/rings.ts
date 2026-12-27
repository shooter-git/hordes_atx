import type { Building, Point } from './world'

// Work on outlines that the building models and their collision share.
// Nothing here may import the renderer.
const signed = (p: Point[]) => p.reduce((s, [x, z], i) => s + x * p[(i + 1) % p.length][1] - z * p[(i + 1) % p.length][0], 0)
/** The outline in the winding the facade frame expects. */
export const outline = (b: Building): Point[] => (signed(b.p) > 0 ? [...b.p].reverse() : b.p)
/** Move each edge of a convex ring inwards by its own distance. */
export function inset(p: Point[], by: number | number[]): Point[] {
  const n = p.length,
    s = signed(p) > 0 ? 1 : -1
  const lines = p.map(([x, z], i) => {
    const [X, Z] = p[(i + 1) % n],
      l = Math.hypot(X - x, Z - z),
      d = typeof by === 'number' ? by : by[i],
      ux = (X - x) / l,
      uz = (Z - z) / l
    return [x - uz * d * s, z + ux * d * s, ux, uz]
  })
  return lines.map(([x, z, ux, uz], i) => {
    const [X, Z, vx, vz] = lines[(i + n - 1) % n],
      k = vx * uz - vz * ux,
      t = Math.abs(k) < 1e-6 ? 0 : ((x - X) * uz - (z - Z) * ux) / k
    return [X + vx * t, Z + vz * t]
  })
}
/** The part of a ring on the left of the line from a to b. */
export function clip(p: Point[], [ax, az]: Point, [bx, bz]: Point): Point[] {
  const side = ([x, z]: Point) => (bx - ax) * (z - az) - (bz - az) * (x - ax),
    out: Point[] = []
  p.forEach((q, i) => {
    const r = p[(i + 1) % p.length],
      a = side(q),
      b = side(r)
    if (a <= 0) out.push(q)
    if (a < 0 !== b < 0 && a !== b) {
      const t = a / (a - b)
      out.push([q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t])
    }
  })
  return out
}
export const round = (x: number, z: number, r: number, n = 10): Point[] =>
  Array.from({ length: n }, (_, i) => [x + r * Math.cos((i * 2 * Math.PI) / n), z - r * Math.sin((i * 2 * Math.PI) / n)])
