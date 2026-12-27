import { ShapeUtils, Vector2 } from 'three'
import table from './data/streetWidths.json'
import { inLane } from './clearance'
import { drape } from './eastAvenueGround'
import type { Batch } from './mesh'
import { isFitted } from './streetWidths'
import { slabRow } from './slabRow'
import type { Point, World } from './world'

// Raised islands between the roadways, from the City's paving survey of early
// 2025. Only outlines are surveyed: a wide one is taken to be planted and a
// narrow one paved.
const outlines = (table as unknown as { medians: number[][] }).medians.map((m) => {
  const ring: Point[] = []
  for (let k = 0; k < m.length; k += 2) ring.push([m[k] / 10, m[k + 1] / 10])
  // Around to the left, so tops face up.
  return area(ring) < 0 ? ring.reverse() : ring
})
function area(p: Point[]) {
  return p.reduce((s, [x, z], i) => {
    const [X, Z] = p[(i + 1) % p.length]
    return s + (x * Z - X * z) / 2
  }, 0)
}
const middle = (p: Point[]): Point => [
  p.reduce((s, q) => s + q[0], 0) / p.length,
  p.reduce((s, q) => s + q[1], 0) / p.length,
]
const kept = new WeakMap<World, Point[][]>()
/** The islands that no hand-fitted street or bridge has a plan for. */
export function mediansOf(world: World) {
  let list = kept.get(world)
  if (!list) {
    const own = {
      ...world,
      roads: world.roads.filter((r) => !r.foot && (r.bridge != null || r.meet || isFitted(r))),
    }
    kept.set(
      world,
      (list = outlines.filter((p) => ![middle(p), ...p].some(([x, z]) => inLane(own, x, z))))
    )
  }
  return list
}

const lift = 0.2,
  rim = 0.18
/** The islands whose middle lies in one cell of the map. */
export function layMedians(
  world: World,
  x: number,
  z: number,
  size: number,
  g: Batch,
  ground: (x: number, z: number) => number
) {
  if (!world.roads.some((r) => r.measured)) return
  for (const ring of mediansOf(world)) {
    const [mx, mz] = middle(ring)
    if (mx < x || mx >= x + size || mz < z || mz >= z + size) continue
    const length = ring.reduce((s, p, i) => {
      const q = ring[(i + 1) % ring.length]
      return s + Math.hypot(q[0] - p[0], q[1] - p[1])
    }, 0)
    const planted = (area(ring) * 2) / length > 1.7
    for (const t of ShapeUtils.triangulateShape(
      ring.map(([a, b]) => new Vector2(a, b)),
      []
    )) {
      const [a, b, c] = t.map((i) => ring[i]),
        up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0
      for (const q of drape(up ? [a, b, c] : [a, c, b], 10)) {
        const k = g.pos.length / 3
        for (const [px, pz] of q)
          if (planted) g.vertex(px, ground(px, pz) + lift - 0.012, pz, 0x525a34, px, 32 + (pz - z))
          else g.vertex(px, ground(px, pz) + lift - 0.012, pz, 0xb5afa2, px * 0.72, slabRow(pz * 0.53))
        for (let n = 2; n < q.length; n++) g.idx.push(k, k + n - 1, k + n)
      }
    }
    // The kerb, following the ground in short lengths.
    ring.forEach(([ax, az], i) => {
      const [bx, bz] = ring[(i + 1) % ring.length],
        d = Math.hypot(bx - ax, bz - az),
        n = Math.max(1, Math.ceil(d / 3))
      if (d < 0.05) return
      const inX = -(bz - az) / d,
        inZ = (bx - ax) / d
      for (let k = 0; k < n; k++) {
        const at = (s: number, inward: number, h: number): [number, number, number] => {
          const px = ax + ((bx - ax) * s) / n,
            pz = az + ((bz - az) * s) / n
          return [px + inX * inward, ground(px, pz) + h, pz + inZ * inward]
        }
        const [from, to] = [k + 1, k]
        g.quad(
          at(from, 0, 0.03),
          at(to, 0, 0.03),
          at(to, 0, lift),
          at(from, 0, lift),
          0x9c978b,
          d / n,
          0.2
        )
        g.quad(
          at(from, 0, lift),
          at(to, 0, lift),
          at(to, rim, lift),
          at(from, rim, lift),
          0xb9b4a7,
          d / n,
          rim
        )
      }
    })
  }
}
