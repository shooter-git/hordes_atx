import { type Batch, random } from './mesh'
import { avenue as a } from './avenuePlan'
import { wall, type Face } from './frontage'
import { at, face, stone, type Ground } from './lavacaDetails'
import { loungers, courtFence, poolOutline, rectangle, regencyPlates } from './regencyPlan'
import { flats, court } from './parkingPlan'
import type { Building, Point } from './world'
import type { Planting } from './trees'
const ivory = 0xded6c2,
  dark = 0x343533,
  sandstone = 0xd0b895,
  chalk = 0xe2dfd1,
  glazed = 0x39454b
type Context = { g: Batch; near: boolean; light?: Batch }
function block(g: Batch, c: number, u: number, v: number, y: number, w: number, d: number, h: number) {
  g.box(c, ...at(u, v, y), w, h, d, -0.306)
}
function roof(g: Batch, p: Point[], top: number, tone: number, y: number, brick = false) {
  g.cap(p, top, 0xb8b5aa)
  for (let i = 0; i < p.length; i++) {
    const f = face(g, p, i)
    stone(f, tone, y, top, brick)
    f.box(chalk, f.m, top - 0.034, 0.02, f.length + 0.052, 0.093, 0.16)
  }
}
function vent(g: Batch, u: number, v: number, y: number, w = 1.23, d = 1.2) {
  block(g, 0x78776e, u, v, y + 0.183, w, d, 0.385)
  block(g, 0xaca899, u, v, y + 0.414, w + 0.044, d + 0.044, 0.092)
  block(g, 0x34393b, u, v, y + 0.463, w * 0.8, d * 0.79, 0.025)
  for (let j = -2; j <= 2; j++) block(g, 0x727573, u, v + j * d * 0.123, y + 0.49, w * 0.81, 0.039, 0.033)
}
function balustrade(f: Face, l: number, r: number, y: number, d: number, close: boolean) {
  const n = Math.ceil((r - l) / (close ? 0.147 : 0.7))
  for (let i = 0; i <= n; i++)
    f.box(dark, l + ((r - l) * i) / n, y + 0.493, d, i % 9 === 0 ? 0.048 : 0.027, 1.006, 0.033)
  for (const h of [0.098, 1.004])
    f.box(dark, (r + l) / 2, y + h, d, r - l + 0.052, h < 0.5 ? 0.028 : 0.062, 0.057)
}
function sash(
  ctx: Context,
  f: Face,
  x: number,
  y: number,
  d: number,
  w: number,
  h: number,
  index: number
) {
  f.plate(0x262a29, x, y + h * 0.5, d, w + 0.151, h + 0.18)
  f.plate([glazed, 0x455258, 0x596061, 0x455159][index % 4], x, y + h * 0.5, d + 0.016, w, h)
  f.box(0xa29a8a, x, y - 0.061, d + 0.028, w + 0.19, 0.094, 0.107)
  if (!ctx.near) return
  if (index % 7 === 2 || index % 11 === 3) {
    const tone = index % 2 ? 0x76695b : 0x89847a
    f.plate(tone, x - w * 0.242, y + h * 0.5, d + 0.029, w * 0.448, h - 0.035)
    if (ctx.light) f.plate(0xffcf90, x + w * 0.244, y + h * 0.5, d + 0.04, w * 0.428, h - 0.04, ctx.light)
  } else f.plate(0x5b6b73, x, y + 0.756 * h, d + 0.025, w - 0.043, h * 0.43)
  f.box(0xcac6bc, x, y + h * 0.5, d + 0.052, 0.042, h + 0.085, 0.036)
  f.box(0xa49e90, x, y + 0.54 * h, d + 0.045, w + 0.082, 0.039, 0.051)
}
function balcony(ctx: Context, f: Face, l: number, r: number, y: number, depth: number) {
  const x = (l + r) / 2
  f.box(0x817a71, x, y - 0.116, depth / 2, r - l, 0.21, depth + 0.061)
  f.box(ivory, x, y - 0.103, depth, r - l + 0.02, 0.154, 0.084)
  balustrade(f, l + 0.03, r - 0.03, y, depth - 0.034, ctx.near)
  if (ctx.near)
    for (const t of [l + 0.045, r - 0.045]) {
      const k = Math.ceil(depth / 0.154)
      for (let i = 1; i < k; i++) f.box(dark, t, y + 0.5, (depth * i) / k, 0.029, 1, 0.029)
      f.box(dark, t, y + 1.008, depth * 0.5, 0.06, 0.049, depth)
    }
}
function wallFace(g: Batch, x: number, z: number, X: number, Z: number) {
  return wall(g, a(x, z), a(X, Z), 0)
}
function tower(b: Building, ctx: Context) {
  const { g, near } = ctx
  const [base, main, pent, lift] = regencyPlates(b)
  // The parking base extends four metres north beyond the apartments.
  g.cap(base[0], 27.55, 0x99988b)
  for (let j = 0; j < base[0].length; j++) {
    const f = face(g, base[0], j)
    f.box(0xaba494, f.m, 27.395, 0.006, f.length + 0.044, 0.31, 0.165)
    if (j < 8) stone(f, 0x847a6a, 19, 27.29)
  }
  // The west wall projects beyond the jamb, then steps back to the garage.
  stone(wallFace(g, -657.06, 330.9, -655.6, 330.897), 0x847a6a, 19, 27.29)
  stone(wallFace(g, -655.6, 330.897, -655.6, 330.23), 0x847a6a, 19, 27.29)
  // Open reinforced-concrete frame along W Tenth and Nueces.
  const south = wallFace(g, -655.6, 330.38, -613.13, 330.38)
  const east = wallFace(g, -613.13, 330.38, -613.13, 315.24)
  for (const [f, n] of [
    [south, 8],
    [east, 3],
  ] as const) {
    const pitch = f.length / n
    for (let i = 0; i <= n; i++) {
      const t = i * pitch
      if (f === east && (i === 1 || i === 2)) continue
      f.box(0xafa89b, t, 24.05, 0.002, 0.36, 6.98, 0.35)
    }
    for (const y of [21.46, 24.49, 27.52]) {
      if (f === south) f.box(0xb9b0a3, (f.length + 5.1) / 2, y - 0.168, 0, f.length - 5.1, 0.34, 0.32)
      else f.box(0xb9b0a3, f.m, y - 0.168, 0, f.length, 0.34, 0.32)
    }
    if (f === south) {
      for (const y of [21.46, 24.49]) balustrade(f, 5.31, f.length - 0.06, y, 0.09, near)
    } else balustrade(f, 0.14, f.length - 0.12, 24.49, 0.1, near)
  }
  // Red spandrel with paired stair lights divides the east brick wall.
  const body = rectangle(-655.37, 317.35, -613.3, 329.06)
  roof(g, body, 40.534, 0xe1c8a3, 27.47, true)
  for (const [i, n] of [
    [1, 7],
    [3, 7],
    [2, 2],
    [0, 2],
  ]) {
    const f = face(g, body, i)
    if (i === 2) f.box(0xa65843, 1.93, 34.016, 0.042, 2.12, 13.02, 0.098)
    for (let j = 0; j < 4; j++) {
      const y = 27.55 + 3.25 * j
      if (i === 2) {
        sash(ctx, f, 1.93, y + 1.304, 0.109, 1.87, 0.766, 6 + j * 2)
        sash(ctx, f, 9.4, y + 0.08, 0.039, 1.68, 2.18, 5 + j)
        balcony(ctx, f, 8.28, 10.76, y, 1.12)
      } else if (i === 0) {
        for (const x of [2.68, 8.52]) sash(ctx, f, x, y + 0.83, 0.044, 1.73, 1.43, 9 + j)
      } else {
        const pitch = f.length / n,
          depth = i === 1 ? 1.64 : 1.43
        for (let k = 0; k < n; k++) {
          const x = pitch * (k + 0.5),
            ix = k + j * n + i
          sash(ctx, f, x - 1.14, y + 0.086, 0.034, 1.98, 2.235, ix)
          sash(ctx, f, x + 1.38, y + 0.87, 0.034, 1.62, 1.441, ix + 6)
          if (near) f.box(0x3d3837, x + 0.239, y + 2.38, 0.081, 0.249, 0.182, 0.132)
        }
        balcony(ctx, f, 0.075, f.length - 0.07, y, depth)
        for (const t of [pitch * 2, pitch * 5])
          f.box(0x9e907e, t, y + 1.021, depth * 0.455, 0.113, 2.052, depth * 0.881)
      }
    }
  }
  for (const [p, y, Y] of [main, pent] as const) {
    g.cap(p, Y, 0xbab7af)
    for (let i = 0; i < p.length; i++) {
      const f = face(g, p, i)
      f.box(ivory, f.m, Y - 0.083, 0.014, f.length + 0.034, 0.166, 0.113)
      if (y === 27.55 && (i === 1 || i === 3)) balustrade(f, 0.07, f.length - 0.07, Y, 0.015, near)
    }
  }
  const top = rectangle(-638.26, 317.46, -622.74, 329.39)
  roof(g, top, 43.684, 0xd5b999, 40.52, true)
  for (const i of [1, 3]) {
    const f = face(g, top, i)
    for (let j = 0; j < 4; j++) sash(ctx, f, 2.03 + j * 3.83, 40.683, 0.029, 2.913, 2.441, 2 * j + i)
  }
  roof(g, lift[0], lift[2], ivory, 40.56)
  if (near)
    for (const [x, z] of [
      [-649.6, 324.1],
      [-649.6, 326.1],
      [-643.6, 323.6],
      [-642, 325.1],
      [-641.2, 327.3],
      [-618.9, 325.48],
      [-618.55, 327.3],
    ])
      vent(g, x, z, 40.56)
}

// On the slope down to Nueces the lower parking aisle emerges beneath two
// residential storeys. The gallery stays level all the way to Rio Grande.
function apartments(b: Building, ctx: Context, ground: Ground) {
  const { g, near } = ctx
  const [main, core] = regencyPlates(b)
  const p = main[0]
  roof(g, p, 31.92, sandstone, 25.09, true)
  for (let i = 0; i < p.length; i++) {
    const f = face(g, p, i),
      l = f.length
    if (i !== 6 && i !== 7 && i !== 8 && i !== 9 && i !== 10 && i !== 11) {
      stone(f, 0x968774, 20.41, 25.09)
    } else {
      f.box(0xbfbaa9, f.m, 24.99, 0, l + 0.035, 0.37, 0.184)
      if (i === 8) {
        for (let j = 0; j < 8; j++) {
          const t = 0.16 + (j * (l - 0.32)) / 7
          f.box(0xb4ad9e, t, 23.242, 0.06, 0.326, 3.79, 0.316)
        }
        f.box(0x8a8078, f.m, 22.426, 0.084, l, 0.81, 0.164)
      } else if (i !== 7 && i !== 10) stone(f, 0x918772, 20.3, 25.09)
    }
    if (l < 3.3) continue
    const access = i === 15 || i === 12 || i === 2
    const n = Math.max(1, Math.floor(l / (access ? 6 : 4.51))),
      pitch = l / n
    for (let row = 0; row < 2; row++) {
      const y = 25.84 + row * 2.96
      if (access) {
        f.box(ivory, f.m, y - 0.115, 0.47, l, 0.208, 1.163)
        f.box(0x665951, f.m, y - 0.015, 0.99, l, 0.082, 0.085)
        f.box(0x514c41, f.m, y + 1.4, 0.05, l - 0.08, 2.82, 0.092)
        if (row || i === 2) balustrade(f, 0.06, l - 0.06, y, 1.026, near)
      }
      for (let j = 0; j < n; j++) {
        const t = pitch * (j + 0.5),
          idx = i + j + 3 * row
        if (access) {
          f.box(0x6a5e52, j * pitch + 0.15, y + 1.41, 0.594, 0.244, 2.923, 1.1)
          f.plate(0xcdbba5, t - 1.32, y + 1.101, 0.103, 1.11, 2.21)
          f.plate(0x493c32, t - 1.32, y + 1.083, 0.12, 0.972, 2.15)
          if (near) {
            f.box(ivory, t - 1.692, y + 1.082, 0.166, 0.061, 0.154, 0.062)
            f.box(0xc7bdaa, t - 1.29, y + 2.417, 0.197, 0.326, 0.094, 0.2)
          }
          sash(ctx, f, t + 0.804, y + 0.66, 0.13, 2.15, 1.57, idx)
        } else if (i === 8 || i === 1 || i === 4 || i === 14) {
          sash(ctx, f, t, y + 0.154, 0.04, Math.min(pitch * 0.75, 2.972), 2.146, idx)
          if (i === 8 || i === 1) balcony(ctx, f, t - pitch * 0.364, t + pitch * 0.364, y + 0.021, 0.899)
        } else if (i !== 0) sash(ctx, f, t, y + 0.826, 0.05, 1.64, 1.38, idx)
      }
    }
    f.box(0x4c453e, f.m, 31.744, access ? 0.575 : 0.071, l + 0.103, 0.234, access ? 1.692 : 0.387)
  }
  roof(g, core[0], 32.39, 0x908b81, 31.91)
  if (near) {
    for (const [x, z] of [
      [-626, 252],
      [-627.6, 256.8],
      [-628.9, 282.8],
      [-642.9, 252],
      [-642.1, 259],
      [-666.9, 253.1],
      [-675.3, 254.63],
      [-688.96, 250.71],
    ])
      vent(g, x, z, x >= -645 && x < -639 ? 32.39 : 31.92)
    // Along the upper west end, limit the wall texture to above the fill.
    for (const x of [-694, -687, -680, -666, -657]) {
      const y = ground(...a(x, 246.49))
      block(g, 0x584d41, x, 246.408, (y + 31.62) / 2, 0.103, 0.128, 31.62 - y)
    }
  }
}
export function regency(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  _probe = 0.5,
  light?: Batch
) {
  const ctx = { g, near, light }
  if (b.id === flats) tower(b, ctx)
  else if (b.id === court) apartments(b, ctx, ground)
  else roof(g, b.p, 27.55, 0xada594, 20.63)
}

export function regencyGrounds(g: Batch, ground: Ground, near: boolean, plants: Pick<Planting, 'shrub'>) {
  g.cap(poolOutline, 22.888, 0x3e9caa)
  for (let i = 0; i < poolOutline.length; i++) {
    const f = face(g, poolOutline, i)
    f.box(0x729c9d, f.m, 22.837, 0, f.length, 0.282, 0.074)
    f.box(0xeadfc8, f.m, 23.012, 0.051, f.length + 0.115, 0.085, 0.212)
    if (near)
      for (let j = 0.44; j < f.length - 0.02; j += 0.44)
        f.box(0xb5ac9b, j, 23.056, 0.051, 0.012, 0.006, 0.21)
  }
  if (!near) return
  const jitter = random(689764)
  for (const [x, z, X, Z] of courtFence) {
    const f = wallFace(g, x, z, X, Z)
    const n = Math.ceil(f.length / 0.138)
    for (let i = 0; i <= n; i++) {
      const t = (f.length * i) / n
      f.box(dark, t, 23.578, 0, i % 11 === 0 ? 0.067 : 0.024, 1.339, 0.029)
    }
    for (const y of [23.124, 24.108, 24.19]) f.box(dark, f.m, y, 0.007, f.length + 0.04, 0.038, 0.044)
  }
  for (let i = 0; i < 48; i++) {
    const z = 274.36 + jitter() * 11.39
    const d = 0.21 + jitter() * 0.51
    block(
      g,
      i % 3 ? 0x6aafb1 : 0x81c7cc,
      -653.49 + jitter() * 5.967,
      z,
      22.892,
      d,
      0.019 + jitter() * 0.043,
      0.004
    )
  }
  for (const [x, z] of loungers) {
    block(g, 0x443d32, x, z, 23.21, 0.708, 1.82, 0.064)
    block(g, ivory, x, z + 0.134, 23.255, 0.629, 1.52, 0.056)
    g.box(0xb5ab95, ...at(x, z - 0.694, 23.469), 0.678, 0.09, 0.641, -0.306, 0.765)
    for (const s of [-1, 1])
      for (const d of [-0.652, 0.652]) block(g, dark, x + s * 0.283, z + d, 23.103, 0.058, 0.058, 0.219)
  }
  for (const [x, z, X, Z] of [
    [-654.26, 265.22, -696.77, 265.22],
    [-641.62, 269.51, -641.62, 286.18],
    // Leave the south walk and a full shrub radius clear to the front steps.
    [-678.5, 332.3, -683.4, 332.3],
    [-687.36, 332.3, -689.58, 332.3],
    [-612.32, 326.6, -612.32, 329.57],
    [-650, 332.26, -622, 332.26],
  ]) {
    const n = Math.ceil(Math.hypot(X - x, Z - z) / 0.659)
    for (let j = 0; j < n; j++) {
      const u = x + ((X - x) * j) / n,
        v = z + ((Z - z) * j) / n
      plants.shrub(at(u, v, ground(...a(u, v)) - 0.052), 0.516 + 0.21 * jitter(), 0.62 + 0.556 * jitter())
    }
  }
}
