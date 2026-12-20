import type { Building, Point } from './world'
import type { Plates } from './lavacaDetails'
import { avenue as a } from './avenuePlan'
import { height, stairPoint, type Flight } from './ninthNorthPlan'

export const gambrel = '507397',
  lemon = '696422',
  craftsman = '485447',
  rear = '733119',
  bungalow = '696653',
  grid = '548422',
  duplex = '734783'
type Ridge = [number, number, number, number, number, number]
type Exterior = {
  eave: number
  base: number
  paint: number
  roof: number
  front: number
  ridges: Ridge[]
}
// In the avenue frame. Use the City wall coordinates for the footprint.
// The first two and second two values describe a horizontal ridge, the
// last two are elevation above the game datum and fall per metre.
export const buildings: Record<string, Exterior> = {
  [gambrel]: {
    eave: 20.94,
    base: 18.24,
    paint: 0x465871,
    roof: 0x524f50,
    front: 0,
    ridges: [
      [-801.303, 461, -801.303, 472.5, 24.545, 0.578],
      [-807, 472.81, -798.8, 472.81, 24.36, 0.7],
    ],
  },
  [lemon]: {
    eave: 20.32,
    base: 17.28,
    paint: 0xdcc889,
    roof: 0x79726a,
    front: 0,
    ridges: [
      [-799.51, 477.5, -799.51, 494, 23.143, 0.585],
      [-791.24, 484.81, -791.24, 486.97, 25.622, 0.505],
      [-808.18, 482.17, -800, 482.17, 21.299, 0.486],
    ],
  },
  [craftsman]: {
    eave: 20.11,
    base: 16.78,
    paint: 0xb3b8b5,
    roof: 0xc5c6c4,
    front: 4,
    ridges: [
      [-804.91, 501.21, -791.63, 501.21, 23.87, 0.589],
      [-807.29, 499.58, -804, 499.58, 21.72, 0.49],
      [-803.32, 503, -803.32, 508, 21.659, 0.586],
      [-793.41, 504, -793.41, 508, 22.034, 0.543],
    ],
  },
  [rear]: {
    eave: 22.42,
    base: 17.49,
    paint: 0xa6a398,
    roof: 0x595657,
    front: 1,
    ridges: [[-780.91, 493, -780.91, 499.6, 24.12, 0.535]],
  },
  [bungalow]: {
    eave: 26.57,
    base: 24.11,
    paint: 0xc39383,
    roof: 0x898583,
    front: 10,
    ridges: [
      [-763.19, 472.54, -763.19, 483, 28.435, 0.504],
      [-763.29, 466, -763.29, 471, 27.72, 0.594],
    ],
  },
  [grid]: { eave: 26.745, base: 22.94, paint: 0xd4cbb9, roof: 0x988d7d, front: 8, ridges: [] },
  [duplex]: {
    eave: 28.17,
    base: 22.45,
    paint: 0x899ba5,
    roof: 0x5d5147,
    front: 4,
    ridges: [
      [-770, 504.65, -744.16, 504.65, 30.29, 0.333],
      [-739.13, 502.85, -734.04, 502.85, 30.48, 0.5],
    ],
  },
}
export const isWestEighthNorth = (id: string) => Object.hasOwn(buildings, id)
export function eighthRoof(id: string, u: number, v: number) {
  // Long west slope, steeper return to the south, independent east hip.
  if (id === duplex) {
    const west = 30.29 - Math.max(0.333 * (504.65 - v), 0.49 * (v - 504.65), 0.54 * (u + 744.16), 0)
    const east = 30.48 - 0.5 * Math.max(0, -739.13 - u, u + 734.04, Math.abs(v - 502.85))
    const center = 30.02 - 0.35 * Math.abs(v - 503.43) - 0.41 * Math.max(0, u + 734.2, -743.83 - u)
    const wings =
      30.98 -
      1.19 *
        Math.max(
          Math.abs(v - 503.7),
          Math.min(Math.max(-766.2 - u, u + 758.3), Math.max(-755.6 - u, u + 747.4))
        )
    return Math.max(buildings[id].eave, west, east, center, wings)
  }
  let y = buildings[id].eave
  for (const [x, z, X, Z, h, k] of buildings[id].ridges)
    y = Math.max(y, h - k * Math.max(0, x - u, u - X, z - v, v - Z))
  return y
}
export const approaches: Flight[] = [
  {
    id: gambrel,
    u: -807.52,
    v: 465.96,
    dx: -1,
    dz: 0,
    w: 1.49,
    n: 7,
    run: 2.08,
    base: 16.92,
    top: 18.24,
  },
  { id: lemon, u: -810.33, v: 480.47, dx: -1, dz: 0, w: 1.61, n: 5, run: 1.54, base: 16.255, top: 17.28 },
  {
    id: craftsman,
    u: -808.48,
    v: 499.65,
    dx: -1,
    dz: 0,
    w: 1.54,
    n: 5,
    run: 1.52,
    base: 15.88,
    top: 16.78,
  },
  {
    id: bungalow,
    u: -763.31,
    v: 464.35,
    dx: 0,
    dz: -1,
    w: 2.02,
    n: 4,
    run: 1.2,
    base: 23.41,
    top: 24.11,
  },
  { id: duplex, u: -726.94, v: 500.98, dx: 1, dz: 0, w: 1.52, n: 4, run: 1.32, base: 21.8, top: 22.45 },
  { id: grid, u: -724.83, v: 471.97, dx: 1, dz: 0, w: 1.72, n: 3, run: 1.04, base: 22.445, top: 22.94 },
]
export const landings: Record<string, [number, number, number, number]> = {
  [gambrel]: [-807.52, 464.64, -806.24, 467.27],
  [lemon]: [-810.33, 478.84, -808.96, 482.28],
  [craftsman]: [-808.48, 498.21, -806.88, 501.17],
  [bungalow]: [-766.04, 464.35, -760.86, 465.72],
  [duplex]: [-728.12, 499.91, -726.94, 502.04],
  [grid]: [-726.18, 470.57, -724.83, 473.38],
}
export const equipment: [number, number, number, number, number][] = [
  [-744.32, 479.33, 1.44, 1.14, 1.12],
  [-742.42, 479.4, 1.16, 1.02, 0.78],
  [-740.51, 479.37, 1.68, 1.31, 0.97],
]
export function westEighthNorthPlates(b: Building): Plates {
  if (!isWestEighthNorth(b.id)) return []
  const y = buildings[b.id].eave
  const out: Plates = [[b.p, null, y]]
  const stair = approaches.find((s) => s.id === b.id)
  if (stair && b.id !== grid) {
    const { base, front } = buildings[b.id]
    const [x, z] = b.p[front],
      [X, Z] = b.p[(front + 1) % b.p.length]
    const l = Math.hypot(X - x, Z - z),
      dx = (X - x) / l,
      dz = (Z - z) / l
    const [sx, sz] = a(stair.u, stair.v)
    const t = (sx - x) * dx + (sz - z) * dz,
      depth = (sz - z) * dx - (sx - x) * dz
    const pt = (offset: number, d: number): Point => [
      x + dx * (t + offset) - dz * d,
      z + dz * (t + offset) + dx * d,
    ]
    const strip = (r: number, d: number) => [pt(-r, 0), pt(-r, d), pt(r, d), pt(r, 0)]
    if (b.id === gambrel) {
      out.push([strip(0.806, 0.663), y - 0.055, y + 1.77])
      for (let j = 0; j < 5; j++) {
        const h = y + 1.824 + (0.438 * j) / 5
        out.push([strip(0.916 * (1 - j / 5), 0.866), j ? h : h - 0.22, h + 0.438 / 5])
      }
    }
    if (b.id === duplex) out.push([strip(0.75, 0.59), base + 2.2725, base + 2.3675])
    else {
      const w = columnSpan[b.id] + 0.3085,
        rise = b.id === gambrel ? 0.534 : 0.691
      // Nested horizontal slices follow the two pitched faces. The first
      // plate leaves the passage clear to the bottom of the porch beam.
      let h = base + 2.3855
      for (let i = 0; i < 7; i++) {
        const top = base + 2.681 + (rise * (i + 1)) / 7
        out.push([strip(w * (1 - i / 7) + (i === 0 ? 0.066 : 0), depth + 0.348), h, top])
        h = top
      }
    }
  }
  if (b.id === grid)
    for (const [u, v, w, d, h] of equipment)
      out.push([
        [
          a(u - w / 2, v - d / 2),
          a(u - w / 2, v + d / 2),
          a(u + w / 2, v + d / 2),
          a(u + w / 2, v - d / 2),
        ],
        y,
        y + h,
      ])
  return out
}
export function westEighthNorthWalk(u: number, v: number, h: number) {
  for (const s of approaches) {
    const [l, n, r, b] = landings[s.id]
    if (u >= l && u <= r && v >= n && v <= b) return s.top
    const x = u - s.u,
      z = v - s.v,
      d = x * s.dx + z * s.dz
    if (d >= 0 && d < s.run && Math.abs(x * s.dz - z * s.dx) < s.w / 2)
      return height(s, Math.floor((d * s.n) / s.run))
  }
  return h
}
// Guard the exposed sides all the way to the wall. The front rail
// terminates at the outer strings of the stairs, leaving a clear approach.
export function porchRails(s: Flight) {
  const [l, n, r, b] = landings[s.id]
  const segments: [Point, Point][] = []
  for (const side of [-1, 1]) {
    const u = s.dz ? (side < 0 ? l : r) : s.u,
      v = s.dx ? (side < 0 ? n : b) : s.v
    const depth = s.dx ? r - l : b - n
    const corner = a(u, v)
    segments.push(
      [corner, a(u - s.dx * depth, v - s.dz * depth)],
      [corner, stairPoint(s, ((s.dz ? -s.dz : s.dx) * side * s.w) / 2, 0)]
    )
  }
  return segments
}
export function westEighthNorthPosts(b: Building) {
  const out: { x: number; z: number; r: number }[] = []
  function post([x, z]: Point, r: number) {
    out.push({ x, z, r })
  }
  for (const s of approaches)
    if (s.id === b.id)
      for (const sign of [-1, 1]) {
        if (s.n > 3)
          for (let i = 0; i <= s.n; i++) post(stairPoint(s, (sign * s.w) / 2, (i * s.run) / s.n), 0.043)
        if (s.id !== grid && s.id !== duplex) post(stairPoint(s, sign * columnSpan[s.id], -0.16), 0.099)
      }
  for (const s of approaches)
    if (s.id === b.id) {
      for (const [[x, z], [X, Z]] of porchRails(s)) {
        const n = Math.ceil(Math.hypot(x - X, z - Z) / 0.26)
        for (let k = 0; k <= n; k++) post([x + ((X - x) * k) / n, z + ((Z - z) * k) / n], 0.046)
      }
    }
  return out
}
export const columnSpan: Record<string, number> = {
  [gambrel]: 1.12,
  [lemon]: 1.46,
  [craftsman]: 1.25,
  [bungalow]: 2.33,
}
