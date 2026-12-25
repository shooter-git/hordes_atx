import { crossing } from './landingPlan'
import type { Batch, V } from './mesh'
import type { Road } from './world'

// Waller Creek Greenbelt. Coordinates © OpenStreetMap contributors,
// ODbL. End levels are estimates fitted to the game's pre-opening banks.
// Waterloo Greenway's June 2026 opening photographs show the pale slabs,
// wire mesh and dark paired tubular chords. Geometry is original.
type Node = [number, number, number]
function route(nodes: Node[], width: number, bridge: number) {
  const legs = nodes.slice(1).map(([X, Z, Y], i) => {
    const [x, z, y] = nodes[i]
    const length = Math.hypot(X - x, Z - z)
    return { x, z, y, Y, length, u: (X - x) / length, v: (Z - z) / length }
  })
  return legs.map(({ x, z, y, Y, length, u, v }, i) => {
    // Intersection of both offset lines at every turn. The simulation
    // tests the same mitered end cuts as the walk surface.
    function joint(j: number) {
      const b = legs[j]
      return b ? (u * b.v - v * b.u) / (1 + u * b.u + v * b.v) : 0
    }
    const A = joint(i - 1),
      B = joint(i + 1)
    const height = (t: number) => y + ((Y - y) * t) / length
    const at = (t: number, d: number, h = 0): V => {
      const s = t + d * (A + ((B - A) * t) / length)
      return [x + u * s + v * d, height(t) + h, z + v * s - u * d]
    }
    return { x, z, u, v, length, at, height, A, B, r: width / 2, main: i === bridge }
  })
}

const north = route(
  [
    // Ways 1503654937 v8, 1355763778 v11, 1503654936 v6.
    [-31.14, 1482.648, 5.85],
    [-28.966, 1486.744, 5.65],
    // Up to the level of the path behind the new wall, src/confluencePlan.ts.
    [2.694, 1517.407, 6.02],
    [3.848, 1518.451, 6.2],
    [7.667, 1521.88, 6.52],
  ],
  2.42,
  1
)
// Keep the Corgan footprint and approach levels shared with landingPlan.
// Ways 1518521971 v8, 1355259849 v13, 1503654938 v11.
const corgan = route(
  [
    [crossing[0].x, crossing[0].z, crossing[0].high(0)],
    ...crossing.map((r): Node => [r.a, r.b, r.high(r.l)]),
  ],
  2.42,
  1
)
const hartman = route(
  [
    // Ways 1354021541 v8, 1354021540 v7, 1354021542 v8.
    // Overall width estimated from bridge outline 1518521973 v3.
    [-109.74, 1622.24, 2.8],
    [-109.01, 1625.79, 2.93],
    [-108.27, 1627.78, 3.05],
    [-89.47, 1671.89, 3.32],
    [-87.15, 1676.21, 3.65],
  ],
  4.46,
  2
)
const legs = [...north, ...corgan, ...hartman]
type Leg = (typeof legs)[number]

// The gridded terrain predates these crossings. Meet the entire end
// cut, then taper into the bank without filling the creek below the span.
const landings = [north, corgan, hartman].flatMap((route) =>
  [1, -1].map((sign) => {
    const leg = sign === 1 ? route[0] : route[route.length - 1]
    const [x, y, z] = leg.at(sign === 1 ? 0 : leg.length, 0)
    return {
      x,
      y,
      z,
      u: sign * leg.u,
      v: sign * leg.v,
      slope: sign * (leg.height(1) - leg.height(0)),
      r: leg.r,
    }
  })
)
export function byLattice(x: number, z: number) {
  return x > -120 && x < 18 && z > 1472 && z < 1687
}
export function latticeGround(x: number, z: number, bare: number) {
  if (!byLattice(x, z)) return bare
  for (const end of landings) {
    const dx = x - end.x,
      dz = z - end.z
    const along = dx * end.u + dz * end.v
    if (along < -7 || along > 3) continue
    const across = Math.abs(dx * end.v - dz * end.u)
    const falloff = Math.max((across - end.r - 0.6) / 3, (-along - 1) / 6, (along - 0.4) / 2.6, 0)
    if (falloff >= 1) continue
    const target = end.y + end.slope * Math.max(0, along)
    return target + (bare - target) * falloff
  }
  return bare
}

export function replacesLattice(road: Road) {
  return (
    !!road.foot &&
    road.bridge === 2 &&
    road.name === 'Ann and Roy Butler Hike and Bike Trail' &&
    road.p.some(([x, z]) => Math.hypot(x + 106.2, z - 1632.8) < 0.2)
  )
}

function find(x: number, z: number, pad: number, level?: number, rails = false) {
  if (x < -113 - pad || x > 11 + pad || z < 1479 - pad || z > 1680 + pad) return
  for (const leg of legs) {
    const { u, v, r, length, A, B, height, main } = leg
    const dx = x - leg.x,
      dz = z - leg.z
    const d = dx * v - dz * u,
      s = dx * u + dz * v
    if (Math.abs(d) > r + pad || s < d * A - pad || s > length + d * B + pad) continue
    if (rails && (!main || Math.abs(d) < r - pad)) continue
    const y = height(length * Math.max(0, Math.min(1, (s - d * A) / (length + d * (B - A)))))
    // Keep lower creek routes available beneath the new spans.
    if (level === undefined || level > y - 1.45) return y
  }
}
export const latticeDeck = (x: number, z: number, level?: number) => find(x, z, 0.015, level)
export function crossesLanding(x: number, z: number, u: number, v: number, length: number) {
  if (!byLattice(x, z) && !byLattice(x + u * length, z + v * length)) return false
  return landings.some((tip) => {
    const dx = tip.x - x,
      dz = tip.z - z
    const t = Math.max(0, Math.min(length, dx * u + dz * v))
    return (dx - t * u) ** 2 + (dz - t * v) ** 2 < 49
  })
}
// Recess adjoining trail triangles under the lip. Include one sample
// of overlap so the last triangle cannot break through an oblique cut.
export function latticePaving(x: number, z: number, path: number) {
  const deck = find(x, z, 0.4)
  return deck === undefined ? path : Math.min(path, deck - 0.03)
}
export const latticeClearance = (x: number, z: number, r: number) => find(x, z, r) !== undefined
export const latticeRail = (x: number, z: number, y: number, r: number) =>
  find(x, z, r, y, true) !== undefined

const steel = 0x2d383c,
  shade = 0x222b30,
  rim = 0x505c60
const slab = 0xd5ccbb
// Slim woven safety infill. Clip two diagonal runs against the post
// span, rather than putting a solid panel between the top and toe pipes.
function mesh(g: Batch, leg: Leg, d: number) {
  const { at, length } = leg
  for (const flip of [1, -1]) {
    for (let t = -0.94; t < length; t += 0.163) {
      const a = Math.max(0, t),
        b = Math.min(length, t + 0.94)
      const y = (s: number) => 0.631 + flip * (s - t - 0.47)
      const line = (s: number, h: number) => at(s, d + flip * 0.003, y(s) + h)
      g.quad(line(a, -0.004), line(b, -0.004), line(b, 0.004), line(a, 0.004), rim)
    }
  }
}

function railing(g: Batch, leg: Leg, side: number) {
  const { at, u, v, r, length } = leg
  const d = r * side,
    yaw = Math.atan2(u, v)
  // Approach rails stop at the open path connections. In particular
  // the north lower path splits away just beyond the east abutment.
  const count = Math.ceil(length / 1.49)
  for (let j = 0; j <= count; j++) {
    const s = (j * length) / count
    g.box(steel, ...at(s, d, 0.45), 0.051, 1.39, 0.049, yaw)
    g.box(shade, ...at(s, d, -0.223), 0.143, 0.093, 0.137, yaw)
  }
  for (const h of [0.122, 1.15]) {
    const a = (dx: number, dy: number) => at(0, d + dx, h + dy)
    const b = (dx: number, dy: number) => at(length, d + dx, h + dy)
    const t = h > 1 ? 0.037 : 0.025
    g.quad(a(-t, -t), b(-t, -t), b(-t, t), a(-t, t), steel)
    g.quad(a(t, t), b(t, t), b(t, -t), a(t, -t), steel)
    g.quad(a(-t, t), b(-t, t), b(t, t), a(t, t), rim)
  }
  mesh(g, leg, d)
}

// Beam connecting arbitrary points on the tapered space truss. A prism
// with an octagonal section keeps its cylindrical silhouette in profile.
function tube(g: Batch, a: V, b: V, r: number) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    dz = b[2] - a[2]
  const l = Math.hypot(dx, dy, dz),
    q = Math.hypot(dx, dz)
  const X = dz / q,
    Z = -dx / q
  const p = (o: V, k: number): V => {
    const h = (k * Math.PI) / 4,
      c = Math.cos(h) * r,
      s = Math.sin(h) * r
    return [o[0] + X * c + ((Z * dy) / l) * s, o[1] + (s * q) / l, o[2] + Z * c - ((X * dy) / l) * s]
  }
  for (let i = 0; i < 8; i++) g.quad(p(a, i), p(b, i), p(b, i + 1), p(a, i + 1), i < 3 ? rim : steel)
}

function truss(g: Batch, leg: Leg, deep: number) {
  const { r, at, u, v, length } = leg
  const stations = 14
  const upper = r * 0.81,
    lower = r * 0.34
  const bottom = (i: number, side: number) => {
    const t = i / stations
    return at(t * length, lower * side, -0.37 - deep * 4 * t * (1 - t))
  }
  const yaw = Math.atan2(u, v)
  for (let i = 0; i <= stations; i++) {
    const s = (i * length) / stations
    g.box(steel, ...at(s, 0, -0.301), 2 * r, 0.173, 0.114, yaw)
    tube(g, bottom(i, -1), bottom(i, 1), 0.061)
    for (const side of [-1, 1]) {
      if (i < stations) tube(g, bottom(i, side), bottom(i + 1, side), 0.116)
      tube(g, at(s, side * upper, -0.275), bottom(i, side), 0.093)
    }
  }
  for (const side of [-1, 1]) {
    tube(g, at(0, side * upper, -0.302), at(length, side * upper, -0.302), 0.087)
  }
  for (const t of [0, length]) {
    const sign = t === 0 ? -1 : 1
    g.box(0xafa496, ...at(t, 0, -0.572), 2 * r, 0.7, 0.553, yaw)
    for (let j = 0; j < 3; j++) {
      g.box(
        j === 1 ? 0xb9a78a : 0xc3b498,
        ...at(t + sign * (0.13 + 0.07 * j), 0, -1.24 - 0.583 * j),
        2 * r + 0.146,
        0.568,
        0.66,
        yaw
      )
    }
  }
}

export function latticeBridges(g: Batch) {
  for (const route of [north, corgan, hartman]) {
    for (const side of [-1, 1]) {
      const leg = side < 0 ? route[0] : route[route.length - 1]
      const t = side < 0 ? -0.012 : leg.length + 0.012
      const { at, r } = leg
      const d = side * r
      g.quad(at(t, d), at(t, -d), at(t, -d, -0.231), at(t, d, -0.231), 0xa89e8e)
    }
  }
  for (const leg of legs) {
    const { r, at, length, main } = leg
    // Split at short stations so the sloped turns interpolate smoothly.
    // Extend the cut ends of the short approaches by 12 mm to cover
    // rounding at the trail seam in Float32 world coordinates.
    const n = Math.ceil(length / 1.55)
    for (let j = 0; j < n; j++) {
      const a = (j * length) / n - (j === 0 && !main ? 0.012 : 0),
        b = ((j + 1) * length) / n + (j === n - 1 && !main ? 0.012 : 0)
      g.quad(at(a, -r), at(b, -r), at(b, r), at(a, r), j % 4 ? slab : 0xd2c9b7)
      if (j % 2 === 0)
        g.quad(
          at(a, -r, 0.004),
          at(a + 0.016, -r, 0.004),
          at(a + 0.016, r, 0.004),
          at(a, r, 0.004),
          0x9a9285
        )
    }
    const a = main ? 0 : -0.012
    const b = length - a
    for (const side of [-1, 1]) {
      const d = r * side
      g.quad(at(a, d), at(b, d), at(b, d, -0.231), at(a, d, -0.231), 0xa89e8e)
      if (main) railing(g, leg, side)
    }
    g.quad(at(a, -r, -0.231), at(a, r, -0.231), at(b, r, -0.231), at(b, -r, -0.231), 0x968c7b)
    // The lower path of the Confluence passes beneath the Corgan crossing.
    if (main) truss(g, leg, corgan.includes(leg) ? 0.62 : 1.49)
  }
}
