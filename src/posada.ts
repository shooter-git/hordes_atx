import type { Planting } from './trees'
import { wall, type Face } from './frontage'
import { at, face, windows, shelf, stone, type Pass, glass, iron, cream } from './lavacaDetails'
import { basin, deckY as y, jet, trees, tables, octagon, planRing, portalEnd } from './posadaPlan'
import { avenue } from './avenuePlan'
import type { Point } from './world'
import type { V } from './mesh'

const plaster = 0xead7b6,
  shade = 0xad916b,
  clay = 0xbb6336,
  soil = 0x4b392b,
  wood = 0x543420
// A real opening beneath the curve with the soffit returning toward
// the gallery. Leave the centre clear for sightlines.
function arcade(
  f: Face,
  t: number,
  w: number,
  bottom: number,
  spring: number,
  rise: number,
  top: number,
  depth: number,
  near: boolean
) {
  const count = near ? 16 : 8,
    r = w / 2 - 0.153
  const arc = (i: number, d: number): V =>
    f.at(t - r * Math.cos((i * Math.PI) / count), spring + rise * Math.sin((i * Math.PI) / count), d)
  for (let i = 0; i < count; i++) {
    const a = arc(i, depth),
      b = arc(i + 1, depth)
    f.g.quad(a, b, [b[0], top, b[2]], [a[0], top, a[2]], plaster)
    f.g.quad(a, b, arc(i + 1, depth - 0.24), arc(i, depth - 0.24), shade)
    if (near) {
      const e = arc(i, depth + 0.009),
        k = arc(i + 1, depth + 0.009)
      f.g.quad(e, k, [k[0], k[1] + 0.052, k[2]], [e[0], e[1] + 0.052, e[2]], 0xe4bf8a)
    }
  }
  for (const s of [-1, 1]) {
    const x = t + s * (w * 0.5 - 0.0765)
    f.box(plaster, x, (top + bottom) * 0.5, depth - 0.12, 0.153, top - bottom, 0.24)
    if (near) f.box(0xd4b990, x, spring - 0.04, depth - 0.12, 0.165, 0.104, 0.286)
  }
}
function bars(f: Face, t: number, w: number, h: number, d: number, near: boolean, height = 0.94) {
  const n = Math.ceil(w / (near ? 0.131 : 0.37))
  for (const y0 of [0.08, height]) f.plate(iron, t, h + y0, d, w, 0.046)
  for (let i = 0; i < n; i++)
    f.plate(iron, t + w * ((i + 0.5) / n - 0.5), h + height / 2, d, 0.027, height)
}
function tiles(f: Face, y: number, near: boolean, d: number) {
  shelf(f, wood, f.m, f.length, y - 0.4, 0.185, d - 0.04)
  f.plate(clay, f.m, y - 0.04, d, f.length, 0.35)
  if (!near) return
  const n = Math.ceil(f.length / 0.211)
  for (let i = 0; i < n; i++)
    f.plate(
      i % 4 === 1 ? 0xa94c26 : 0xd48049,
      ((i + 0.5) * f.length) / n,
      y - 0.032,
      d + 0.015,
      (f.length / n) * 0.71,
      0.323
    )
}
export function innerFacade(o: Pass, j: number, f: Face, h: number) {
  const { near } = o
  if (j === 10 || j === 0) {
    // The gate is held open for play. Both sleeves use the actual edge
    // midpoints. The floor rises gently from the top stair to the pool.
    const a = (f.length - 3.96) * 0.5
    for (const s of [-1, 1]) f.plate(plaster, f.m + s * (a / 2 + 1.98), (h + 11) / 2, 0, a, h - 11)
    f.plate(plaster, f.m, (h + 19.86) / 2, 0, 3.96, h - 19.86)
    if (j === 0) return
    arcade(f, f.m, 4.26, y, 18.61, 1.19, 20.02, 0.12, near)
    for (const s of [-1, 1])
      for (const a of [21.2, 23.98]) windows(f, glass, f.m + s * 0.95, 1.12, a, a + 1.14, 0.06, 2, 1, 4)
    tiles(f, h, near, 0.37)
    return
  }
  const landing = [4, 5, 6, 9, 11, 14, 15, 16].includes(j)
  if (landing) {
    stone(f, plaster, 12, h)
    for (const h of [18.25, 21.35, 24.07]) f.plate(wood, f.m, h, 0.065, 0.32, 1.15)
    tiles(f, h, near, 0.31)
    return
  }
  const n = Math.max(1, Math.round(f.length / 3.73)),
    w = f.length / n
  // Deep shaded gallery with doors on the back wall, pale arcade,
  // galvanized balusters and narrow timber posts facing the court.
  const rear = -1.48
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) * w
    arcade(f, t, w, y - 0.1, 18.61, 1.15, 19.98, 0.07, near)
    for (let k = 0; k < 3; k++) {
      const floor = y + 2.78 * k
      f.plate(0xc6af8b, t, floor + 1.4, rear, w, 2.81)
      f.plate(wood, t - w * 0.31, floor + 1.079, rear + 0.022, 0.91, 2.15)
      windows(f, glass, t + 0.39, w * 0.39, floor + 0.79, floor + 2.08, rear + 0.031, 2, 1, i + 5 * j + k)
      if (near) f.plate(0xccaa6c, t - w * 0.31 + 0.3, floor + 0.94, rear + 0.05, 0.066, 0.14)
      if (k) {
        f.plate(wood, t - w * 0.5 + 0.034, floor + 1.38, 0.029, 0.074, 2.77)
        bars(f, t, w, floor, 0.054, near)
      }
      if (near && o.light && i % 2 === k % 2)
        f.plate(0xffcb83, t - w * 0.13, floor + 1.9, rear + 0.086, 0.126, 0.211, o.light)
    }
  }
  for (let i = 1; i <= 3; i++) {
    const level = i === 3 ? h : y + i * 2.78
    f.box(cream, f.m, level - 0.08, -0.79, f.length, 0.16, 1.85)
  }
  for (const t of [0, f.length])
    f.g.quad(f.at(t, y, rear), f.at(t, h, rear), f.at(t, h, 0), f.at(t, y, 0), shade)
  tiles(f, h, near, 0.41)
}

function foyer(o: Pass) {
  const { g, b, near } = o
  const a = portalEnd(b.p, 0, 0),
    B = portalEnd(b.p, 0, 1),
    c = portalEnd(b.p, 10, 0),
    d = portalEnd(b.p, 10, 1)
  const left = wall(g, a, c, 0),
    right = wall(g, d, B, 0)
  const h = (t: number) => 16.705 + 0.435 * Math.min(1, t / 15.4)
  const row = near ? 50 : 5,
    col = near ? 10 : 2
  for (let i = 0; i < row; i++) {
    const x = (left.length * i) / row,
      X = (left.length * (i + 1)) / row
    for (let j = 0; j < col; j++) {
      const z = (-3.96 * j) / col,
        Z = (-3.96 * (j + 1)) / col
      g.quad(
        left.at(x, h(x), z),
        left.at(X, h(X), z),
        left.at(X, h(X), Z),
        left.at(x, h(x), Z),
        [0xb47d53, 0x9c6744, 0xaa7249, 0xb67c52, 0x955e43][(i * 7 + j * 13 + i * j) % 5]
      )
    }
  }
  for (const f of [wall(g, c, a, 0), wall(g, B, d, 0)]) {
    stone(f, 0xd0b48e, 16.35, 19.86)
    for (const k of [3, 8, 14]) {
      f.box(wood, k, 18.22, 0.114, 0.23, 3.28, 0.23)
      if (near) for (const Y of [17.14, 19.34]) f.box(0x805235, k, Y, 0.135, 0.27, 0.18, 0.265)
    }
  }
  g.quad(
    right.at(right.length, 19.86, 0),
    right.at(0, 19.86, 0),
    left.at(left.length, 19.86, 0),
    left.at(0, 19.86, 0),
    0xafa58f
  )
  const f = face(g, b.p, 0)
  for (const s of [-1, 1]) {
    bars(f, f.m + s * 1.59, 0.76, 16.707, -3.89, near, 2.74)
    f.box(iron, f.m + s * 1.18, 18.27, -3.89, 0.083, 3.15, 0.086)
    f.box(wood, f.m + s * 2, 18.08, 0.006, 0.136, 2.85, 0.226)
  }
  for (const dist of [2.8, 8.7, 14.2, 17.9]) {
    f.box(iron, f.m, 19.76, -dist, 0.34, 0.19, 0.34)
    f.box(0xefd79f, f.m, 19.62, -dist, 0.254, 0.103, 0.254)
    if (o.light) f.plate(0xffd890, f.m, 19.62, 0.132 - dist, 0.24, 0.093, o.light)
  }
}

export function posadaCourt(o: Pass) {
  const { g, near } = o
  foyer(o)
  const slab = (
    color: number,
    u: number,
    v: number,
    Y: number,
    w: number,
    d: number,
    h: number,
    angle = 0
  ) => g.box(color, ...at(u, v, Y), w, h, d, -0.306 + angle)
  const sides = (p: Point[], low: number, high: number, color: number) => {
    const q = planRing(p)
    for (let i = 0; i < q.length; i++) {
      const f = face(g, q, i)
      f.plate(color, f.m, (low + high) / 2, 0, f.length, high - low)
    }
  }
  // Grade-supported open-air plaza over the parking level. A recess
  // in its west edge follows the pool rather than a rectangular decal.
  const water = planRing(basin)
  g.cap(
    planRing([
      [-550.48, 697.77],
      [-550.48, 728.42],
      [-526.94, 728.42],
      [-526.94, 697.77],
    ]),
    y,
    0xc1ab8b,
    [water]
  )
  g.cap(water, y - 0.132, 0x248ea2)
  sides(basin, y - 0.28, y + 0.023, 0x579997)
  for (let i = 0; i < water.length; i++) {
    const f = face(g, water, i)
    f.box(0xebdcc7, f.m, y + 0.019, 0, f.length + 0.018, 0.054, 0.223)
  }
  if (near)
    for (let i = 0; i < 15; i++) {
      const w = i % 2 ? 2.5 : 3.91
      slab(
        i % 3 ? 0x4ea9b3 : 0x3b9ba9,
        -545.1 + Math.sin(i * 1.3) * 0.39,
        701.7 + i * 0.538,
        y - 0.123,
        w,
        0.066,
        0.006
      )
    }
  slab(0x997f61, -548.84, 706.82, y + 0.22, 2.11, 6.92, 0.462)
  for (let j = 0; j < 4; j++) {
    const w = 3.22 - j * 0.729
    slab(0xc9ab80, -548.4, 705.8 + j * 0.19, y + 0.08 + j * 0.131, 1.43, w, 0.116)
  }
  for (const pair of [
    [
      [-541.99, 701.33],
      [-541.99, 710.41],
    ],
    [
      [-542, 710.41],
      [-550, 710.41],
    ],
  ] as Point[][]) {
    const f = wall(g, avenue(...pair[0]), avenue(...pair[1]), 0)
    bars(f, f.m, f.length, y, 0.01, near, 1.07)
    for (let j = 0; j <= 4; j++) f.box(iron, (f.length * j) / 4, y + 0.544, 0, 0.053, 1.09, 0.053)
  }
  const lawn: Point[] = [
    [-537.95, 701.45],
    [-537.86, 704.73],
    [-537.66, 706.18],
    [-536.83, 707.93],
    [-536.46, 710.1],
    [-527.42, 710.36],
    [-527.36, 701.64],
  ]
  g.cap(planRing(lawn), y + 0.024, 0x6c8640)
  sides(lawn, y, y + 0.026, 0x645738)
  if (near) {
    for (let i = 0; i < 38; i++)
      slab(i % 3 ? 0xbdafa0 : 0xafa390, -540.04, 701.63 + i * 0.222, y + 0.026, 3.45, 0.21, 0.038)
    for (let i = 0; i < 19; i++)
      slab(0x9a7454, -538.55, 711.61 + i * 0.674, y + 0.01, 21.73, 0.019, 0.008)
  }
  for (const [u, v] of trees) {
    g.cyl(soil, ...at(u, v, y + 0.044), 0.87, 0.054, 0, 0, 10)
    g.cyl(0x6d5135, ...at(u, v, y + 1.62), 0.093, 3.24, 0, 0, 7)
  }
  // Octagonal tiered fountain and paired terracotta planters.
  for (const [r, h, H, c] of [
    [1.88, 0, 0.16, 0xc98a5c],
    [1.57, 0.16, 0.29, 0xe3b182],
    [1.23, 0.29, 0.64, 0xb58868],
    [1.28, 0.64, 0.7, 0xe8be93],
    [1.14, 0.7, 0.716, 0x638884],
  ]) {
    const ring = octagon(r)
    sides(ring, y + h, y + H, c)
    g.cap(planRing(ring), y + H, c)
  }
  for (const [r, h, H] of [
    [0.24, 0.714, 1.32],
    [0.62, 1.32, 1.44],
    [0.166, 1.44, 1.95],
    [0.39, 1.95, 2.06],
    [0.08, 2.06, 2.24],
  ])
    g.cyl(0xcfa477, ...at(...jet, y + (h + H) * 0.5), r, H - h, 0, 0, near ? 16 : 8)
  if (near)
    for (let i = 0; i < 10; i++) {
      const a = (i * 2 * Math.PI) / 10
      g.cyl(
        0x92bcc3,
        ...at(jet[0] + Math.sin(a) * 0.603, jet[1] + Math.cos(a) * 0.603, y + 1.034),
        0.013,
        0.62,
        0,
        0,
        4
      )
    }
  for (const [u, v] of tables) {
    g.cyl(iron, ...at(u, v, y + 0.38), 0.059, 0.75)
    g.cyl(0x998675, ...at(u, v, y + 0.764), 0.594, 0.065)
    for (const s of [-1, 1]) {
      slab(wood, u + s * 0.89, v, y + 0.44, 0.419, 0.48, 0.052)
      slab(iron, u + s * 1.09, v, y + 0.65, 0.043, 0.44, 0.548)
      for (const l of [-1, 1]) slab(iron, u + s * 0.89, v + l * 0.2, y + 0.22, 0.04, 0.04, 0.44)
    }
  }
  const f = wall(g, avenue(-550.28, 728.13), avenue(-527.24, 728.13), 0)
  for (let j = 0; j < 4; j++)
    slab(0xc4a388, -538.7, 724.56 + (j + 0.5) * 0.451, y + (j + 1) * 0.155 - 0.093, 23.12, 0.455, 0.186)
  slab(0xa47e59, -538.7, 727.29, y + 0.502, 23.18, 1.91, 0.236)
  slab(0xad8d70, -538.74, 728.33, 15.62, 23.07, 0.452, 4.29)
  for (let i = 0; i < 8; i++) {
    const w = f.length / 8,
      t = (i + 0.5) * w
    arcade(f, t, w, 17.75, 20.13, 1.29, 21.73, 0.17, near)
    bars(f, t, w, 17.74, -0.013, near, 3.75)
    for (let k = 0; k < 6; k++) f.plate(wood, t, 18 + k * 0.53, -0.018, w, 0.042)
  }
  for (const [u, v] of [
    [-546.66, 725.61],
    [-530.95, 725.84],
  ]) {
    g.cyl(clay, ...at(u, v, 17.92), 0.33, 0.714)
    g.cyl(0xce8355, ...at(u, v, 18.257), 0.398, 0.113)
    g.oval(0x536837, ...at(u, v, 18.52), 0.38, 0.486, 0.379, 0, 0, 0, !near)
  }
}

export function posadaPlanting(plants: Planting) {
  for (const [u, v] of trees)
    for (let j = 0; j < 6; j++) {
      const a = j * 2.4,
        d = j === 5 ? 0 : 0.68
      plants.shrub(
        at(u + Math.sin(a) * d, v + Math.cos(a) * d, y + 2.25 + (j % 3) * 0.21),
        j === 5 ? 0.93 : 0.74,
        j === 5 ? 2.27 : 1.64
      )
    }
  for (let j = 0; j < 8; j++)
    plants.shrub(at(-549.12, 704.06 + j * 0.77, y + 0.44), 0.62, 0.74 + 0.27 * (j % 2))
}
