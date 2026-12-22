import type { Building, Point } from './world'
import { wall, type Face } from './frontage'
import type { Batch, V } from './mesh'
import { display } from './shopGlass'
import { windowBand } from './windowGrid'
import { avenue } from './avenuePlan'

export type Ground = (x: number, z: number) => number
export type Plates = [Point[], number | null, number][]
export type Pass = {
  g: Batch
  b: Building
  ground: Ground
  near: boolean
  light?: Batch
  displayOnly?: boolean
  raisedSills?: boolean
}
export const steel = 0x596169,
  iron = 0x292e33,
  silver = 0xbcbfc0,
  coal = 0x242932,
  slate = 0x656768,
  glass = 0x374757,
  tan = 0xb19e86,
  cream = 0xe7dfce,
  pearl = 0xd5cfc4,
  sand = 0xc9baa6,
  warm = 0xc48757
export function at(u: number, v: number, y: number): V {
  const [x, z] = avenue(u, v)
  return [x, y, z]
}
export function face(g: Batch, p: Point[], i: number) {
  return wall(g, p[i], p[(i + 1) % p.length], 0)
}
export function level(f: Face, x: number, ground: Ground) {
  const [u, , v] = f.at(x, 0, 0.22)
  return ground(u, v) + 0.116
}
export function pier(f: Face, c: number, x: number, w: number, y: number, Y: number, d: number) {
  f.plate(c, x, (y + Y) / 2, d, w, Y - y)
  for (const t of [x - w / 2, x + w / 2])
    f.g.quad(f.at(t, y, 0), f.at(t, y, d), f.at(t, Y, d), f.at(t, Y, 0), c)
}
export function shelf(
  f: Face,
  c: number,
  x: number,
  w: number,
  y: number,
  h: number,
  d: number,
  soffit = c
) {
  pier(f, c, x, w, y, y + h, d)
  const l = x - w / 2,
    r = x + w / 2
  for (const b of [y, y + h])
    f.g.quad(f.at(l, b, 0), f.at(l, b, d), f.at(r, b, d), f.at(r, b, 0), b === y ? soffit : c)
}
export function windows(
  f: Face,
  c: number,
  x: number,
  w: number,
  y: number,
  Y: number,
  d: number,
  n: number,
  rows = 1,
  seed = 0
) {
  f.plate(c, x, (y + Y) / 2, d, w, Y - y)
  // Phases past 5000 would leave the coordinates reserved for panes.
  windowBand(f.g, n, 0, seed % 4700)
  const q = f.g.uv
  q[q.length - 1] = q[q.length - 3] = rows
}
export function stone(f: Face, c: number, y: number, Y: number, brick = false) {
  f.plate(c, f.m, (Y + y) / 2, 0, f.length, Y - y)
  const u = brick ? 1000 : 3000,
    U = u + f.length / (brick ? 0.244 : 1.205),
    v = y / (brick ? 0.081 : 0.57),
    V = Y / (brick ? 0.081 : 0.57)
  f.g.uv.splice(-8, 8, u, v, U, v, U, V, u, V)
}
export function arch(
  f: Face,
  x: number,
  y: number,
  w: number,
  h: number,
  rim: number,
  d: number,
  c: number,
  n = 14
) {
  const at = (i: number, r: number, b: number) =>
    f.at(x + Math.cos((Math.PI * i) / n) * r, y + Math.sin((Math.PI * i) / n) * b, d)
  for (let j = 0; j < n; j++) {
    const k = f.g.pos.length / 3
    for (const v of [f.at(x, y, d - 0.008), at(j, w, h), at(j + 1, w, h)]) f.g.vertex(...v, glass)
    f.g.idx.push(k, k + 1, k + 2)
    f.g.quad(at(j, w, h), at(j, w + rim, h + rim), at(j + 1, w + rim, h + rim), at(j + 1, w, h), c)
  }
}
export function mechanical(o: Pass, [p, y, Y]: Plates[number], c = slate) {
  const { g, near } = o
  g.cap(p, Y, steel)
  for (let j = 0; j < p.length; j++) {
    const f = face(g, p, j)
    f.plate(c, f.m, (Y + y!) / 2, 0, f.length, Y - y!)
    f.plate(silver, f.m, Y - 0.099, 0.038, f.length, 0.198)
    if (near) {
      const n = Math.ceil(f.length / 0.782)
      for (let i = 0; i < n; i++)
        f.plate(iron, ((i + 0.5) * f.length) / n, (Y + y!) / 2, 0.053, 0.096, Y - y! - 0.324)
    }
  }
}
export function opening(o: Pass, f: Face, x: number, w: number) {
  const y = level(f, x, o.ground) - 0.42
  f.plate(0x13191d, x, y + 1.76, 0.442, w, 4.502)
  shelf(f, steel, x, w + 0.682, y + 3.94, 0.37, 0.675)
  for (const s of [-1, 1]) pier(f, silver, x + (s * w) / 2, 0.27, y - 0.612, y + 3.94, 0.482)
  if (o.near) {
    for (let i = 0; i < 9; i++) f.plate(0x394045, x, y + 3.79 - i * 0.158, 0.456, w - 0.282, 0.071)
    f.plate(sand, x, y + 4.063, 0.694, w - 0.393, 0.042)
  }
}
// A grade change can fall within a single glazed bay. Set the base at
// its highest contact, including the ends of the sill and the apron.
export function sillLevel(f: Face, x: number, w: number, ground: Ground) {
  const n = Math.ceil(w / 0.37)
  let y = -Infinity
  for (let i = 0; i <= n; i++)
    for (const d of [0.055, 0.29]) {
      const [X, , Z] = f.at(x + w * (i / n - 0.5), 0, d)
      y = Math.max(y, ground(X, Z) + 0.117)
    }
  return y
}
export function shop(
  o: Pass,
  f: Face,
  x: number,
  w: number,
  Y: number,
  n: number,
  seed: number,
  d = 0.067
) {
  const { g, ground, near, light } = o
  const step = w / n
  for (let i = 0; i < n; i++) {
    const t = x - w / 2 + (i + 0.5) * step,
      y = o.raisedSills ? sillLevel(f, t, step - 0.29, ground) : level(f, t, ground)
    const width = step - 0.29,
      h = Math.min(3.61, Y - y - 0.328),
      cols = Math.ceil(width / 1.51)
    if (o.displayOnly) {
      f.plate(0xffffff, t, y + 0.088 + h / 2, d + 0.031, width, h)
      display(g, (seed + i) % 6, width, seed + 7 * i)
      continue
    }
    windows(f, glass, t, width, o.raisedSills ? y : y - 0.29, Y, d, cols, 1, seed + cols * i)
    f.plate(silver, t, y + 0.055, d + 0.051, step, 0.133)
    f.plate(steel, t, y + h + 0.073, d + 0.054, step, 0.118)
    pier(f, steel, t - step / 2 + 0.063, 0.121, y - 0.652, Y, d + 0.15)
    if (!near) continue
    for (let j = 0; j <= cols; j++)
      f.plate(iron, t + width * (j / cols - 0.5), (y + Y) / 2, d + 0.084, 0.063, Y - y)
    if (light) f.plate(0xffdb99, t, y + h - 0.067, d + 0.057, width * 0.816, 0.043, light)
    if (i === Math.floor(n / 2)) {
      for (const s of [-1, 1]) f.box(silver, t + s * 0.139, y + 1.205, d + 0.218, 0.049, 0.724, 0.116)
      f.plate(iron, t, y + 2.581, d + 0.11, width, 0.095)
    }
  }
}
export function parking(f: Face, y: number, Y: number, rows: number, near: boolean, concrete = pearl) {
  const n = Math.max(1, Math.round(f.length / 7.2)),
    pitch = (Y - y) / rows
  f.plate(0x1f272e, f.m, (Y + y) / 2, 0, f.length, Y - y)
  for (let k = 1; k <= rows; k++) {
    const t = y + pitch * k
    f.plate(concrete, f.m, t - 0.549, 0.092, f.length, 1.098)
    if (near) {
      f.plate(steel, f.m, t - 1.155, 0.076, f.length, 0.106)
      f.plate(silver, f.m, t - 0.056, 0.102, f.length, 0.088)
      if (k < rows) f.plate(0x737270, f.m, t + 0.291, 0.066, f.length, 0.036)
    }
  }
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * f.length) / n
    if (near) pier(f, concrete, x, 0.533, y, Y, 0.246)
    else f.plate(concrete, x, (y + Y) / 2, 0.214, 0.53, Y - y)
  }
}
export function curtain(
  f: Face,
  y: number,
  Y: number,
  rows: number,
  near: boolean,
  c: number,
  band: number,
  seed: number,
  pitch = 1.58
) {
  const cols = Math.max(1, Math.round(f.length / pitch))
  windows(f, c, f.m, f.length, y, Y, 0, cols, rows, seed)
  for (let i = 0; i < rows; i++) {
    const h = y + ((Y - y) * i) / rows
    f.plate(band, f.m, h + 0.432, 0.029, f.length, 0.864)
    if (near) f.plate(silver, f.m, h + 0.081, 0.041, f.length, 0.053)
  }
  for (let i = 0; i <= cols; i++) {
    if (!near && i % 4) continue
    f.plate(
      i % 4 ? steel : silver,
      (i * f.length) / cols,
      (Y + y) / 2,
      0.069,
      i % 4 ? 0.051 : 0.115,
      Y - y
    )
  }
}
