import { avenue, inAvenue } from './avenuePlan'
import { inLane } from './clearance'
import upper from './data/upperCongress.json'
import type { Batch, V } from './mesh'
import { slabRow } from './slabRow'
import type { Point, World } from './world'

// Parking on Congress between Sixth and Eleventh. The cars stand nose in, in
// bays behind the line of the kerb, between corners of the walk with trees.
// Outlines from the City's impervious cover of 2025: pipeline/upper_congress.py.
type Spot = number[]
type Ground = (x: number, z: number) => number
interface Bay {
  ring: Spot[]
  hull: Spot[]
  /** Along the kerb line, where the cars go in. */
  mouth: [number, number]
  west: boolean
  box: [number, number, number, number]
}

const turn = (a: Spot, b: Spot, c: Spot) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
/** The convex outline, counter-clockwise in u and v. */
function hullOf(ring: Spot[]) {
  const p = [...ring].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (list: Spot[]) => {
    const out: Spot[] = []
    for (const q of list) {
      while (out.length > 1 && turn(out[out.length - 2], out[out.length - 1], q) <= 0) out.pop()
      out.push(q)
    }
    return out.slice(0, -1)
  }
  return [...half(p), ...half(p.reverse())]
}
export const bays: Bay[] = upper.bays.map((flat) => {
  const ring = flat.flatMap((n, i) => (i % 2 ? [] : [[n, flat[i + 1]]]))
  const u = ring.map((p) => p[0]),
    v = ring.map((p) => p[1]),
    west = u[0] < -35,
    kerb = west ? Math.max(...u) : Math.min(...u)
  const front = ring.filter((p) => Math.abs(p[0] - kerb) < 1.3).map((p) => p[1])
  return {
    ring,
    hull: hullOf(ring),
    mouth: [Math.min(...front), Math.max(...front)],
    west,
    box: [Math.min(...u), Math.min(...v), Math.max(...u), Math.max(...v)],
  }
})

/** The openings in one kerb of a block, in metres north of its south end at v. */
export function bayMouths(south: number, north: number, west: boolean): [number, number][] {
  return bays
    .filter((b) => b.west === west && b.mouth[0] > north && b.mouth[1] < south)
    .map((b): [number, number] => [south - b.mouth[1], south - b.mouth[0]])
    .sort((a, b) => a[0] - b[0])
}
export const inBay = (u: number, v: number, margin = 0) =>
  bays.some(
    ({ hull, box }) =>
      u > box[0] - margin &&
      u < box[2] + margin &&
      v > box[1] - margin &&
      v < box[3] + margin &&
      hull.every((a, i) => {
        const b = hull[(i + 1) % hull.length]
        return turn(a, b, [u, v]) >= -margin * Math.hypot(b[0] - a[0], b[1] - a[1])
      })
  )

const kerbLines = Object.values(upper.kerbs)
/**
 * Where a post really stands that a list puts in a bay or on the kerb. The
 * lists are a metre or two out: take the nearest brick, clear of trees and streets.
 */
export function onBrick(u: number, v: number, world: World): Point {
  const line = kerbLines.find((r) => v >= r[0][0] && v <= r[r.length - 1][0])
  if (!line) return [u, v]
  const side = u < -35 ? -1 : 1
  const kerb = (v: number) => {
    const i = Math.max(
      1,
      line.findIndex((r) => r[0] >= v)
    )
    const [a, b] = [line[i - 1], line[i]],
      k = side < 0 ? 1 : 2
    return a[k] + ((b[k] - a[k]) * (v - a[0])) / (b[0] - a[0])
  }
  const free = (u: number, v: number) => (u - kerb(v)) * side > 0.44 && !inBay(u, v, 0.35)
  if (free(u, v)) return [u, v]
  const near = (world.trees ?? [])
    .map((p) => inAvenue(...p))
    .filter((p) => Math.hypot(p[0] - u, p[1] - v) < 9)
  for (let d = 0.25; d < 7; d += 0.25)
    for (let i = 0; i < 16; i++) {
      const a = u + d * Math.cos((i * Math.PI) / 8),
        b = v + d * Math.sin((i * Math.PI) / 8)
      if (!free(a, b) || near.some((p) => Math.hypot(p[0] - a, p[1] - b) < 1.35)) continue
      if (!inLane(world, ...avenue(a, b))) return [a, b]
    }
  return [u, v]
}

/** What a convex patch of paving leaves outside the bays. Its rows start with u and v. */
export function clearOfBays(patch: Spot[]): Spot[][] {
  const u = patch.map((p) => p[0]),
    v = patch.map((p) => p[1])
  const lo = [Math.min(...u), Math.min(...v)],
    hi = [Math.max(...u), Math.max(...v)]
  let left = [patch]
  for (const { hull, box } of bays) {
    if (box[0] > hi[0] || box[2] < lo[0] || box[1] > hi[1] || box[3] < lo[1]) continue
    left = left.flatMap((piece) => {
      const out: Spot[][] = []
      for (let i = 0; i < hull.length && piece.length > 2; i++) {
        const a = hull[i],
          b = hull[(i + 1) % hull.length],
          inside: Spot[] = [],
          outside: Spot[] = []
        for (let k = 0; k < piece.length; k++) {
          const p = piece[k],
            q = piece[(k + 1) % piece.length],
            f = turn(a, b, p),
            g = turn(a, b, q)
          if (f >= 0) inside.push(p)
          if (f <= 0) outside.push(p)
          if (f * g < 0) {
            const t = f / (f - g),
              m = p.map((n, j) => n + (q[j] - n) * t)
            inside.push(m)
            outside.push(m)
          }
        }
        if (outside.length > 2) out.push(outside)
        piece = inside
      }
      return out
    })
  }
  return left
}

/**
 * The bays of one block: asphalt level with the street, a kerb round it, and
 * the marks between the cars, which stand at 45 degrees.
 */
export function avenueBays(
  south: number,
  north: number,
  g: Batch,
  ground: Ground,
  floor: Batch = g,
  paint: Batch = g
) {
  for (const { ring, hull, mouth, west, box } of bays) {
    if (mouth[0] < north || mouth[1] > south) continue
    const at = (u: number, v: number, rise: number, color: number) => {
      const [x, z] = avenue(u, v)
      g.vertex(x, ground(x, z) + rise, z, color, u, slabRow(v))
    }
    // In strips across the slope, so that the floor follows the street.
    const n = Math.ceil((box[3] - box[1]) / 2.4)
    for (let i = 0; i < n; i++) {
      const v0 = box[1] + ((box[3] - box[1]) * i) / n,
        v1 = box[1] + ((box[3] - box[1]) * (i + 1)) / n
      let strip = hull
      for (const [limit, sign] of [
        [v0, 1],
        [v1, -1],
      ]) {
        const next: Spot[] = []
        strip.forEach((p, k) => {
          const q = strip[(k + 1) % strip.length],
            f = sign * (p[1] - limit),
            h = sign * (q[1] - limit)
          if (f >= 0) next.push(p)
          if (f * h < 0) next.push([p[0] + ((q[0] - p[0]) * f) / (f - h), limit])
        })
        strip = next
      }
      if (strip.length < 3) continue
      const k = floor.pos.length / 3
      for (const [u, v] of strip) {
        const [x, z] = avenue(u, v)
        floor.vertex(x, ground(x, z) + 0.076, z, 0xb0adaa, x / 6, z / 6)
      }
      for (let j = 2; j < strip.length; j++) floor.idx.push(k, k + j, k + j - 1)
    }
    const kerb = west ? box[2] : box[0],
      deep = box[2] - box[0]
    // Loading bays are too shallow for cars at an angle.
    const cars = deep < 4.6 ? 0 : Math.round((mouth[1] - mouth[0]) / 3.9)
    for (let i = 1; i < cars; i++) {
      const v = mouth[0] + ((mouth[1] - mouth[0]) * i) / cars,
        way = west ? -1 : 1
      const on = (d: number, e: number) => [kerb + way * (d + e), v - way * (d - e)]
      // Only their first metre is painted.
      const from = 0.2,
        to = 1
      paint.quad(
        ...([
          [from, 0.05],
          [to, 0.05],
          [to, -0.05],
          [from, -0.05],
        ].map(([d, e]): V => {
          const [x, z] = avenue(...(on(d, e) as [number, number]))
          return [x, ground(x, z) + 0.086, z]
        }) as [V, V, V, V]),
        0xc7c3af
      )
    }
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length]
      // Open to the street.
      if (Math.abs(a[0] - kerb) < 1.3 && Math.abs(b[0] - kerb) < 1.3) return
      const l = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (l < 0.3) return
      let nu = (b[1] - a[1]) / l,
        nv = (a[0] - b[0]) / l
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      if (inBay(mid[0] + nu * 0.25, mid[1] + nv * 0.25)) [nu, nv] = [-nu, -nv]
      const n = Math.ceil(l / 2)
      for (let j = 0; j < n; j++) {
        const [p, q] = [j / n, (j + 1) / n].map((t) => [
          a[0] + (b[0] - a[0]) * t,
          a[1] + (b[1] - a[1]) * t,
        ])
        // Lower where it meets the kerb of the street.
        const rise = ([u]: Spot) => 0.09 + 0.055 * Math.min(1, Math.abs(u - kerb) / 1.2)
        // The face toward the bay, and the top.
        const [m, o] = (b[0] - a[0]) * nv < (b[1] - a[1]) * nu ? [p, q] : [q, p]
        for (const [low, far] of [
          [0.05, 0],
          [0, 0.16],
        ]) {
          const k = g.pos.length / 3
          for (const [e, out, h] of [
            [m, 0, low || rise(m)],
            [o, 0, low || rise(o)],
            [o, far, rise(o)],
            [m, far, rise(m)],
          ] as [Spot, number, number][])
            at(e[0] + nu * out, e[1] + nv * out, h, 0xb8b3a6)
          g.idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
        }
      }
    })
  }
}
