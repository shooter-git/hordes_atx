import type { PlaneGeometry } from 'three'
import type { Building, Point } from './world'
import type { Batch, V } from './mesh'
import { avenue as a, inAvenue } from './avenuePlan'
import { gradePatch } from './squareTerrain'
import { wall, type Face } from './frontage'
import { probeWindows, windowBand } from './windowGrid'
import {
  at,
  face,
  pier,
  shelf,
  windows,
  stone,
  arch,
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
import {
  lavacaSixthPlates,
  bank,
  post,
  sixTower,
  offices,
  roof,
  tip,
  flowerbeds,
  lawns,
  seats,
  sixthWalk,
  yardY,
} from './lavacaSixthPlan'

const patches = [
  [-490, 560, -410, 650],
  [-520, 700, -470, 750],
]
export function refineSixth(x: number, z: number) {
  return patches.some(([l, t, r, b]) => x + 30 > l && x <= r && z + 30 > t && z <= b)
}
export function sixthTerrain(g: PlaneGeometry, coarse: ArrayLike<number>, ground: Ground) {
  for (const box of patches)
    coarse = gradePatch(g, coarse, box, (x, z, dem) => {
      const [u, v] = inAvenue(x, z)
      const lift =
        v < 780
          ? Math.min((u + 270) / 2, (-215 - u) / 2, (v - 682) / 2, (735 - v) / 2)
          : Math.min((u + 271) / 2, (-239 - u) / 2, (v - 823) / 2, (849 - v) / 2)
      const t = Math.min(1, Math.max(0, lift))
      return dem + t * Math.min(0, ground(x, z) - 0.286 - dem)
    })
  return coarse
}
function fill(o: Pass, u: number, v: number, U: number, V: number, c: number, step: number) {
  const { g, ground } = o
  const n = Math.ceil((U - u) / step),
    m = Math.ceil((V - v) / step),
    start = g.pos.length / 3
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const [x, z] = a(u + ((U - u) * i) / n, v + ((V - v) * j) / m)
      g.vertex(x, sixthWalk(x, z, ground(x, z) + 0.112), z, c)
      if (i && j) {
        const k = start + j * (n + 1) + i,
          l = k - n - 2
        g.idx.push(l, k - 1, k, l, k, l + 1)
      }
    }
}
function gardenCap(o: Pass, uv: number[][], c: number, h: number) {
  const { g, ground } = o,
    p = uv.map(([u, v]) => a(u, v))
  const first = g.pos.length
  g.cap(p, 0, c)
  function top([x, z]: Point) {
    return sixthWalk(x, z, ground(x, z) + 0.121) + h
  }
  for (let i = 0; i < p.length; i++) g.pos[first + 3 * i + 1] = top(p[i])
  for (let j = 0; j < p.length; j++) {
    const q = p[(j + 1) % p.length],
      r = p[j],
      f = face(g, p, j),
      Y = top(r),
      Z = top(q)
    g.quad(
      f.at(0, Y, 0),
      f.at(f.length, Z, 0),
      f.at(f.length, Z - 0.945, 0),
      f.at(0, Y - 0.945, 0),
      pearl
    )
    if (h > 0.14) {
      g.quad(
        f.at(0, Y + 0.069, 0.084),
        f.at(f.length, Z + 0.069, 0.084),
        f.at(f.length, Z + 0.069, -0.084),
        f.at(0, Y + 0.069, -0.084),
        cream
      )
      g.quad(
        f.at(0, Y + 0.069, 0.084),
        f.at(f.length, Z + 0.069, 0.084),
        f.at(f.length, Z - 0.053, 0.084),
        f.at(0, Y - 0.053, 0.084),
        sand
      )
    }
  }
}
function steps(
  o: Pass,
  u: number,
  v: number,
  U: number,
  V: number,
  width: number,
  count: number,
  rail = true
) {
  const f = wall(o.g, a(u, v), a(U, V), 0),
    l = -width / 2,
    r = -l,
    L = f.length
  for (let i = 0; i < count; i++) {
    const s = (i * L) / count,
      t = ((i + 1) * L) / count
    const b = yardY(u + ((U - u) * (i + 0.5)) / count, v + ((V - v) * (i + 0.5)) / count) + 0.134
    o.g.quad(f.at(s, b, l), f.at(s, b, r), f.at(t, b, r), f.at(t, b, l), pearl)
    o.g.quad(f.at(t, b, l), f.at(t, b, r), f.at(t, b - 0.227, r), f.at(t, b - 0.227, l), tan)
  }
  if (rail) {
    for (let j = 0; j <= 3; j++) {
      const s = j / 3
      f.box(steel, s * L, yardY(u + (U - u) * s, v + (V - v) * s) + 0.524, l, 0.049, 1.048, 0.046)
    }
    const h = yardY(u, v) + 1.035,
      H = yardY(U, V) + 1.035
    f.box(steel, L / 2, (h + H) / 2, l, Math.hypot(L, H - h), 0.066, 0.064, 0, Math.atan2(H - h, L))
  }
}
function garden(o: Pass) {
  const { g, near } = o
  fill(o, -266.66, 685.25, -218.61, 732.91, 0xb6b2ab, near ? 1.45 : 2.21)
  for (const r of lawns) gardenCap(o, r, 0x78934b, 0.118)
  for (const [i, r] of flowerbeds.entries())
    gardenCap(o, r, i === 2 ? 0x3a7277 : 0x506034, i === 2 ? 0.217 : 0.48)
  steps(o, -240.17, 687.32, -240.22, 692.98, 2.26, 5)
  steps(o, -236.22, 708.32, -235.18, 711.77, 2.097, 6)
  steps(o, -234.28, 714.78, -232.82, 719.65, 2.031, 10)
  steps(o, -258.49, 706.88, -258.33, 708.91, 2.43, 6, false)
  for (const [u, v] of seats) {
    const y = yardY(u, v)
    for (const k of [-1, 1]) g.box(steel, ...at(u + k * 0.766, v, y + 0.21), 0.098, 0.486, 0.462, -0.306)
    for (let i = 0; i < 4; i++)
      g.box(0x845c42, ...at(u, v - 0.213 + i * 0.142, y + 0.437), 2.15, 0.082, 0.132, -0.306)
  }
  if (!near) return
  for (const [u, v] of [
    [-249.7, 725],
    [-249.8, 722.8],
    [-250.9, 722.2],
    [-251.5, 720.5],
    [-250, 721.1],
    [-248.9, 721.9],
    [-248.5, 723.4],
    [-248.5, 720.9],
    [-248, 724.6],
    [-251, 724.4],
  ]) {
    const y = yardY(u, v),
      h = 0.32 + Math.sin(u * 2.4) * 0.188
    g.cyl(0xa1c1c0, ...at(u, v, y + 0.231 + h / 2), 0.023, h, 0, 0, 5)
    g.oval(0x93aeaf, ...at(u, v, y + 0.263), 0.272, 0.074, 0.281, 0, 0, 0, true)
  }
  for (const [x, z, X, Z] of [
    [-265.1, 696, -264.2, 725],
    [-264.2, 725, -253.51, 724.6],
    [-245.87, 722.81, -234.74, 723.84],
  ]) {
    const n = Math.ceil(Math.hypot(X - x, Z - z) / 0.921)
    for (let i = 0; i < n; i++) {
      const u = x + ((X - x) * i) / n,
        v = z + ((Z - z) * i) / n
      g.oval(
        i % 2 ? 0x4d6735 : 0x627b42,
        ...at(u, v, yardY(u, v) + 0.654),
        0.62,
        0.421,
        0.758,
        0.21,
        i,
        0.109,
        true
      )
    }
  }
}
function bankSite(o: Pass, q: Plates) {
  const { g, near, b } = o
  const [tower, wing, garage, west, drive, span] = q
  const front = face(g, tower[0], tower[0].length - 1)
  shop(o, front, front.m, front.length, 26.55, 8, 3)
  const low = face(g, b.p, 45)
  shop(o, low, low.m, low.length, 26.41, 5, 11)
  const w = face(g, west[0], west[0].length - 2)
  shop(o, w, w.m, w.length, 22.95, 6, 23)
  if (o.displayOnly) return
  for (const [k, [p, , Y]] of [tower, wing, garage, west, drive].entries()) {
    g.cap(p, Y, k === 2 ? 0x85847c : slate)
    for (let j = 0; j < p.length; j++) {
      const f = face(g, p, j)
      if (k === 0) {
        stone(f, 0x664a41, 15.7, 26.71)
        curtain(f, 26.71, Y, 20, near, 0x514448, 0x866051, j * 21, 1.344)
        shelf(f, 0x795b4f, f.m, f.length, 26.46, 0.62, 0.716)
        if (f.length > 5 && near)
          for (let i = 0; i < 6; i++)
            pier(f, 0x9b7b67, (f.length * (i + 0.5)) / 6, 0.128, 26.96, Y, 0.089)
      } else if (k === 1) {
        stone(f, 0x705248, 16.38, 26.502)
        curtain(f, 26.502, Y, 1, near, 0x4a3a36, 0x866051, 67)
      } else if (k === 2) {
        const y = level(f, f.m, o.ground) - 0.53
        parking(f, y, Y, 7, near, 0xb4aaa0)
        f.plate(iron, f.m, y - 0.925, 0.039, f.length, 1.871)
      } else if (k === 3) {
        parking(f, 16.74, 38.75, 7, near)
        curtain(f, 38.75, Y, 4, near, 0x425267, 0xd7dbd8, 37, 1.566)
        for (let i = 0; i < 4; i++) f.plate(0xd4d6d7, f.m, 39.636 + i * 4.752, 0.141, f.length, 1.162)
      } else stone(f, steel, 14.745, Y, true)
    }
  }
  const [p, h, H] = span
  g.cap(p, H, slate)
  g.cap(p, h!, steel)
  for (let j = 0; j < p.length; j++) {
    const f = face(g, p, j)
    curtain(f, h!, H, 1, near, 0x404e55, 0xb9b6aa, 71)
    f.plate(silver, f.m, H - 0.189, 0.146, f.length, 0.373)
  }
  const south = face(g, b.p, 35)
  for (const x of [42.1, 70.8]) opening(o, south, x, 6.1)
  opening(o, face(g, b.p, 37), 28.29, 7.2)
  const side = face(g, drive[0], 0)
  opening(o, side, 5.232, 8.251)
  fill(o, -267.34, 828.68, -245.38, 843.54, 0x857e77, 1.44)
  for (const p of q.slice(6)) mechanical(o, p)
}

function frontSteps(g: Batch, f: Face, near: boolean) {
  const y = 22.16
  for (const [v, h] of [
    [770.36, 21.36],
    [770.03, 21.527],
    [769.69, 21.696],
    [769.35, 21.857],
    [769.05, 21.942],
    [768, 22.081],
    [767.67, 22.217],
  ]) {
    const d = v - 766.34
    g.box(sand, ...at(-241.99, v - d / 2, h - 0.37), 21.22, 0.74, d, -0.306)
    if (near) g.box(cream, ...at(-241.99, v - 0.11, h + 0.014), 21.22, 0.036, 0.22, -0.306)
  }
  for (let i = 0; i < 6; i++) {
    const t = f.m + 3.916 * (i - 2.5)
    f.box(cream, t, y + 0.31, 1.023, 1.143, 0.62, 1.141)
    const cylinder = (c: number, h: number, r: number, H: number) =>
      g.cyl(c, ...f.at(t, h, 1.023), r, H, 0, 0, near ? 14 : 8)
    cylinder(pearl, 27.982, 0.408, 10.34)
    cylinder(sand, 22.877, 0.572, 0.235)
    cylinder(cream, 33.152, 0.616, 0.28)
    f.box(cream, t, 33.36, 1.023, 1.36, 0.255, 1.36)
    if (near) {
      for (let k = 0; k < 6; k++) cylinder(sand, 23.553 + k * 1.62, 0.413, 0.036)
      for (const s of [-1, 1]) {
        g.cyl(cream, ...f.at(t + s * 0.539, 33.101, 1.461), 0.19, 0.311, Math.PI / 2, 0, 9)
        g.cyl(sand, ...f.at(t + s * 0.539, 33.101, 1.627), 0.093, 0.044, Math.PI / 2, 0, 9)
      }
    }
  }
  for (let i = 0; i < 5; i++) {
    const x = f.m + (i - 2) * 3.916
    windows(f, glass, x, 2.663, 22.18, 26.18, 0.12, 3, 1, 89 + i)
    arch(f, x, 26.18, 1.33, 1.38, 0.209, 0.173, sand)
    f.plate(pearl, x, 27.577, 0.213, 0.347, 0.687)
    windows(f, glass, x, 2.479, 29, 32.148, 0.091, 3, 1, 11 + i)
    shelf(f, cream, x, 2.961, 28.815, 0.204, 0.41)
    if (near) {
      f.plate(iron, x, 29.926, 0.41, 2.883, 0.058)
      for (let j = 0; j < 7; j++) f.plate(steel, x + 0.452 * (j - 3), 29.389, 0.377, 0.034, 0.985)
      for (let k = 0; k < 5; k++) {
        const angle = (Math.PI * (k + 1)) / 6
        f.box(
          silver,
          x + 0.65 * Math.cos(angle),
          26.18 + 0.65 * Math.sin(angle),
          0.208,
          1.308,
          0.045,
          0.041,
          0,
          angle
        )
      }
    }
  }
  shelf(f, pearl, f.m, f.length, 33.474, 1.617, 1.716)
  shelf(f, cream, f.m, f.length + 0.183, 35.127, 0.329, 1.973)
  shelf(f, sand, f.m, f.length + 0.107, 35.473, 0.441, 1.63)
  if (near)
    for (let i = 0; i < 57; i++)
      f.box(cream, 0.324 + (i * (f.length - 0.648)) / 56, 35.012, 1.818, 0.199, 0.222, 0.295)
}
function historic(o: Pass, q: Plates) {
  if (o.displayOnly) return
  const { g, near, b } = o,
    p = b.p
  for (const [i, [r, , Y]] of q.entries()) {
    g.cap(r, Y, slate)
    if (i >= 3) continue
    for (let j = 0; j < r.length; j++) {
      const f = face(g, r, j)
      stone(f, pearl, 19.89, Y)
      shelf(f, cream, f.m, f.length, Y - 0.363, 0.363, 0.397)
      if (f.length < 3.7) continue
      if (i === 1) continue
      const n = Math.max(1, Math.round(f.length / 3.98))
      for (let k = 0; k < n; k++) {
        const t = ((k + 0.5) * f.length) / n
        windows(f, glass, t, 1.648, 23.16, 27.31, 0.059, 2, 1, k + 18)
        shelf(f, sand, t, 1.86, 22.96, 0.202, 0.219)
        if (near) {
          f.plate(iron, t, 25.13, 0.106, 1.649, 0.084)
          f.plate(steel, t, 25.13, 0.112, 0.059, 4.22)
        }
      }
    }
  }
  const front = face(g, p, 5)
  stone(wall(g, a(-257.87, 752.66), a(-257.87, 766.49), 0), sand, 33.19, 35.91)
  stone(wall(g, a(-225.99, 766.49), a(-225.99, 752.66), 0), sand, 33.19, 35.91)
  stone(wall(g, a(-225.99, 752.66), a(-257.87, 752.66), 0), sand, 33.19, 35.91)
  frontSteps(g, front, near)
  for (const x of [2.134, front.length - 2.134]) {
    for (const h of [23, 29]) windows(front, glass, x, 1.524, h, h + 2.825, 0.058, 2)
    shelf(front, cream, x, 2.125, 26, 0.19, 0.243)
  }
  const rear = face(g, q[1][0], q[1][0].length - 1)
  windows(rear, glass, rear.m, 21.68, 23.303, 28.322, 0.116, 12)
  arch(rear, rear.m, 28.322, 10.84, 1.79, 0.412, 0.128, sand, 21)
  for (let k = 0; k <= 12; k++) {
    const t = k / 6 - 1,
      h = 28.322 + 1.79 * Math.sqrt(1 - t * t)
    rear.plate(iron, rear.m + 10.84 * t, (23.28 + h) / 2, 0.173, 0.136, h - 23.28)
  }
  for (const x of [2.426, rear.length - 2.426]) windows(rear, glass, x, 2.379, 24.32, 29.21, 0.096, 2)
  const [r, y, Y] = q[4]
  for (let j = 0; j < 4; j++) stone(face(g, r, j), sand, y!, Y)
}
function prism(o: Pass, q: Plates) {
  const { g, near, b } = o,
    p = b.p
  const f = face(g, p, 6)
  shop(o, f, f.m, f.length, 32.712, 7, 31)
  const north = face(g, p, 12)
  shop(o, north, north.m, north.length, 33.728, 4, 17)
  const park = face(g, p, 3)
  shop(o, park, park.m, park.length, 33.581, 4, 77)
  if (o.displayOnly) return
  const foot = q[0][0]
  g.cap(foot, offices, slate)
  for (let j = 0; j < foot.length; j++) {
    const r = face(g, foot, j)
    stone(r, steel, 19.24, 33.94)
    if (j === 6 || j === 8 || j === 0 || j === 5 || j === 4)
      windows(r, glass, r.m, r.length, 21.194, 33.918, 0.048, Math.ceil(r.length / 1.81), 1, j * 28)
    parking(r, 33.94, offices, 12, near, 0x738592)
    const n = Math.ceil(r.length / 1.69)
    for (let k = 0; k < n; k++) {
      const x = ((k + 0.5) * r.length) / n
      r.plate(k % 3 ? 0x395264 : 0x4b6573, x, 55.89, 0.273, 0.795, 43.71)
      if (near) r.plate(silver, x + 0.358, 55.89, 0.312, 0.059, 43.71)
    }
  }
  for (const v of [708.89, 722.21]) opening(o, face(g, p, 9), 730.94 - v, 8.441)
  opening(o, face(g, p, 14), 7.47, 7.237)
  for (const x of [3.711, 11.452, 19.193, 26.934, 34.675])
    g.cyl(pearl, ...f.at(x, 27.303, 0.762), 0.487, 12.845, 0, 0, near ? 13 : 8)
  shelf(f, steel, f.m, f.length, 32.8, 1.125, 2.327, warm)
  if (near) {
    for (let i = 0; i < 7; i++) f.box(tan, f.m, 32.777, 0.274 + i * 0.307, f.length, 0.053, 0.052)
    const [x, , z] = f.at(13.12, 0, 0.581)
    g.cyl(glass, x, 22.767, z, 1.488, 3.235, 0, 0, 16)
    g.cyl(silver, x, 24.394, z, 1.59, 0.173, 0, 0, 16)
  }
  const [awning, h, H] = q[1]
  g.cap(awning, H, silver)
  g.cap(awning, h!, warm)
  for (let j = 0; j < awning.length; j++) stone(face(g, awning, j), steel, h!, H)
  upper(o, q[2][0])
  garden(o)
}
function upper(o: Pass, p: Point[]) {
  const { g, near, light } = o
  // The west curtain pulls in towards the courtyard. Carry the sloping
  // mullions through the upper edge and fold the screen above the plant.
  const top = [
    a(-229.45, 687.92),
    a(-229.87, 704.58),
    a(-215.55, 765.91),
    a(-181.27, 765.36),
    a(-181.11, 687.67),
  ]
  const peaks = [roof + 16.81, roof + 14.12, roof + 3.42, roof + 10.94, tip]
  g.cap(top, roof, slate)
  for (let j = 0; j < p.length; j++) {
    const k = (j + 1) % p.length,
      length = Math.hypot(p[j][0] - p[k][0], p[j][1] - p[k][1]),
      n = Math.ceil(length / 1.54)
    const pos = (w: number, h: number, d = 0): V => {
      const t = Math.min(1, (h - offices) / (roof - offices))
      const x = p[j][0] * (1 - w) + p[k][0] * w,
        z = p[j][1] * (1 - w) + p[k][1] * w
      const X = top[j][0] * (1 - w) + top[k][0] * w,
        Z = top[j][1] * (1 - w) + top[k][1] * w
      return [
        x + (X - x) * t - (d * (p[k][1] - p[j][1])) / length,
        h,
        z + (Z - z) * t + (d * (p[k][0] - p[j][0])) / length,
      ]
    }
    g.quad(pos(0, offices), pos(1, offices), pos(1, roof), pos(0, roof), 0x456981)
    windowBand(g, n, 0, 29 * j)
    const uv = g.uv
    uv[uv.length - 1] = uv[uv.length - 3] = 21
    for (let i = 0; i < 21; i++) {
      const y = offices + ((roof - offices) * i) / 21
      g.quad(
        pos(0, y, 0.047),
        pos(1, y, 0.047),
        pos(1, y + 0.688, 0.047),
        pos(0, y + 0.688, 0.047),
        0x3a586d
      )
    }
    for (let i = 0; i < n; i++) {
      const x = i / n,
        X = (i + 1) / n,
        Y = peaks[j] + x * (peaks[k] - peaks[j]),
        Z = peaks[j] + X * (peaks[k] - peaks[j])
      g.quad(pos(x, roof), pos(X, roof), pos(X, Z), pos(x, Y), i % 3 ? 0x446173 : 0x507087)
      if (near || i % 4 === 0) {
        const l = x + 0.104 / length
        g.quad(
          pos(x, offices, 0.091),
          pos(l, offices, 0.091),
          pos(l, roof, 0.091),
          pos(x, roof, 0.091),
          silver
        )
        g.quad(pos(x, roof, 0.091), pos(l, roof, 0.091), pos(l, Y, 0.091), pos(x, Y, 0.091), silver)
      }
    }
    const Y = peaks[j],
      Z = peaks[k]
    g.quad(pos(0, Y - 0.236, 0.092), pos(1, Z - 0.236, 0.092), pos(1, Z, 0.092), pos(0, Y, 0.092), silver)
    if (light && near)
      light.quad(
        pos(0, Y - 0.142, 0.119),
        pos(1, Z - 0.142, 0.119),
        pos(1, Z - 0.043, 0.119),
        pos(0, Y - 0.043, 0.119),
        0xb1d4e7
      )
  }
}
function paint(o: Pass) {
  const q = lavacaSixthPlates(o.b)
  switch (o.b.id) {
    case bank:
      bankSite(o, q)
      break
    case post:
      historic(o, q)
      break
    case sixTower:
      prism(o, q)
      break
  }
}
export function lavacaSixthExterior(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  lighting?: Batch
) {
  const start = g.uv.length
  paint({ b, g, ground, near, light: lighting })
  probeWindows(g, start, probe)
}
export function lavacaSixthDisplays(b: Building, g: Batch, ground: Ground) {
  paint({ b, g, ground, near: true, displayOnly: true })
}
