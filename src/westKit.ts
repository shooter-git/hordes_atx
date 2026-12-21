import { avenue } from './avenuePlan'
import { iron, level, pier, shelf, shop, steel, windows, type Pass, type Plates } from './lavacaDetails'
import { wall, type Face } from './frontage'
import type { Batch, V } from './mesh'
import type { Building, Point } from './world'

// Shared parts for the towers and halls west of Guadalupe. Plans are given in
// the avenue frame (u east, v south, metres) and heights in metres above the
// lake. Every ring runs anticlockwise seen from above, so faces look outwards.
export const poly = (...p: Point[]) => p.map(([u, v]) => avenue(u, v))
export const rect = (u: number, v: number, U: number, V: number) => poly([u, V], [U, V], [U, v], [u, v])
export const quarter = (u: number, v: number, a: number, b: number, from: number, to: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i): Point => {
    const t = ((from + ((to - from) * i) / n) * Math.PI) / 180
    return [u + a * Math.cos(t), v - b * Math.sin(t)]
  })

export type Skin = {
  glass: number
  slab: number
  rib: number
  // Pitch of the ribs and the number of panes between two of them.
  bay: number
  panes: number
  slabHigh: number
  ribWide: number
  deep: number
  soffit?: number
  spandrel?: number
}
/** Glazing behind projecting floor bands and ribs. The bands keep real depth
 * near the player and collapse to one quad each in the distance. */
export function curtain(
  o: Pass,
  f: Face,
  y: number,
  Y: number,
  floors: number,
  s: Skin,
  seed: number,
  a = 0,
  b = f.length
) {
  const w = b - a
  if (w < 0.05) return
  const m = (a + b) / 2,
    n = Math.max(1, Math.round(w / s.bay)),
    step = (Y - y) / floors
  windows(f, s.glass, m, w, y, Y, 0, n * s.panes, floors, seed)
  const deep = o.near ? s.deep : Math.max(0.22, s.deep)
  if (s.spandrel !== undefined)
    for (let i = 0; i < floors; i++)
      f.plate(s.spandrel, m, y + i * step + s.slabHigh + 0.36, deep * 0.35, w, 0.72)
  if (s.slabHigh)
    for (let i = 0; i <= floors; i++) {
      const h = Math.min(Y - s.slabHigh, y + i * step)
      if (o.near && s.deep > 0.05) shelf(f, s.slab, m, w, h, s.slabHigh, deep * 0.86, s.soffit ?? s.slab)
      else f.plate(s.slab, m, h + s.slabHigh / 2, deep * 0.86, w, s.slabHigh)
    }
  if (s.ribWide)
    for (let i = 0; i <= n; i++) {
      const t = Math.min(b - s.ribWide / 2, Math.max(a + s.ribWide / 2, a + (i * w) / n))
      if (o.near && s.deep > 0.05) pier(f, s.rib, t, s.ribWide, y, Y, deep)
      else f.plate(s.rib, t, (y + Y) / 2, deep, s.ribWide, Y - y)
    }
  if (o.near && s.panes > 1 && w / n / s.panes > 0.8)
    for (let i = 0; i < n; i++)
      for (let k = 1; k < s.panes; k++)
        f.plate(iron, a + ((i + k / s.panes) * w) / n, (y + Y) / 2, 0.035, 0.055, Y - y)
}

/** Masonry or concrete with individual openings set back into the wall. */
export function punched(
  o: Pass,
  f: Face,
  y: number,
  Y: number,
  floors: number,
  c: number,
  opt: {
    bay: number
    wide: number
    high: number
    sill?: number
    deep?: number
    glass?: number
    open?: boolean
    trim?: number
  },
  seed: number,
  a = 0,
  b = f.length
) {
  const w = b - a,
    n = Math.max(1, Math.round(w / opt.bay)),
    pitch = w / n,
    floor = (Y - y) / floors,
    deep = opt.deep ?? 0.24,
    wide = Math.min(opt.wide, pitch - 0.3),
    glass = opt.glass ?? 0x3a4a56,
    sill = opt.sill ?? 0.85
  if (w < 0.6) return void f.plate(c, (a + b) / 2, (y + Y) / 2, deep, w, Y - y)
  if (opt.open) f.plate(0x191c1e, (a + b) / 2, (y + Y) / 2, 0, w, Y - y)
  else windows(f, glass, (a + b) / 2, w, y, Y, 0, n, floors, seed)
  for (let i = 0; i <= n; i++) {
    const left = i ? a + (i - 0.5) * pitch + wide / 2 : a,
      right = i < n ? a + (i + 0.5) * pitch - wide / 2 : b
    if (o.near) {
      pier(f, c, (left + right) / 2, right - left, y, Y, deep)
    } else f.plate(c, (left + right) / 2, (y + Y) / 2, deep, right - left, Y - y)
  }
  for (let k = 0; k <= floors; k++) {
    const low = k ? y + (k - 1) * floor + sill + opt.high : y,
      high = k < floors ? y + k * floor + sill : Y
    if (high - low < 0.02) continue
    if (o.near) shelf(f, c, (a + b) / 2, w, low, high - low, deep - 0.012)
    else f.plate(c, (a + b) / 2, (low + high) / 2, deep - 0.05, w, high - low)
    if (o.near && opt.trim !== undefined && k < floors)
      for (let i = 0; i < n; i++)
        shelf(f, opt.trim, a + (i + 0.5) * pitch, wide + 0.24, high - 0.12, 0.12, deep + 0.09)
  }
}

/** A stack of projecting balconies with open bar rails. */
export function balconies(
  o: Pass,
  f: Face,
  t: number,
  w: number,
  floors: number[],
  deep: number,
  c: number,
  rail = 0x6f7779,
  solid = false
) {
  for (const y of floors) {
    if (!o.near) {
      f.plate(c, t, y + 0.1, deep, w, 0.32)
      f.plate(rail, t, y + 0.72, deep - 0.06, w, 0.62)
      continue
    }
    shelf(f, c, t, w, y, 0.2, deep, 0xa5a7a4)
    if (solid) {
      f.plate(rail, t, y + 0.75, deep - 0.05, w - 0.06, 0.96)
      for (const s of [-1, 1]) {
        const x = t + (s * (w - 0.08)) / 2
        f.g.quad(f.at(x, y + 0.27, 0), f.at(x, y + 0.27, deep), f.at(x, y + 1.23, deep), f.at(x, y + 1.23, 0), rail)
      }
      continue
    }
    for (const h of [0.42, 0.68, 0.94, 1.22]) {
      const r = h > 1.2 ? 0.075 : 0.04
      f.plate(rail, t, y + h, deep - 0.05, w - 0.06, r)
      for (const s of [-1, 1]) {
        const x = t + (s * (w - 0.08)) / 2
        f.g.quad(f.at(x, y + h, 0), f.at(x, y + h, deep), f.at(x, y + h + r, deep), f.at(x, y + h + r, 0), rail)
      }
    }
  }
}
export const storeys = (y: number, Y: number, n: number, from = 0) =>
  Array.from({ length: n - from }, (_, i) => y + ((i + from) * (Y - y)) / n)

/** Roof slab, upstand and coping. */
export function deck(o: Pass, p: Point[], y: number, c = 0x9a9b95, lip = 0xc4c5c0, high = 1) {
  o.g.cap(p, y, c)
  for (let j = 0; j < p.length; j++) {
    const f = wall(o.g, p[j], p[(j + 1) % p.length], 0)
    if (f.length < 0.02) continue
    f.plate(lip, f.m, y + high / 2, 0, f.length, high)
    if (o.near && f.length > 0.5) {
      f.g.quad(f.at(0, y + high, 0.05), f.at(f.length, y + high, 0.05), f.at(f.length, y + high, -0.35), f.at(0, y + high, -0.35), lip)
      f.plate(c, f.m, y + high / 2, -0.35, f.length, high)
    }
  }
}

/** Condensers, ducts, vents and a stair head on a surveyed roof level. */
export function plantRoom(o: Pass, u: number, v: number, U: number, V: number, y: number, seed: number) {
  if (!o.near) return
  let s = seed * 7919 + 13
  const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff
  const put = (c: number, a: number, b: number, h: number, w: number, r: number, d: number) =>
    o.g.box(c, ...at3(a, b, y + h), w, r, d, -0.306)
  const cols = Math.max(1, Math.floor((U - u) / 5.2)),
    rows = Math.max(1, Math.floor((V - v) / 5.6))
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const k = rnd()
      if (k < 0.34) continue
      const a = u + ((i + 0.5) * (U - u)) / cols,
        b = v + ((j + 0.5) * (V - v)) / rows
      if (k < 0.8) {
        put(0xa2a49f, a, b, 0.86, 2.6, 1.4, 1.9)
        put(0x787c7b, a, b, 0.09, 2.8, 0.18, 2.1)
        for (const q of [-0.65, 0.65]) o.g.cyl(0x2c3031, ...at3(a + q, b, y + 1.6), 0.5, 0.09, 0, 0, 9)
      } else if (k < 0.93) {
        put(0xb3b2a9, a, b, 0.62, 3.9, 0.7, 0.86)
        put(0xb3b2a9, a + 1.9, b + 0.9, 0.62, 0.86, 0.7, 2.6)
      } else {
        o.g.cyl(0x9a9d9b, ...at3(a, b, y + 0.7), 0.32, 1.4, 0, 0, 9)
        o.g.cyl(0x7c807f, ...at3(a, b, y + 1.48), 0.5, 0.2, 0, 0, 9)
      }
    }
}
export function at3(u: number, v: number, y: number): V {
  const [x, z] = avenue(u, v)
  return [x, y, z]
}

/** Retail glazing at the pavement, with a slim canopy over the doors. */
export function storefront(
  o: Pass,
  f: Face,
  Y: number,
  seed: number,
  c = 0x3a4044,
  bay = 6.4,
  a = 0,
  b = f.length,
  canopy = true
) {
  const w = b - a
  if (w < 2.4) {
    if (!o.displayOnly) f.plate(c, (a + b) / 2, level(f, (a + b) / 2, o.ground) + 1.6, 0.03, w, 5)
    return
  }
  const n = Math.max(1, Math.round(w / bay))
  shop({ ...o, raisedSills: true }, f, (a + b) / 2, w, Y, n, seed)
  if (o.displayOnly) return
  for (let i = 0; i <= n; i++) {
    const t = Math.min(b - 0.22, Math.max(a + 0.22, a + (i * w) / n))
    pier(f, c, t, 0.44, level(f, t, o.ground) - 0.7, Y, 0.27)
  }
  if (canopy && o.near) {
    for (let i = 0; i < n; i++) {
      if ((seed + i) % 4 === 3) continue
      const t = a + ((i + 0.5) * w) / n,
        y = level(f, t, o.ground) + 3.32
      if (y > Y - 0.2) continue
      shelf(f, steel, t, w / n - 0.7, y, 0.16, 1.5, 0x7a5a3c)
      if (o.light) f.plate(0xffdca4, t, y - 0.03, 1.2, w / n - 1.6, 0.05, o.light)
    }
  }
}
/** Lift a plan so that its lowest storey follows the pavement. */
export function skirt(o: Pass, f: Face, Y: number, c: number, d = 0.02) {
  const low = Math.min(level(f, 0, o.ground), level(f, f.length, o.ground), level(f, f.m, o.ground)) - 0.9
  if (Y > low) f.plate(c, f.m, (low + Y) / 2, d, f.length, Y - low)
}
export type Tower = {
  plates: (b: Building) => Plates
  draw: (o: Pass) => void
}
export function faces(g: Batch, p: Point[]) {
  return p.map((a, i) => wall(g, a, p[(i + 1) % p.length], 0))
}
export const centre = (f: Face) => f.at(f.m, 0, 0)
