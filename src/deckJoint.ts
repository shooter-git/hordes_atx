import type { Road, Point } from './world'
import type { Batch, V } from './mesh'
import { congressDeck } from './landingPlan'

// Each offset line intersects its neighbor on the bisector of the two
// normals. Both halves start at a common point and run away from it.
export function deckJoint(roads: Road[], r: Road, i: number) {
  const [x, z] = r.p[i - 1],
    [a, b] = r.p[i]
  const l = Math.hypot(a - x, b - z),
    u = (a - x) / l,
    v = (b - z) / l
  const peer =
    i === 1
      ? roads.find((q) => q !== r && congressDeck(q) && q.p[0][0] === x && q.p[0][1] === z)
      : undefined
  function miter(end: boolean, neighbor?: Point) {
    if (!neighbor) return 0
    const dx = (neighbor[0] - (end ? a : x)) * (end ? 1 : -1)
    const dz = (neighbor[1] - (end ? b : z)) * (end ? 1 : -1)
    const length = Math.hypot(dx, dz)
    return (u * dz - v * dx) / (length + u * dx + v * dz)
  }
  const start = miter(false, r.p[i - 2] ?? peer?.p[1]),
    stop = miter(true, r.p[i + 1])
  function point(end: boolean, d: number, h: number): V {
    const t = end ? l + stop * d : start * d
    return [x + t * u + v * d, r.bridge! + h, z + t * v - u * d]
  }
  // Move each end face of the box into its own joint plane. Side faces
  // stay parallel, so the narrow rail tops have no overlapping wedges.
  function beam(g: Batch, c: number, d: number, h: number, w: number, height: number) {
    const k = g.pos.length
    g.box(
      c,
      x + (u * l) / 2 + v * d,
      r.bridge! + h,
      z + (v * l) / 2 - u * d,
      w,
      height,
      l,
      Math.atan2(u, v)
    )
    for (let j = k; j < g.pos.length; j += 3) {
      const X = g.pos[j] - x,
        Z = g.pos[j + 2] - z
      const end = X * u + Z * v > l / 2
      const shift = (end ? stop : start) * (X * v - Z * u)
      g.pos[j] += shift * u
      g.pos[j + 2] += shift * v
    }
  }
  return { point, beam, start, skipFirst: !!peer && b < z }
}
