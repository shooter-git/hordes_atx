import type { Building } from './world'
import type { Batch } from './mesh'
import { avenue as a } from './avenuePlan'
import type { Face } from './frontage'
import { probeWindows } from './windowGrid'
import { plaza, hotel, hobby, guadalupeMidPlates } from './guadalupeMidPlan'
import {
  at,
  face,
  pier,
  shelf,
  windows,
  stone,
  shop,
  curtain,
  mechanical,
  opening,
  parking,
  cream,
  pearl,
  silver,
  steel,
  slate,
  iron,
  glass,
  sand,
  type Ground,
  type Pass,
  type Plates,
} from './lavacaDetails'
function paving(o: Pass, u: number, v: number, U: number, V: number, c: number, dy = 0.079) {
  const n = Math.ceil((U - u) / (o.near ? 2.25 : 4.96)),
    m = Math.ceil((V - v) / (o.near ? 2.34 : 4.8))
  function p(i: number, j: number) {
    const x = u + ((U - u) * i) / n,
      z = v + ((V - v) * j) / m
    return at(x, z, o.ground(...a(x, z)) + dy)
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) o.g.quad(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), c)
}

function railing(f: Face, x: number, w: number, y: number, near: boolean, balustrade: number) {
  if (!near) {
    f.plate(silver, x, y + 0.184, 0.671, w, 0.271)
    return
  }
  shelf(f, pearl, x, w, y, 0.266, 0.783, slate)
  f.plate(balustrade, x, y + 0.754, 0.719, w, 0.959)
  f.plate(silver, x, y + 1.234, 0.75, w, 0.058)
  for (const s of [-1, 0, 1]) f.plate(iron, x + (s * (w - 0.091)) / 2, y + 0.754, 0.749, 0.067, 0.933)
}
function hanover(o: Pass, q: Plates) {
  const { g, near } = o,
    [p, , H] = q[2],
    [tower, , Y] = q[8]
  for (const j of [2, 3]) {
    const f = face(g, p, j)
    shop(o, f, f.m, f.length, 22.84, 7, 21 + j)
  }
  if (o.displayOnly) return
  g.cap(p, H, slate)
  for (let j = 0; j < 4; j++) {
    const f = face(g, p, j)
    stone(f, 0x4d4d50, 14.17, 23.14)
    parking(f, 23.14, H, 9, near, 0x565c60)
    const n = Math.ceil(f.length / 1.27)
    for (let i = 0; i < n; i++) {
      const x = (f.length * (i + 0.5)) / n
      f.plate(i % 7 ? 0x888e8c : 0xb0b6af, x, 37.804, 0.28, 0.569, 29.1)
      if (near) f.plate(steel, x - 0.248, 37.804, 0.308, 0.111, 29.1)
    }
    shelf(f, silver, f.m, f.length, H - 0.615, 0.615, 0.484)
    shelf(f, 0x695543, f.m, f.length, 22.706, 0.439, 1.052, 0xba9568)
  }
  g.cap(tower, Y, steel)
  for (let j = 0; j < 4; j++) {
    const f = face(g, tower, j)
    curtain(f, H, Y, 33, near, 0x466781, 0x526777, j)
    for (const s of [-1, 1]) {
      const t = f.m + s * (f.m - 5.5)
      for (let i = 0; i < 33; i++) railing(f, t, 7.89, H + (i * (Y - H)) / 33, near, 0x476781)
      pier(f, pearl, t + s * 4.14, 0.71, H, Y, 0.844)
      pier(f, silver, t - s * 4.61, 0.53, H, Y, 0.657)
    }
    if (near)
      for (let i = 0; i < 33; i++)
        f.plate(0xc0cccd, f.m, H + 0.204 + (i * (Y - H)) / 33, 0.116, f.length, 0.189)
  }
  mechanical(o, q[9], 0x596d79)
  for (let j = 0; j < 4; j++) {
    const f = face(g, q[9][0], j)
    shelf(f, pearl, f.m, f.length + 0.811, 173.41, 0.71, 1.527)
  }
}
function fifth(o: Pass, q: Plates) {
  hanover(o, q)
  const { g, near } = o,
    [[lofts, , H], [bars, , h]] = q
  const north = face(g, lofts, 11),
    row = face(g, bars, 3)
  shop(o, north, north.m, north.length, 22.71, 4, 19)
  shop(o, row, row.m, row.length, 22.68, 4, 4)
  if (o.displayOnly) return
  g.cap(lofts, H, slate)
  for (let j = 0; j < lofts.length; j++) {
    const f = face(g, lofts, j)
    stone(f, 0x9d654a, 13.906, 23.62, true)
    stone(f, 0xd4c1a6, 23.62, H)
    if (j === 3 || j === 9 || j === 11 || j === 10) {
      const n = Math.ceil(f.length / 4.49)
      windows(f, glass, f.m, f.length - 0.74, 23.62, H - 0.975, 0.054, n * 2, 10, j)
      for (let i = 0; i < 10; i++) {
        const t = 23.62 + (i * (H - 24.595)) / 10
        f.plate(0xb39c82, f.m, t + 0.321, 0.099, f.length, 0.614)
        if (j === 3 || j === 11)
          for (const s of [-1, 1]) railing(f, f.m + s * f.length * 0.303, 3.566, t, near, 0x494e4a)
      }
      for (let k = 0; k < n; k++) pier(f, pearl, ((k + 0.5) * f.length) / n, 0.531, 23.62, H, 0.334)
    }
    shelf(f, cream, f.m, f.length, H - 0.398, 0.398, 0.237)
  }
  for (const p of q.slice(3, 8)) mechanical(o, p)
  g.cap(bars, h, steel)
  for (let j = 0; j < 4; j++) stone(face(g, bars, j), j === 3 ? 0x403732 : 0x865948, 14.61, h, true)
  for (let k = 0; k < 2; k++) {
    const w = row.length / 2,
      x = (k + 0.5) * w
    shelf(row, k ? iron : 0x495251, x, w - 0.283, 20.965, 0.511, k ? 0.681 : 0.387)
    fHeader(row, x, w - 0.129, h)
    const n = near ? 17 : 7
    for (let i = 0; i < n; i++)
      row.plate(0x927664, x + (i / (n - 1) - 0.5) * (w - 0.452), 22.17, 0.168, 0.064, 1.21)
  }
}
function fHeader(f: Face, x: number, w: number, y: number) {
  shelf(f, 0x302f2d, x, w, y - 0.402, 0.389, 0.209)
  f.plate(0xb39b7b, x, y - 0.249, 0.236, w, 0.055)
}
function lodging(o: Pass, q: Plates) {
  const { g, near } = o,
    [[p, , H], [rooms, , Y]] = q
  const front = face(g, p, 3),
    east = face(g, p, 4),
    west = face(g, p, 2)
  shop(o, front, 31.04, 60.51, 20.22, 10, 3)
  shop(o, front, 80.36, 7.49, 20.22, 2, 4)
  shop(o, east, 10.44, 20.47, 20.22, 4, 9)
  shop(o, west, 21.64, 21.18, 20.22, 4, 8)
  if (o.displayOnly) return
  g.cap(p, H, 0xb6aa93)
  for (let j = 0; j < p.length; j++) {
    const f = face(g, p, j),
      n = Math.max(1, Math.round(f.length / 4.91))
    stone(f, 0x83624e, 12.32, H, true)
    shelf(f, sand, f.m, f.length, 20.61, 0.511, 0.422)
    shelf(f, cream, f.m, f.length, H - 0.525, 0.46, 0.418)
    for (let k = 0; k < n; k++) {
      const x = (f.length * (k + 0.5)) / n
      windows(f, glass, x, f.length / n - 0.77, 21.34, H - 0.86, 0.082, 2, 5, j + k)
      for (let l = 1; l < 5; l++) f.plate(0x85563f, x, 21.28 + l * 3.56, 0.16, f.length / n, 0.84)
      pier(f, sand, x - f.length / (2 * n) + 0.187, 0.41, 13.48, H, 0.284)
      if (near) shelf(f, 0x553e33, x, f.length / n - 0.083, 20.027, 0.269, 0.29)
    }
  }
  opening(o, front, 73.98, 8.211)
  opening(o, west, 5.45, 7.4)
  opening(o, east, 26.13, 6.452)
  shelf(front, iron, 49.89, 15.12, 19.261, 0.561, 2.936, 0x986941)
  for (const t of [42.68, 57.12]) pier(front, 0x9c8569, t, 0.522, 14.64, 19.39, 0.578)
  g.cap(rooms, Y, 0xaa9d8b)
  for (let j = 0; j < rooms.length; j++) {
    const f = face(g, rooms, j)
    const n = Math.ceil(f.length / 4.02)
    stone(f, 0x955e49, H, Y, true)
    for (let k = 0; k < n; k++) {
      const x = ((k + 0.5) * f.length) / n,
        w = f.length / n - 0.785
      windows(f, glass, x, w, H + 0.371, Y - 0.921, 0.051, 2, 17, k + j)
      if (near) f.plate(silver, x, (Y + H) / 2, 0.066, 0.057, Y - H - 0.812)
    }
    for (let i = 0; i < 17; i++) {
      const y = H + (i * (Y - H)) / 17
      f.plate(0x96604b, f.m, y + 0.331, 0.109, f.length, 0.658)
      if (j === 0 || j === 1 || j === 5 || j === 6)
        for (const t of [0.19, 0.79]) railing(f, t * f.length, 4.12, y, near, 0x4d4845)
    }
    shelf(f, sand, f.m, f.length, Y - 0.512, 0.481, 0.452)
  }
  g.box(0x43838b, ...at(-332.21, 979.43, H + 0.081), 14.37, 0.162, 5.83, -0.306)
  g.box(0x497c84, ...at(-355.47, 976.42, Y + 0.082), 16.71, 0.166, 6.98, -0.306)
  for (const p of q.slice(2)) mechanical(o, p, 0xae8b72)
}
function former(o: Pass, q: Plates) {
  if (o.displayOnly) return
  const { g, near } = o
  for (let i = 0; i < q.length; i++) {
    const [p, y, Y] = q[i],
      h = y ?? 11.19
    g.cap(p, Y, slate)
    for (let j = 0; j < p.length; j++) {
      const f = face(g, p, j)
      stone(f, 0xbda78d, h, Y)
      if (f.length < 3.151) continue
      const n = Math.max(1, Math.round((Y - h) / 3.916))
      const cols = Math.ceil(f.length / 1.486)
      windows(f, 0x544b42, f.m, f.length - 0.841, h + 0.44, Y - 0.427, 0.072, cols, n, i + j)
      for (let k = 0; k < n; k++) {
        const z = h + (k * (Y - h)) / n
        f.plate(0xbfae97, f.m, z + 0.499, 0.096, f.length, 0.926)
        if (near && i !== 0) f.plate(0x836e5b, f.m, z + 0.996, 0.101, f.length, 0.061)
      }
      shelf(f, 0xd3bfa1, f.m, f.length, Y - 0.277, 0.277, 0.246)
      if (near)
        for (let k = 1; k < cols; k++)
          f.plate(0x312f2e, (k * f.length) / cols, (Y + h) / 2, 0.088, 0.053, Y - h - 0.742)
    }
  }
  // Leave the graded northwest triangular forecourt and both vehicular strips open.
  for (let k = 0; k < 18; k++) {
    const z = 1010.42 + k * 2.071,
      x = -362.16 + k * 2.001
    paving(o, -375.13, z, x, z + 2.071, 0xb4a795)
  }
}
function render(o: Pass) {
  const q = guadalupeMidPlates(o.b)
  if (o.b.id === plaza) fifth(o, q)
  if (o.b.id === hotel) lodging(o, q)
  if (o.b.id === hobby) former(o, q)
}
export function guadalupeMidExterior(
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
export function guadalupeMidDisplays(b: Building, g: Batch, ground: Ground) {
  render({ b, g, ground, near: true, displayOnly: true })
}
