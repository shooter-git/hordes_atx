import type { PlaneGeometry } from 'three'
import type { Batch, V } from './mesh'
import { gradePatch } from './squareTerrain'
import { avenue, inAvenue } from './avenuePlan'
import { ashton, congress100, rampPortal } from './firstWestPlan'
import { forecourtBeds, rampWalls, rampSideY, rampY, rampWallTop } from './firstRampPlan'
import type { Point } from './world'

type Ground = (x: number, z: number) => number
const patches = [
  [-520, 1170, -480, 1230],
  [-460, 1170, -430, 1220],
] as const
export function refineFirstRamp(x: number, z: number) {
  return patches.some(([l, t, r, b]) => x + 30 > l && x <= r && z + 30 > t && z <= b)
}
export function firstRampTerrain(g: PlaneGeometry, coarse: number[], ground: Ground) {
  for (const box of patches) {
    const [l, t, r, b] = box
    coarse = gradePatch(g, coarse, box, (x, z, dem) => {
      // Lower the hidden soil only. Three metres around the ramp covers
      // the two-metre diagonals of the distant grid. Surface strips below
      // continue to the inside edges of the retaining walls at either LOD.
      const [u, v] = inAvenue(x, z)
      const gap = Math.max(-121.38 - u, u + 112.03, 1282.2 - v, v - 1314.54)
      const level = gap < 3.09 ? Math.min(rampY(v), ground(x, z)) : ground(x, z)
      const blend = Math.max(0, Math.min(1, (x - l) / 2, (z - t) / 2, (r - x) / 2, (b - z) / 2))
      return dem + blend * Math.min(0, level - 0.172 - dem)
    })
  }
  return coarse
}
function at(u: number, v: number, y: number): V {
  const [x, z] = avenue(u, v)
  return [x, y, z]
}
function surface(
  g: Batch,
  ground: Ground,
  u: number,
  v: number,
  U: number,
  V: number,
  color: number,
  h = 0.065
) {
  const n = Math.ceil((U - u) / 1.9),
    m = Math.ceil((V - v) / 1.85),
    base = g.pos.length / 3
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const [x, z] = avenue(u + ((U - u) * i) / n, v + ((V - v) * j) / m)
      g.vertex(x, ground(x, z) + h, z, color)
      if (i && j) {
        const d = base + j * (n + 1) + i,
          a = d - n - 2
        g.idx.push(a, d - 1, a + 1, a + 1, d - 1, d)
      }
    }
}

const concrete = 0xa7a39c,
  shadow = 0x6a6763,
  cap = 0xc4bab0,
  rail = 0x52585a
function channel(g: Batch, near: boolean) {
  const start = rampPortal.v
  // Carriageway profile. The grid has a station at each change of
  // gradient, with darker gutter strips along both edges.
  const stations = [start, 1286, 1290, 1294, 1297, 1300, 1303, 1306, 1309, 1313, 1314.7]
  const widths = [-121.14, -120.66, -118.77, -114.78, -112.85, -112.39]
  const p = (u: number, v: number, h = 0.065) => at(u, v, rampY(v) + h)
  for (let j = 1; j < stations.length; j++) {
    const v = stations[j - 1],
      V = stations[j]
    for (let i = 1; i < widths.length; i++) {
      const u = widths[i - 1],
        U = widths[i]
      g.quad(
        p(u, v),
        p(u, V),
        p(U, V),
        p(U, v),
        [shadow, 0x797873, 0x928e86, 0x9b9891, 0x908b85, 0x7a7770][i]
      )
    }
    if (near) {
      const d = 0.032
      g.quad(
        p(-120.66, v, 0.073),
        p(-120.66, v + d, 0.073),
        p(-112.85, v + d, 0.073),
        p(-112.85, v, 0.073),
        shadow
      )
    }
  }
  for (const [i, [u, U, V]] of rampWalls.entries()) {
    const x = (u + U) * 0.5,
      n = Math.ceil((V - start) / 2.3)
    const y = (v: number) => rampWallTop(i, v)
    for (let j = 0; j < n; j++) {
      const v = start + ((V - start) * j) / n,
        w = start + ((V - start) * (j + 1)) / n
      const top = (a: number, b: number, h = 0) => at(a, b, y(b) + h)
      for (const a of [u, U]) {
        const base = (b: number) => at(a, b, Math.min(rampY(b), rampSideY(x, b)) - 0.12)
        g.quad(base(v), base(w), top(a, w), top(a, v), concrete)
        if (near) {
          const A = a + (a === u ? -0.019 : 0.019)
          g.quad(top(A, v, -0.174), top(A, w, -0.174), top(A, w, -0.149), top(A, v, -0.149), shadow)
          if (j)
            g.quad(
              at(A, v, rampY(v)),
              at(A, v + 0.026, rampY(v)),
              top(A, v + 0.026, -0.182),
              top(A, v, -0.182),
              0x807a73
            )
        }
      }
      g.quad(top(u, v), top(u, w), top(U, w), top(U, v), cap)
      if (j === n - 1) g.quad(p(u, w, -0.105), p(U, w, -0.105), top(U, w), top(u, w), concrete)
      if (!near || (i === 0 && w > 1301)) continue
      // Low metal cap rail follows the measured fall of the coping.
      for (const h of [0.134, 0.286]) {
        g.quad(top(x, v, h), top(x, w, h), top(x, w, h + 0.045), top(x, v, h + 0.045), rail)
        g.quad(
          top(x - 0.033, v, h + 0.045),
          top(x - 0.033, w, h + 0.045),
          top(x + 0.033, w, h + 0.045),
          top(x + 0.033, v, h + 0.045),
          rail
        )
      }
      g.box(rail, ...top(x, w, 0.153), 0.065, 0.373, 0.064, -0.306)
    }
  }
}
function drive(g: Batch, ground: Ground, near: boolean) {
  // Northern apron, western strip, eastern alley. None of these meshes
  // interpolates from the low lane up to the neighbouring street.
  surface(g, ground, -112.29, 1230.3, -104.99, 1256.21, 0x84817a)
  surface(g, ground, -124.08, 1256.21, -104.99, 1282.13, 0x9d9990)
  surface(g, ground, -124.08, 1282.13, -121.26, 1314.7, 0xaaa399)
  surface(g, ground, -112.22, 1282.13, -104.99, 1314.7, 0x84817a)
  surface(g, ground, -127.13, 1309.39, -124.08, 1314.7, 0xaaa399)
  channel(g, near)
  surface(g, ground, -121.26, 1313.53, -121.14, 1314.7, 0x8f8c83)
  surface(g, ground, -112.39, 1314.54, -112.22, 1314.7, 0x8f8c83)
  if (!near) return
  for (let i = 0; i < 9; i++) {
    const v = 1283.1 + i * 3.57
    const p = (u: number, d: number) => at(u, v + d, ground(...avenue(u, v + d)) + 0.078)
    g.quad(p(-112.01, 0), p(-112.01, 0.042), p(-105.16, 0.042), p(-105.16, 0), shadow)
  }
}

function planter(g: Batch, ground: Ground, ring: Point[], near: boolean, index: number) {
  const u = ring.reduce((s, [u]) => s + u, 0) / ring.length
  const v = ring.reduce((s, [, v]) => s + v, 0) / ring.length
  const y = ground(...avenue(u, v))
  const lip = index === 2 ? 13.705 : y + 0.377
  const p = (i: number, h: number, t = 0) => {
    const [a, b] = ring[i % ring.length]
    return at(a + t * (u - a), b + t * (v - b), h)
  }
  const soil: Point[] = []
  for (let j = 0; j < ring.length; j++) {
    const b = j + 1
    const [x, z] = ring[j]
    soil.push(avenue(x + 0.109 * (u - x), z + 0.109 * (v - z)))
    g.quad(p(j, lip - 0.93), p(b, lip - 0.93), p(b, lip - 0.066), p(j, lip - 0.066), 0xad806b)
    g.quad(p(j, lip - 0.066), p(b, lip - 0.066), p(b, lip), p(j, lip), 0xd1ac91)
    g.quad(p(j, lip), p(b, lip), p(b, lip, 0.11), p(j, lip, 0.11), 0xc39880)
    g.quad(p(j, lip - 0.131, 0.11), p(b, lip - 0.131, 0.11), p(b, lip, 0.11), p(j, lip, 0.11), 0x856450)
    if (near) {
      const [X, Z] = ring[b % ring.length]
      const n = Math.ceil(Math.hypot(X - x, Z - z) / 1.55)
      const q = (t: number, k: number) =>
        at((x + (X - x) * t) * (1 - k) + u * k, (z + (Z - z) * t) * (1 - k) + v * k, lip + 0.008)
      for (let i = 1; i < n; i++)
        g.quad(q(i / n, 0), q(i / n + 0.004, 0), q(i / n + 0.004, 0.11), q(i / n, 0.11), 0x82644f)
    }
  }
  g.cap(soil, lip - 0.112, 0x58483c)
  if (!near) return
  // Clipped low shrubs and small tufts leave room for the separate
  // surveyed tree pass. Avoid extending foliage over the diagonal walk.
  for (let j = 0; j < ring.length; j++) {
    const [x, z] = ring[j],
      [X, Z] = ring[(j + 1) % ring.length]
    const n = Math.ceil(Math.hypot(X - x, Z - z) * 0.87)
    for (let i = 0; i < n; i++) {
      const t = (i + 0.38) / n,
        w = 0.29 + 0.08 * Math.sin(j + i * 2)
      const a = (x + (X - x) * t) * (1 - w) + u * w,
        b = (z + (Z - z) * t) * (1 - w) + v * w
      const r = 0.319 + 0.098 * Math.sin(i * 7 + j)
      g.oval(
        [0x587044, 0x4c5c32, 0x597744, 0x697c46][(i + j + index) % 4],
        ...at(a, b, lip + r * 0.52 - 0.065),
        0.435,
        r,
        0.397,
        0.15,
        0.43 * i,
        0.23,
        true
      )
      if ((i + j) % 2) continue
      for (let k = 0; k < 5; k++) {
        const theta = 2.56 * k,
          dx = Math.cos(theta),
          dz = Math.sin(theta)
        const y = lip - 0.106
        g.quad(
          at(a + 0.032 * dz, b - 0.032 * dx, y),
          at(a - 0.032 * dz, b + 0.032 * dx, y),
          at(a + 0.52 * dx - 0.011 * dz, b + 0.52 * dz + 0.011 * dx, y + 0.52 + 0.092 * Math.sin(k)),
          at(a + 0.52 * dx + 0.011 * dz, b + 0.52 * dz - 0.011 * dx, y + 0.52 + 0.092 * Math.sin(k)),
          k % 2 ? 0x708154 : 0x7a915a
        )
      }
    }
  }
}

function forecourt(g: Batch, ground: Ground, near: boolean) {
  const pink = 0xba9d87
  // Keep identical stations on each side of a change in width. The
  // extra line at the narrow eastern lip follows the drop to Congress.
  const us = [-75.62, -71.58, -66.99, -62.43, -58.84, -57.09, -55.35]
  const vs = [1245.41, 1250.21, 1254.67, 1259.26, 1286.21, 1291.18, 1295.54, 1299.96]
  for (let j = 0; j < vs.length - 1; j++)
    for (let i = Math.abs(3 - j); i < us.length - 1; i++) {
      surface(g, ground, us[i], vs[j], us[i + 1], vs[j + 1], pink)
    }
  function joint(x: number, z: number, X: number, Z: number, w: number, c: number) {
    const L = Math.hypot(X - x, Z - z),
      n = Math.ceil(L / 1.29),
      du = (w * (Z - z)) / L,
      dv = (w * (x - X)) / L
    const p = (i: number, d: number) => {
      const a = x + ((X - x) * i) / n + d * du,
        b = z + ((Z - z) * i) / n + d * dv
      return at(a, b, ground(...avenue(a, b)) + 0.092)
    }
    for (let i = 0; i < n; i++) g.quad(p(i, -0.5), p(i + 1, -0.5), p(i + 1, 0.5), p(i, 0.5), c)
  }
  for (const s of [-1, 1]) {
    joint(-65.39, 1273, -56.41, 1273 + s * 9.086, 0.351, 0x73635b)
    joint(-70.68, 1273 + s * 4.211, -60.95, 1273 + s * 13.82, 0.318, 0x786961)
  }
  if (near) {
    for (let j = 0; j < 9; j++)
      joint(-74.65 + j * 1.976, 1259.5, -74.65 + j * 1.976, 1285.92, 0.024, 0x997a67)
    for (let j = 0; j < 13; j++)
      joint(-75.24, 1260.73 + j * 1.973, -57.08, 1260.73 + j * 1.973, 0.024, 0x997a67)
  }
  for (const [i, ring] of forecourtBeds.entries()) planter(g, ground, ring, near, i)
}

export function firstRamp(id: string, g: Batch, ground: Ground, near: boolean) {
  if (id === ashton) drive(g, ground, near)
  if (id === congress100) forecourt(g, ground, near)
}
