import type { Ground } from './brazosFacade'
import type { BrazosPlate } from './brazosPairPlan'
import { wall } from './frontage'
import type { Batch, V } from './mesh'
import type { Building, Point } from './world'

// The 1969 stone and shell pavilion on the south shore, on its City outline.
// The peak is the City height, which agrees with the 2017 lidar. Pier, eave
// and rib sizes are estimated from the photographs listed in docs/soco.md.
export const pavilionId = '657084'
export const isPavilion = (id: string) => id === pavilionId
const white = 0xe6e2d6,
  teal = 0x6f9d95,
  rust = 0x7a4433,
  bench = 0xddd8ca
const stones = [0xb9a888, 0xa89575, 0xc6b698, 0x998767, 0xb2a07f]
const floor = 1.62,
  eave = 4.75,
  neck = 8.3,
  top = 9.44

const heart = (p: Point[]): Point => [
  p.reduce((s, q) => s + q[0], 0) / p.length,
  p.reduce((s, q) => s + q[1], 0) / p.length,
]
const pull = (p: Point[], q: Point, k: number): Point => {
  const [x, z] = heart(p)
  return [x + (q[0] - x) * k, z + (q[1] - z) * k]
}
// A square post on the line from the middle to a corner.
function foot(p: Point[], q: Point, k: number, r: number): Point[] {
  const [x, z] = pull(p, q, k),
    [cx, cz] = heart(p),
    l = Math.hypot(q[0] - cx, q[1] - cz),
    u = (q[0] - cx) / l,
    v = (q[1] - cz) / l
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + r * (a * u - b * v), z + r * (a * v + b * u)])
}
// Benches close all sides but the two that face the trail and the water.
const openSides = [2, 6]
export function pavilionPlates(b: Building): BrazosPlate[] {
  const out: BrazosPlate[] = [
    [b.p, 4.55, 5.5],
    [b.p.map((q) => pull(b.p, q, 0.5)), 5.5, 7],
    [b.p.map((q) => pull(b.p, q, 0.22)), 7, top],
  ]
  b.p.forEach((q, i) => {
    out.push([foot(b.p, q, 0.84, 0.42), null, 4.55])
    if (openSides.includes(i)) return
    const n = b.p[(i + 1) % b.p.length]
    out.push([[pull(b.p, q, 0.86), pull(b.p, n, 0.86), pull(b.p, n, 0.79), pull(b.p, q, 0.79)], null, floor + 1.02])
  })
  return out
}
export function pavilionExterior(b: Building, g: Batch, ground: Ground, near: boolean) {
  const p = b.p,
    [cx, cz] = heart(p),
    n = p.length
  g.cap(p.map((q) => pull(p, q, 0.9)), floor, 0xa79c8a)
  for (let i = 0; i < n; i++) {
    const a = pull(p, p[i], 0.9),
      c = pull(p, p[(i + 1) % n], 0.9),
      low = Math.min(ground(...a), ground(...c)) - 0.3,
      f = wall(g, a, c, 0)
    f.plate(0x9c8d72, f.m, (low + floor) / 2, 0, f.length, floor - low)
  }
  // The shell sweeps up to the neck in a curve, between raised mid-side gables
  // and dropped corners.
  const rings: [k: number, y: number][] = near
    ? [[1.12, 0], [0.86, 0.36], [0.62, 0.86], [0.44, 1.52], [0.32, 2.35], [0.25, 3.05], [0.22, neck - eave]]
    : [[1.12, 0], [0.6, 0.9], [0.32, 2.35], [0.22, neck - eave]]
  const rim: Point[] = p.flatMap((q, i): Point[] => {
    const m = p[(i + 1) % n]
    return [q, [(q[0] + m[0]) / 2, (q[1] + m[1]) / 2]]
  })
  const point = (j: number, k: number, y: number): V => {
    const [x, z] = pull(p, rim[j % rim.length], k),
      lift = Math.max(0, (k - 0.4) / 0.72)
    return [x, eave + y + (j % 2 ? 0.46 : -0.14) * lift, z]
  }
  for (let j = 0; j < rim.length; j++) {
    for (let r = 1; r < rings.length; r++) {
      const [k0, y0] = rings[r - 1],
        [k1, y1] = rings[r]
      g.quad(point(j + 1, k0, y0), point(j, k0, y0), point(j, k1, y1), point(j + 1, k1, y1), white, 1, 1, 0.97)
      if (r < 5) {
        const under = (i: number, k: number, y: number): V => {
          const q = point(i, k, y)
          return [q[0], q[1] - 0.16, q[2]]
        }
        g.quad(under(j, k0, y0), under(j + 1, k0, y0), under(j + 1, k1, y1), under(j, k1, y1), teal, 1, 1, 0.7)
      }
    }
    // The painted fascia, and a rib under every fold.
    const a = point(j, 1.12, 0),
      c = point(j + 1, 1.12, 0)
    g.quad([a[0], a[1] - 0.3, a[2]], [c[0], c[1] - 0.3, c[2]], c, a, teal)
    if (near) {
      const x = point(j, 1.08, 0.02),
        z = point(j, 0.44, 1.5)
      const l = Math.hypot(z[0] - x[0], z[1] - x[1], z[2] - x[2])
      g.box(teal, (x[0] + z[0]) / 2, (x[1] + z[1]) / 2 - 0.42, (x[2] + z[2]) / 2, 0.11, 0.24, l, Math.atan2(z[0] - x[0], z[2] - x[2]), -Math.asin((z[1] - x[1]) / l))
    }
  }
  g.cyl(white, cx, neck + 0.2, cz, 1.3, 0.5, 0, 0, 16)
  g.cyl(0x8f9490, cx, neck + 0.5, cz, 1.34, 0.12, 0, 0, 16)
  for (let i = 0; i < 8; i++) {
    const [qx, qz] = p[i],
      a = Math.atan2(qx - cx, qz - cz),
      x = cx + 1.62 * Math.sin(a),
      z = cz + 1.62 * Math.cos(a)
    g.box(rust, x, neck - 0.1, z, 0.1, 2.5, 0.26, a)
    if (near) g.box(rust, cx + 1.42 * Math.sin(a), neck + 0.98, cz + 1.42 * Math.cos(a), 0.1, 0.12, 0.6, a)
  }
  for (let i = 0; i < n; i++) {
    // Battered piers in courses of rubble, wider at the foot and leaning in.
    const rows = near ? 13 : 2,
      low = Math.min(...foot(p, p[i], 0.86, 0.6).map((q) => ground(...q))) - 0.2
    for (let r = 0; r < rows; r++) {
      const at = (t: number, s = 0) =>
        foot(p, p[i], 0.87 - 0.05 * t, 0.62 - 0.22 * t + s).map(([x, z]): V => [x, low + (eave - 0.1 - low) * t, z])
      const jut = near ? 0.02 * ((r * 5 + i * 3) % 3) : 0,
        lo = at(r / rows, jut),
        hi = at((r + 1) / rows, jut)
      for (let s = 0; s < 4; s++) {
        const e = (s + 1) % 4
        // Two or three stones to a course, their joints out of step.
        const cuts = near ? [0, 0.28 + 0.13 * ((r * 3 + s + i) % 4), 1] : [0, 1]
        for (let j = 1; j < cuts.length; j++) {
          const mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
          const [a, b] = [cuts[j - 1], cuts[j]]
          const c = stones[(r * 7 + i * 3 + s * 2 + j * 4) % stones.length]
          g.quad(mix(lo[s], lo[e], a), mix(lo[s], lo[e], b), mix(hi[s], hi[e], b), mix(hi[s], hi[e], a), c, 1, 1, 0.82)
        }
      }
      if (near) g.quad(hi[0], hi[1], hi[2], hi[3], 0x8b7a5d)
    }
    if (openSides.includes(i)) continue
    const f = wall(g, pull(p, p[i], 0.84), pull(p, p[(i + 1) % n], 0.84), 0)
    f.box(bench, f.m, floor + 0.86, 0, f.length - 0.5, 0.34, 0.14)
    f.box(0xa79c8a, f.m, floor + 0.42, -0.24, f.length - 0.5, 0.1, 0.5)
    f.box(0x9c8d72, f.m, floor + 0.18, -0.24, f.length - 0.9, 0.38, 0.3)
  }
}

// A bronze guitarist by the trail, our own figure: broad hat, long coat, the
// guitar stood on its body beside one boot. OSM node 281230952 gives the spot.
export const player: Point = [-1027.4, 1285.8]
export function guitarist(g: Batch, ground: Ground) {
  const [x, z] = player,
    y = ground(x, z),
    turn = 0.42, // toward the trail
    u = Math.cos(turn),
    v = Math.sin(turn)
  const dark = 0x4a4034,
    warm = 0x5e5140,
    worn = 0x7d6a4c
  const at = (a: number, h: number, d: number): V => [x + a * u + d * v, y + h, z - a * v + d * u]
  g.box(0xa39a88, x, y - 0.32, z, 3.1, 1.1, 2.5, turn)
  g.box(0x8f8675, x, y + 0.26, z, 2.5, 0.08, 1.9, turn)
  const base = 0.3
  // Each limb or fold is a tapered ring stack between two points.
  const taper = (a: V, b: V, r: number, R: number, c: number, flat = 1, n = 16) => {
    const w = (o: V, k: number, i: number): V => {
      const t = (i / n) * 2 * Math.PI,
        [px, py, pz] = at(o[0] + Math.cos(t) * k, o[1], o[2] + Math.sin(t) * k * flat)
      return [px, py, pz]
    }
    for (let i = 0; i < n; i++) g.quad(w(a, r, i + 1), w(a, r, i), w(b, R, i), w(b, R, i + 1), c)
  }
  const h = (n: number) => base + n
  for (const s of [-1, 1]) {
    taper([s * 0.17, h(0), 0.06], [s * 0.16, h(0.12), 0], 0.13, 0.1, dark, 1.7)
    taper([s * 0.16, h(0.1), 0], [s * 0.13, h(1.02), 0], 0.115, 0.15, warm)
  }
  // Coat, shoulders, neck, head and hat.
  taper([0, h(0.72), 0], [0, h(1.12), 0], 0.37, 0.27, dark, 0.72, 14)
  taper([0, h(1.12), 0], [0, h(1.62), 0], 0.27, 0.34, dark, 0.66, 14)
  taper([0, h(1.62), 0], [0, h(1.82), 0], 0.34, 0.1, warm, 0.62, 14)
  taper([0, h(1.8), 0], [0, h(1.92), 0.01], 0.08, 0.08, worn)
  taper([0, h(1.9), 0.02], [0, h(2.02), 0.02], 0.09, 0.125, worn)
  taper([0, h(2.02), 0.02], [0, h(2.16), 0.02], 0.125, 0.12, worn)
  taper([0, h(2.12), 0.02], [0, h(2.15), 0.02], 0.36, 0.33, dark, 0.92, 16)
  taper([0, h(2.155), 0.02], [0, h(2.12), 0.02], 0.34, 0.12, dark, 0.92, 16)
  taper([0, h(2.14), 0.02], [0, h(2.32), 0.01], 0.16, 0.14, dark, 1, 14)
  taper([0, h(2.32), 0.01], [0, h(2.33), 0.01], 0.14, 0.01, warm, 1, 14)
  // One hand at the belt, the other on the neck of the guitar.
  taper([-0.33, h(1.6), 0], [-0.47, h(1.24), 0.04], 0.1, 0.08, dark)
  taper([-0.47, h(1.24), 0.04], [-0.26, h(1.08), 0.2], 0.08, 0.055, dark)
  taper([0.33, h(1.6), 0], [0.5, h(1.26), 0.06], 0.1, 0.08, dark)
  taper([0.5, h(1.26), 0.06], [0.56, h(1.05), 0.26], 0.08, 0.055, worn)
  taper([0.56, h(0.02), 0.26], [0.56, h(0.2), 0.26], 0.16, 0.19, worn, 0.24, 14)
  taper([0.56, h(0.2), 0.26], [0.56, h(0.3), 0.26], 0.19, 0.13, worn, 0.24, 14)
  taper([0.56, h(0.3), 0.26], [0.56, h(0.43), 0.26], 0.13, 0.15, worn, 0.28, 14)
  taper([0.56, h(0.43), 0.26], [0.56, h(0.5), 0.26], 0.15, 0.03, worn, 0.3, 14)
  taper([0.56, h(0.4), 0.29], [0.56, h(1.16), 0.28], 0.03, 0.026, dark, 0.6, 6)
  taper([0.56, h(1.16), 0.28], [0.56, h(1.32), 0.26], 0.045, 0.05, dark, 0.4, 6)
}
