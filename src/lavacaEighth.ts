import type { Building } from './world'
import type { Batch } from './mesh'
import { avenue as a } from './avenuePlan'
import { wall, type Face } from './frontage'
import { probeWindows } from './windowGrid'
import { administration, probate, travis, brown, lavacaEighthPlates } from './lavacaEighthPlan'
import {
  at,
  face,
  pier,
  shelf,
  windows,
  stone,
  opening,
  shop,
  curtain,
  parking,
  mechanical,
  level,
  pearl,
  cream,
  tan,
  steel,
  silver,
  iron,
  slate,
  glass,
  sand,
  warm,
  type Pass,
  type Plates,
  type Ground,
} from './lavacaDetails'

function office(o: Pass, q: Plates) {
  const { b, g, near, displayOnly } = o,
    p = b.p
  for (const [i, n] of [
    [2, 10],
    [3, 5],
  ]) {
    const f = face(g, p, i)
    shop(o, f, f.m, f.length, 33.168, n, i * 14)
  }
  const west = face(g, p, 8)
  shop(o, west, 21.748, 13.49, 33.168, 3, 31)
  if (displayOnly) return
  const H = q[0][2]
  g.cap(p, H, slate)
  for (let i = 0; i < p.length; i++) {
    const f = face(g, p, i)
    stone(f, steel, 23.171, 33.5)
    curtain(f, 33.5, 38.686, 1, near, glass, iron, 15 + i * 7)
    // Dark garage screens carry the office glazing's horizontal bands.
    parking(f, 38.686, 63.17, 8, near, 0x586979)
    const n = Math.max(1, Math.round(f.length / 1.576))
    for (let j = 0; j < n; j++) {
      f.plate(
        j % 5 === 0 ? 0x53637a : 0x39495c,
        ((j + 0.5) * f.length) / n,
        50.928,
        0.293,
        f.length / n - 0.119,
        24.49
      )
      if (near) f.plate(iron, (f.length * j) / n, 50.928, 0.311, 0.076, 24.49)
    }
    curtain(f, 63.17, H, 9, near, 0x3c596f, 0x35434f, 3 + i * 31)
    for (const h of [33.23, 38.38, 62.86, H - 0.31]) shelf(f, silver, f.m, f.length, h, 0.31, 0.388)
    if (near && f.length > 10)
      for (let j = 0; j < 8; j++) f.plate(iron, f.m, 39.04 + j * 3.068, 0.349, f.length, 0.224)
  }
  opening(o, west, 6.543, 10.92)
  const front = face(g, p, 2)
  for (let i = 0; i <= 7; i++)
    pier(front, silver, front.m - 13.185 + 3.767 * i, 0.087, 26.71, 37.72, 0.281)
  windows(front, 0x576777, front.m, 26.27, 27.04, 37.31, 0.214, 14, 2, 27)
  shelf(front, iron, front.m, 27.96, 34.199, 0.576, 0.396)
  shelf(front, steel, front.m, 8.626, 31.56, 0.242, 1.818, warm)
  for (const s of [-1, 1]) {
    windows(front, glass, front.m + 1.067 * s, 2.064, 26.733, 29.99, 0.35, 2)
    if (near) front.box(silver, front.m + 0.178 * s, 27.98, 0.488, 0.057, 1.063, 0.099)
  }
  for (const p of q.slice(1)) mechanical(o, p)
}
function belts(
  f: Face,
  n: number,
  y: number,
  Y: number,
  rows: number,
  near: boolean,
  east = false,
  plain = false
) {
  const w = f.length / n,
    h = (Y - y) / rows
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) * w,
      center = east && (i === 4 || i === 5),
      width = w * (center ? 0.826 : 0.616)
    windows(f, glass, t, width, y, Y, 0.073, 2, rows, i * 5 + 34)
    for (let j = 0; j < rows; j++) {
      const a = y + j * h
      f.plate(plain ? sand : 0x48514e, t, a + 0.475, 0.092, width + 0.018, 0.953)
      if (near) {
        if (!plain) f.plate(0x636d68, t, a + 0.449, 0.143, width - 0.293, 0.518)
        f.plate(plain ? cream : steel, t, a + 0.962, 0.161, width + 0.13, 0.092)
      }
    }
    if (near) f.plate(iron, t, (Y + y) / 2, 0.147, 0.056, Y - y)
  }
}
function brownEntry(f: Face, near: boolean) {
  // The principal entry has four glazed leaves under three nested bands.
  const x = f.m,
    y = 28.96
  for (let k = 0; k < 3; k++) {
    const w = 7.56 - k * 0.426
    for (const s of [-1, 1])
      pier(
        f,
        k === 1 ? 0xa7766a : 0x89605c,
        x + (s * w) / 2,
        0.224,
        y - 0.35,
        34.057 - k * 0.175,
        0.337 + k * 0.073
      )
    shelf(f, 0x936358, x, w + 0.211, 33.967 - 0.176 * k, 0.208, 0.384 + 0.074 * k)
  }
  for (let j = 0; j < 4; j++) {
    const t = x + 1.489 * (j - 1.5)
    windows(f, glass, t, 1.447, y, 32.47, 0.216, 1)
    f.plate(iron, t, y + 1.878, 0.271, 1.483, 0.139)
    if (near) f.box(silver, t + 0.411, y + 1.14, 0.356, 0.048, 0.752, 0.078)
  }
  for (let j = 0; j < 16; j++) {
    const r = Math.sin(((j + 0.5) * Math.PI) / 16)
    f.box(steel, x + (j - 7.5) * 0.402, 32.612, 0.46 + 0.209 * r, 0.403, 0.275, 0.889 + 0.416 * r)
  }
}
function lofts(o: Pass, q: Plates) {
  if (o.displayOnly) return
  const { g, near, ground } = o
  const [[p, , P], [base, , h], [r, , Y]] = q
  g.cap(p, P, slate)
  for (let i = 0; i < p.length; i++) {
    const f = face(g, p, i)
    parking(f, level(f, f.m, ground) - 0.316, P, 3, near, 0x99917f)
    f.plate(0x494d50, f.m, level(f, f.m, ground) - 1.284, 0.058, f.length, 2.34)
  }
  g.cap(base, h, steel)
  g.cap(r, Y, slate)
  for (let i = 0; i < base.length; i++) {
    const f = face(g, base, i)
    stone(f, i === 2 ? tan : 0x804e46, 25.507, h, true)
    shelf(f, i === 2 ? cream : 0xab7464, f.m, f.length, h - 0.339, 0.339, 0.18)
    if (i === 3) {
      for (const s of [-1, 1])
        for (let j = 0; j < 4; j++) {
          const x = f.m + s * (5.824 + j * 3.803),
            y = level(f, x, ground)
          windows(f, glass, x, 1.636, y + 0.348, 33.673, 0.126, 2)
          shelf(f, 0xb58075, x, 1.856, y + 0.185, 0.135, 0.201)
        }
      brownEntry(f, near)
    }
    if (i === 0) {
      for (let k = 0; k < 5; k++) {
        const x = (f.length * (k + 0.5)) / 5,
          y = level(f, x, ground)
        windows(f, glass, x, k % 2 ? 4.062 : 2.602, y + 0.128, 33.742, 0.096, k % 2 ? 4 : 2)
      }
    }
  }
  for (let j = 0; j < r.length; j++) {
    const f = face(g, r, j)
    stone(f, 0xcdb28e, h, Y, true)
    belts(f, [7, 4, 3, 2, 3, 4, 7, 10][j], h, Y - 0.534, 9, near, j === 7, j !== 7 && j !== 0)
    shelf(f, cream, f.m, f.length, Y - 0.481, 0.236, 0.213)
  }
  for (const p of q.slice(3)) mechanical(o, p)
}
function siteWall(o: Pass, f: Face, n: number, main: boolean) {
  const { near } = o
  const w = f.length / n
  for (let i = 0; i < n; i++) {
    const t = w * (i + 0.5),
      span = w * (main ? 0.693 : 0.561)
    windows(f, glass, t, span, 32.93, 48.033, 0.081, 2, 4, 10 + i * 3)
    for (let j = 0; j < 4; j++) {
      const y = 32.93 + j * 3.776
      f.plate(0x404341, t, y + 0.396, 0.107, span, 0.806)
      if (near) {
        f.plate(steel, t, y + 0.398, 0.131, span - 0.223, 0.51)
        f.plate(silver, t, y + 2.5, 0.149, span, 0.044)
      }
    }
    f.plate(iron, t, 40.494, 0.152, 0.066, 15.093)
    if (main && near)
      for (const s of [-1, 1]) pier(f, cream, t + s * (span / 2 + 0.241), 0.267, 32.69, 48.31, 0.282)
  }
}
function probateFront(o: Pass, q: Plates) {
  const { g, near, light } = o
  const f = wall(g, a(-229.28, 547.46), a(-216.58, 547.46), 0)
  stone(f, cream, 31.119, 53.22)
  for (const s of [-1, 1]) {
    pier(f, sand, f.m + s * 5.532, 0.957, 31.51, 53.18, 0.341)
    for (let i = 0; i < 3; i++) f.plate(cream, f.m + s * (5.39 + i * 0.158), 42.589, 0.372, 0.083, 20.691)
  }
  siteWall(o, wall(g, a(-227.49, 547.52), a(-218.33, 547.52), 0), 3, true)
  shelf(f, pearl, f.m, 9.952, 36.287, 0.617, 0.974)
  for (let i = 0; i < 3; i++) {
    const t = f.m + 2.947 * (i - 1)
    f.plate(iron, t, 34.264, 0.308, 2.664, 3.457)
    windows(f, 0x334044, t, 2.173, 32.63, 35.974, 0.354, 2, 1, i * 7 + 1)
    for (const s of [-1, 1]) {
      f.plate(0x795f42, t + s * 1.214, 34.414, 0.39, 0.142, 3.716)
      if (near) f.box(warm, t + 0.168 * s, 33.739, 0.462, 0.039, 0.626, 0.085)
    }
  }
  for (let j = 0; j < 3; j++)
    shelf(f, j === 1 ? tan : pearl, f.m, f.length + 0.213, 52.57 + 0.191 * j, 0.173, 0.294 + j * 0.093)
  for (let j = 0; j < 11; j++) f.plate(sand, 1.78 + j * 0.916, 50.972, 0.142, 0.258, 2.885)
  for (const s of [-1, 1]) {
    const x = f.m + s * 4.693
    f.box(iron, x, 34.739, 0.499, 0.445, 1.356, 0.452)
    f.box(cream, x, 34.722, 0.531, 0.352, 1.117, 0.444)
    if (light && near) f.plate(0xffdfad, x, 34.725, 0.759, 0.288, 0.94, light)
  }
  const base = (v: number, h: number) => {
    const d = v - 546.69
    g.box(sand, ...at(-223.02, v - d / 2, h - 0.725), 10.08, 1.45, d, -0.306)
    if (near) g.box(cream, ...at(-223.02, v - 0.069, h), 10.08, 0.046, 0.138, -0.306)
  }
  for (let i = 0; i < 7; i++) base(550.478 - (1.721 * i) / 6, 31.61 + (0.994 * i) / 6)
  g.cap(q[4][0], 53.22, slate)
  g.box(sand, ...at(-222.93, 547.14, 50.94), 12.7, 4.56, 0.625, -0.306)
  for (const j of [0, 2, 3]) {
    const s = face(g, q[4][0], j)
    stone(s, sand, 48.88, 53.22)
  }
  mechanical(o, q[5])
}
function court(o: Pass, q: Plates) {
  if (o.displayOnly) return
  const { g, ground } = o
  for (let i = 0; i < 4; i++) {
    const [p, , Y] = q[i]
    g.cap(p, Y, slate)
    for (let j = 0; j < p.length; j++) {
      const f = face(g, p, j)
      const shared = q.find(([r]) => {
        const k = r.indexOf(p[(j + 1) % p.length])
        return k >= 0 && r[(k + 1) % r.length] === p[j]
      })
      if (shared && shared[2] >= Y) continue
      stone(f, pearl, shared ? shared[2] : 28.241, Y)
      shelf(f, cream, f.m, f.length, Y - 0.35, 0.258, 0.219)
      if (shared || f.length < 4) continue
      if (i === 0) {
        if (j === 1 || j === 6) {
          siteWall(o, f, 5, true)
        } else if (f.length > 9) siteWall(o, f, Math.round(f.length / 3.59), false)
      } else if (i === 2)
        windows(f, glass, f.m, f.length - 0.984, 33.11, 35.188, 0.07, Math.ceil(f.length / 2.33))
    }
  }
  probateFront(o, q)
  for (const [u, U] of [
    [-264.26, -247.81],
    [-197.91, -180.79],
    [-247.81, -197.91],
  ]) {
    const v = u === -247.81 ? 546.44 : 516.38
    const n = Math.ceil((U - u) / 2.27),
      m = Math.ceil((552.32 - v) / 2.32)
    const xy = (i: number, j: number) => {
      const x = u + ((U - u) * i) / n,
        z = v + ((552.32 - v) * j) / m
      return at(x, z, ground(...a(x, z)) + 0.082)
    }
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        const x = u + ((U - u) * (i + 0.5)) / n,
          z = v + ((552.32 - v) * (j + 0.5)) / m
        const stone = z > 551.23 || x < -263 || x > -182 || (x > -228.17 && x < -217.69) || z < 518
        g.quad(
          xy(i, j),
          xy(i, j + 1),
          xy(i + 1, j + 1),
          xy(i + 1, j),
          stone ? 0xc7bcaa : (i + j) % 2 ? 0x73844a : 0x728248
        )
      }
  }
}
function ninth(o: Pass, q: Plates) {
  const { g, b, near } = o
  const [[low, , Y], [high, , H]] = q
  for (const j of [0, 1]) {
    const f = face(g, low, j)
    shop(o, f, f.m, f.length, 37.513, 7, 13 + j)
  }
  if (o.displayOnly) return
  g.cap(low, Y, slate)
  g.cap(high, H, steel)
  for (let j = 0; j < 3; j++) {
    const f = face(g, low, j)
    stone(f, 0xa98768, 30.119, Y, true)
    belts(f, 9, 37.91, 42.08, 1, near, false, true)
    shelf(f, sand, f.m, f.length, 37.614, 0.297, 0.205)
    shelf(f, pearl, f.m, f.length, Y - 0.291, 0.291, 0.312)
  }
  for (const j of [2, 3, 4]) {
    const f = face(g, high, j)
    const h = j === 3 ? Y : 29.56
    stone(f, 0xad8d6d, h, H, true)
    if (j !== 3) belts(f, 5, 33.136, H - 0.41, 8, near, false, true)
    else belts(f, 10, Y + 0.144, H - 0.428, 5, near, false, true)
    shelf(f, sand, f.m, f.length, H - 0.314, 0.314, 0.286)
  }
  for (const j of [0, 1, 5, 6, 7]) parking(face(g, high, j), 30.601, H, 9, near, 0xbab5a8)
  const f = face(g, b.p, 7)
  opening(o, f, 18.273, 7.941)
  opening(o, f, 6.283, 7.888)
  for (const p of q.slice(2)) mechanical(o, p)
}
function render(o: Pass) {
  const q = lavacaEighthPlates(o.b)
  switch (o.b.id) {
    case administration:
      office(o, q)
      break
    case brown:
      lofts(o, q)
      break
    case probate:
      court(o, q)
      break
    case travis:
      ninth(o, q)
      break
  }
}
export function lavacaEighthExterior(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  lighting?: Batch
) {
  const first = g.uv.length
  render({ b, g, ground, near, light: lighting })
  probeWindows(g, first, probe)
}
export function lavacaEighthDisplays(b: Building, g: Batch, ground: Ground) {
  render({ b, g, ground, near: true, displayOnly: true })
}
