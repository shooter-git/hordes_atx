import { isSoco } from './socoPlan'
import { hash } from './mesh'
import type { Building, Point, World } from './world'

// What stands on each unnamed footprint south of the lake. The City map gives
// an outline and a height and nothing else, so the kind of building is
// inferred from its size, its height and the street it faces.
export type Kind = 'house' | 'shed' | 'shop' | 'flats'
export type South = { kind: Kind; front: number; seed: number; road: string }

const parades = /^(S CONGRESS AVE|S 1ST ST|S LAMAR BLVD|BARTON SPRINGS RD|[EW] RIVERSIDE DR|MUSIC LN)$/
export function area(p: Point[]) {
  let s = 0
  for (let i = 0; i < p.length; i++) {
    const [x, z] = p[i],
      [X, Z] = p[(i + 1) % p.length]
    s += x * Z - X * z
  }
  return Math.abs(s) / 2
}
export const middle = (p: Point[]): Point => {
  const xs = p.map((q) => q[0]),
    zs = p.map((q) => q[1])
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2]
}
// South of the lake when a line due north crosses its water.
export function southBank(w: World, x: number, z: number) {
  const ring = w.water[0]
  if (!ring || z < 1500) return false
  let n = 0
  for (let i = 0; i < ring.length; i++) {
    const [a, c] = ring[i],
      [b, d] = ring[(i + 1) % ring.length]
    if (a > x !== b > x && c + ((x - a) / (b - a)) * (d - c) < z) n++
  }
  return n > 1
}
export const gap = (x: number, z: number, [a, b]: Point, [c, d]: Point) => {
  const u = c - a,
    v = d - b,
    t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1)))
  return Math.hypot(x - a - t * u, z - b - t * v)
}

const plans = new WeakMap<World, Map<string, South>>()
export function southPlan(w: World) {
  let plan = plans.get(w)
  if (plan) return plan
  plans.set(w, (plan = new Map()))
  if (!w.buildings.some((b) => isSoco(b.id))) return plan
  const links: { a: Point; b: Point; w: number; name: string }[] = []
  for (const r of w.roads) {
    if (r.foot || r.bridge != null) continue
    for (let i = 1; i < r.p.length; i++)
      if (Math.max(r.p[i][1], r.p[i - 1][1]) > 1450) links.push({ a: r.p[i - 1], b: r.p[i], w: r.w / 2, name: r.name ?? '' })
  }
  for (const b of w.buildings) {
    const [x, z] = middle(b.p)
    if (z < 1560 || b.landmark || isSoco(b.id) || !southBank(w, x, z)) continue
    const size = area(b.p)
    if (size > 960 || b.h > 15.5) continue
    // The wall nearest to any street is the front.
    let front = 0,
      best = 1e9,
      road = ''
    const close = links.filter(
      (l) => Math.min(l.a[0], l.b[0]) < x + 70 && Math.max(l.a[0], l.b[0]) > x - 70 && Math.min(l.a[1], l.b[1]) < z + 70 && Math.max(l.a[1], l.b[1]) > z - 70
    )
    for (let i = 0; i < b.p.length; i++) {
      const [a, c] = b.p[i],
        [d, e] = b.p[(i + 1) % b.p.length],
        length = Math.hypot(d - a, e - c)
      if (length < 2.2) continue
      const nx = -(e - c) / length,
        nz = (d - a) / length
      for (const l of close) {
        const mx = (a + d) / 2,
          mz = (c + e) / 2
        const u = l.b[0] - l.a[0],
          v = l.b[1] - l.a[1],
          t = Math.max(0, Math.min(1, ((mx - l.a[0]) * u + (mz - l.a[1]) * v) / (u * u + v * v || 1))),
          px = l.a[0] + t * u - mx,
          pz = l.a[1] + t * v - mz,
          far = Math.hypot(px, pz)
        // Prefer a long wall square to the street over a near corner.
        const facing = (px * nx + pz * nz) / (far || 1)
        const score = far - l.w + 14 * (1 - facing) - Math.min(6, length * 0.4)
        if (score < best) {
          best = score
          front = i
          road = l.name
        }
      }
    }
    const seed = hash('south' + b.id)
    const kind: Kind =
      size < 40 || b.h < 2.9 ? 'shed' : parades.test(road) && best < 16 && b.h < 9 ? 'shop' : size < 335 ? 'house' : 'flats'
    plan.set(b.id, { kind, front, seed, road })
  }
  return plan
}
