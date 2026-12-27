import type { Batch, V } from './mesh'

// The moonlight towers of 1895, all to one pattern: a slender three-sided
// lattice that stands on a point, is held by wires and carries six lamps.
// Four of them light corners downtown, and one Zilker Park (zilkerSites.ts).

type Spot = readonly [x: number, z: number]
export type MoonTower = {
  name: string
  x: number
  z: number
  /** Where the wires of its three sides come down. */
  stays: readonly Spot[]
}
/** How high the lamps stand above the ground. */
export const lampHeight = 45.4
export const moonTowers: MoonTower[] = [
  {
    name: 'Ninth and Guadalupe',
    x: -496,
    z: 330.8,
    stays: [
      [-490.4, 357.2],
      [-475.9, 312.7],
      [-521.7, 322.5],
    ],
  },
  {
    name: 'Twelfth and Rio Grande',
    x: -713.3,
    z: -136.2,
    stays: [
      [-686.6, -132.4],
      [-726.8, -159.6],
      [-729.8, -107.6],
    ],
  },
  {
    name: 'Fifteenth and San Antonio',
    x: -405.4,
    z: -379,
    stays: [
      [-394.4, -354.3],
      [-394.8, -408.1],
      [-431.6, -385.5],
    ],
  },
  {
    name: 'Eleventh and Trinity',
    x: 237.4,
    z: 341.7,
    stays: [
      [255.5, 361.8],
      [245.7, 316],
      [212, 350.9],
    ],
  },
]
/** What one bumps into: the footing under each tower and the posts its wires are tied to. */
export const moonPosts = () =>
  moonTowers.flatMap(({ x, z, stays }) => [
    { x, z, r: 0.75 },
    ...stays.map(([X, Z]) => ({ x: X, z: Z, r: 0.12 })),
  ])
export const byMoonTower = (x: number, z: number, r = 0) =>
  moonPosts().some((p) => Math.hypot(x - p.x, z - p.z) < p.r + r)

const steel = 0x6f7672,
  concrete = 0xaaa498,
  dark = 0x5a5c58

/** A thin three-sided bar between two points. */
function bar(b: Batch, p: V, q: V, w: number, tone: number) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]],
    l = Math.hypot(...d) || 1e-6,
    flat = Math.hypot(d[0], d[2])
  // Two directions across it, square to each other and to the bar.
  const s: V = flat < 0.01 ? [1, 0, 0] : [-d[2] / flat, 0, d[0] / flat],
    u: V = [
      (d[1] * s[2] - d[2] * s[1]) / l,
      (d[2] * s[0] - d[0] * s[2]) / l,
      (d[0] * s[1] - d[1] * s[0]) / l,
    ]
  const edge = (o: V, k: number): V => {
    const c = Math.cos(k * 2.0944) * w * 0.58,
      e = Math.sin(k * 2.0944) * w * 0.58
    return [o[0] + s[0] * c + u[0] * e, o[1] + s[1] * c + u[1] * e, o[2] + s[2] * c + u[2] * e]
  }
  for (let k = 0; k < 3; k++) b.quad(edge(p, k), edge(p, k + 1), edge(q, k + 1), edge(q, k), tone)
}

/** A wire's ground end and the shares of the lamps' height it is tied to. */
type Stay = { at: Spot; side: number; up: number[] }
export function mast(
  b: Batch,
  lamps: Batch,
  { x, z, h }: { x: number; z: number; h: number },
  stays: Stay[],
  ground: (x: number, z: number) => number,
  near = true
) {
  const y = ground(x, z),
    r = 0.62,
    foot = 4.6,
    bays = near ? 26 : 8,
    rise = (h - 1.2 - foot) / bays,
    thick = near ? 1 : 1.8
  b.cyl(concrete, x, y + 0.2, z, 0.75, 0.9, 0, 0, near ? 12 : 6)
  b.cyl(steel, x, y + 1.6, z, 0.14, 2.6, 0, 0, near ? 8 : 5)
  const at = (k: number, up: number, t = r): V => [
    x + Math.sin(k * 2.0944) * t,
    y + up,
    z + Math.cos(k * 2.0944) * t,
  ]
  for (let k = 0; k < 3; k++) {
    bar(b, [x, y + 2.7, z], at(k, foot), 0.1, steel)
    bar(b, at(k, foot), at(k, h - 1.2), 0.1 * thick, steel)
    // Bays of about five feet, braced one way and then the other.
    for (let j = 0; j < bays; j++) {
      const lo = foot + j * rise
      bar(b, at(k, lo), at(k + 1, lo), 0.045 * thick, steel)
      bar(b, at(j % 2 ? k : k + 1, lo), at(j % 2 ? k + 1 : k, lo + rise), 0.035 * thick, steel)
    }
  }
  for (const { at: to, side, up } of stays) {
    const y1 = ground(...to)
    for (const share of up)
      bar(b, at(side, h * share), [to[0], y1 + 0.5, to[1]], near ? 0.045 : 0.06, dark)
    b.box(concrete, to[0], y1 + 0.12, to[1], 0.7, 0.5, 0.7, Math.atan2(to[0] - x, to[1] - z))
    if (near) b.cyl(steel, to[0], y1 + 0.6, to[1], 0.06, 0.6, 0, 0, 6)
  }
  // The crown: a hoop with six lamps hung round it.
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3,
      c = a + Math.PI / 3,
      R = 1.75
    const p: V = [x + Math.sin(a) * R, y + h - 1.1, z + Math.cos(a) * R],
      q: V = [x + Math.sin(c) * R, y + h - 1.1, z + Math.cos(c) * R]
    bar(b, p, q, 0.07 * thick, steel)
    if (near) {
      bar(b, [x, y + h - 0.2, z], p, 0.06, steel)
      b.cyl(dark, p[0], p[1] - 0.12, p[2], 0.3, 0.22, 0, 0, 8)
    }
    // Glare makes them look larger from afar.
    const s = near ? 0.27 : 0.44
    lamps.oval(0xe2efff, p[0], p[1] - 0.4, p[2], s, s, s, 0, 0, 0, true)
  }
  bar(b, [x, y + h - 1.2, z], [x, y + h, z], 0.07 * thick, steel)
}

/** The towers of one square of the city. */
export function moonlight(
  x: number,
  z: number,
  half: number,
  b: Batch,
  lamps: Batch,
  ground: (x: number, z: number) => number,
  near: boolean
) {
  for (const t of moonTowers)
    if (Math.abs(t.x - x) < half && Math.abs(t.z - z) < half)
      mast(
        b,
        lamps,
        { ...t, h: lampHeight },
        // Each wire comes from the leg that faces its post.
        t.stays.map((at) => ({
          at,
          side: Math.round(Math.atan2(at[0] - t.x, at[1] - t.z) / 2.0944),
          up: [0.36, 0.66, 0.95],
        })),
        ground,
        near
      )
}
