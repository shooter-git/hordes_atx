import type { Point, Building } from './world'
import type { Plates } from './lavacaDetails'
import { avenue as a } from './avenuePlan'
import { height, stairPoint, type Flight } from './ninthNorthPlan'

export const tudor = '569514',
  annex = '503625',
  cottage = '624295',
  prairie = '698772',
  duplex = '714503',
  carport = '501857'
const levels: Record<string, number> = {
  [tudor]: 31.33,
  [annex]: 24.45,
  [cottage]: 28.68,
  [prairie]: 30.47,
  [duplex]: 30.16,
  [carport]: 26.49,
}
export const westNinthEave = (id: string) => levels[id]
export const isWestNinthNorth = (id: string) => Object.hasOwn(levels, id)
// Surveyed pitch stations measured against the class 6 returns. Each tuple
// gives the ridge start and end, elevation and fall per horizontal metre.
type Ridge = [number, number, number, number, number, number]
export const ridges: Record<string, Ridge[]> = {
  [tudor]: [
    [-798.455, 360, -798.455, 378, 34.951, 0.485],
    [-803.451, 369.522, -793.93, 369.522, 34.307, 0.671],
  ],
  [cottage]: [
    [-757.927, 366.105, -753.92, 366.105, 31.803, 0.68],
    [-754.632, 367.179, -754.098, 369.501, 32.468, 0.662],
  ],
  [duplex]: [[-741.242, 388.234, -735.53, 388.234, 32.331, 0.502]],
  [prairie]: [
    [-733.28, 357.68, -733.28, 371.69, 34.257, 0.733],
    [-731.92, 366.521, -728.23, 366.521, 32.347, 0.76],
  ],
}
export const pedimentTop = (u: number) => 29.969 - 0.534 * Math.abs(u + 755.55)
export function westNinthTop(id: string, u: number, v: number) {
  let y = levels[id]
  if (id === annex) return 24.814 + 0.1015 * (u + 804.2) - 0.00833 * (v - 390.4)

  for (const [x, z, X, Z, h, pitch] of ridges[id] ?? []) {
    y = Math.max(y, h - pitch * Math.max(0, x - u, u - X, z - v, v - Z))
  }
  return y
}
export const entrySlabs: Record<string, [number, number, number, number]> = {
  [cottage]: [-757.85, 357.18, -753.25, 360.31],
  [tudor]: [-803.15, 360.37, -800.09, 361.67],
  [prairie]: [-727.7, 364.04, -726.44, 366.66],
  [duplex]: [-730.13, 382.59, -728.75, 385.43],
}
export const approaches: Flight[] = [
  { id: tudor, u: -801.62, v: 360.37, dx: 0, dz: -1, w: 2.12, n: 5, run: 1.57, top: 25.31, base: 24.47 },
  {
    id: cottage,
    u: -755.55,
    v: 357.18,
    dx: 0,
    dz: -1,
    w: 2.04,
    n: 4,
    run: 1.78,
    top: 25.12,
    base: 24.47,
  },
  {
    id: prairie,
    u: -726.44,
    v: 365.35,
    dx: 1,
    dz: 0,
    w: 1.89,
    n: 3,
    run: 1.14,
    top: 25.106,
    base: 24.61,
  },
  { id: duplex, u: -728.75, v: 384.01, dx: 1, dz: 0, w: 1.86, n: 3, run: 0.91, top: 24.58, base: 24.09 },
]
export const piers: Point[] = [
  [-763.34, 386.15],
  [-758.18, 386.05],
  [-752.36, 385.95],
  [-763.19, 391.78],
  [-757.89, 391.67],
  [-750.84, 391.59],
]
export const gardenFence = [
  [-806.58, 377.8, -806.58, 387.5],
  [-801.2, 394.34, -785.74, 394.34],
  [-785.74, 394.34, -785.74, 381.27],
  [-785.74, 379.11, -785.74, 377.29],
  [-785.74, 377.29, -791.05, 377.29],
]
export const shade: Point[] = [
  [-803.48, 379.51],
  [-804.21, 382.34],
  [-798.81, 379.46],
  [-796.34, 383.33],
  [-800.88, 385.87],
  [-797.58, 387.76],
  [-794.43, 388.92],
  [-791.23, 391.18],
]
export function westNinthNorthWalk(u: number, v: number, h: number) {
  for (const s of approaches) {
    const [l, n, r, b] = entrySlabs[s.id]
    if (u >= l && u <= r && v >= n && v <= b) return s.top
    const x = u - s.u,
      z = v - s.v,
      d = x * s.dx + z * s.dz
    if (d >= 0 && d < s.run && Math.abs(x * s.dz - z * s.dx) < s.w / 2)
      return height(s, Math.floor((d * s.n) / s.run))
  }
  return h
}
export function westNinthNorthPlates(b: Building): Plates {
  const { p, id } = b
  if (id === carport) return [[p, 26.21, levels[id]]]
  if (id === cottage)
    return [
      [p.slice(1, 9), null, levels[id]],
      [[p[0], p[1], p[8], p[9]], 28.39, 29.99],
    ]
  return [[p, null, levels[id]]]
}
export function westNinthNorthPosts(b: Building) {
  const posts: { x: number; z: number; r: number }[] = []
  const post = ([x, z]: Point, r: number) => posts.push({ x, z, r })
  if (b.id === carport) for (const q of piers) post(a(...q), 0.116)
  if (b.id === cottage) for (const x of [-757.55, -757.18, -753.93, -753.56]) post(a(x, 357.47), 0.124)
  if (b.id === duplex) for (const z of [382.8, 385.22]) post(a(-728.93, z), 0.118)
  if (b.id === tudor) {
    for (const q of shade) post(a(...q), 0.69)
    // The first two fence runs share collision with the retaining wall.
    for (const [u, v, U, V] of gardenFence.slice(2)) {
      const n = Math.ceil(Math.hypot(U - u, V - v) / 0.38)
      for (let i = 0; i <= n; i++) post(a(u + ((U - u) * i) / n, v + ((V - v) * i) / n), 0.08)
    }
  }
  for (const s of approaches)
    if (s.id === b.id && s.n > 3)
      for (const sign of [-1, 1])
        for (let i = 0; i <= s.n; i++) post(stairPoint(s, (sign * s.w) / 2, (i * s.run) / s.n), 0.041)
  return posts
}
