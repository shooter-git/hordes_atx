import { avenue } from './avenuePlan'
import { face, lamp, side, type Ground } from './brazosFacade'
import {
  barriers,
  canopyColumns,
  cornerId,
  galleryColumns,
  isEastSixth,
  liner1,
  liner2,
  north4,
  officeId,
  rows,
  south4,
  south5,
} from './eastSixthPlan'
import { radial, wall, type Face } from './frontage'
import { Batch } from './mesh'
import { awning, bills, blade, crown, type Kit as Rooms } from './redRiver'
import { darker, festoon } from './raineyRow'
import { lettering } from './rioLetters'
import { display } from './shopGlass'
import { coping, facade, glazing, mass, noise } from './towerKit'
import type { Building } from './world'
import { probeWindows } from './windowGrid'

const WEST = 0,
  SOUTH = 1,
  EAST = 2,
  NORTH = 3
const black = 0x232428,
  white = 0xe9e4d6,
  lime = 0xcfc4a8,
  pale = 0xd9cfb8,
  red = 0x8d4a35,
  oak = 0x6b4329,
  iron = 0x2e3236,
  tar = 0x7a776f
// g holds what is seen from afar; x the small work that only streams in with
// the shop windows. Each pass throws the other batch away.
type Kit = Rooms & { x: Batch }
type Pair = { f: Face; x: Face; y: number }
type Skin = { c: number; du: number; dv: number; code: number }
const bricks = (c: number): Skin => ({ c, du: 0.227, dv: 0.082, code: 1000 }),
  // The brick shader laid out in long blocks reads as coursed limestone.
  stone = (c: number): Skin => ({ c, du: 0.86, dv: 0.27, code: 1000 }),
  stucco = (c: number): Skin => ({ c, du: 1.25, dv: 0.58, code: 3000 })

type Fill = 'sash' | 'doors' | 'bar' | 'shop' | 'board' | 'shutter' | 'gate'
type Hole = { t: number; w: number; lo: number; hi: number; rise?: number; fill: Fill; trim?: number; leaf?: number; kind?: number }

function pair(k: Kit, i: number, edge: number): Pair {
  const f = side(k.g, k.p[i], edge),
    x = side(k.x, k.p[i], edge)
  let y = -99
  for (const t of [0, f.length / 2, f.length]) {
    const [a, , c] = f.at(t, 0, 1)
    y = Math.max(y, k.ground(a, c))
  }
  return { f, x, y }
}
function sheet(f: Face, s: Skin, pts: [number, number][], d: number) {
  const [a, b, c, e] = pts.map(([t, y]) => f.at(t, y, d))
  f.g.quad(a, b, c, e, s.c)
  f.g.uv.splice(-8, 8, ...pts.flatMap(([t, y]) => [s.code + (t + 1) / s.du, y / s.dv]))
}
// Height of an arch over its springing, s from -1 to 1 across the opening.
const bow = (h: Hole, s: number) => (h.rise ?? 0) * (h.rise! > h.w * 0.4 ? Math.sqrt(Math.max(0, 1 - s * s)) : 1 - s * s)
const cuts = (h: Hole) => {
  const n = !h.rise ? 1 : h.rise > h.w * 0.4 ? 10 : 6
  return Array.from({ length: n + 1 }, (_, i) => (n === 10 ? -Math.cos((i * Math.PI) / n) : -1 + (2 * i) / n))
}
// One storey of masonry with real openings: piers, sills, arched heads and
// their reveals, with the joinery set back in the depth of the wall.
function storey(k: Kit, { f, x }: Pair, s: Skin, lo: number, hi: number, holes: Hole[], deep = 0.24, seed = 1) {
  if (!k.near) {
    sheet(f, s, [[0, lo], [f.length, lo], [f.length, hi], [0, hi]], 0)
    for (const [i, h] of holes.entries()) {
      const top = h.hi + (h.rise ?? 0) * 0.8
      if (h.fill === 'board' || h.fill === 'shutter') f.plate(h.leaf ?? 0x55585b, h.t, (h.lo + top) / 2, 0.04, h.w, top - h.lo)
      else glazing(f, 0x2b363d, h.t, h.lo, top, 0.04, h.w, Math.max(1, Math.round(h.w)), 1, seed + i * 7)
    }
    return
  }
  let at = 0
  const shade = darker(s.c, 0.78)
  for (const h of [...holes].sort((a, b) => a.t - b.t)) {
    const a = h.t - h.w / 2,
      b = h.t + h.w / 2
    if (a - at > 0.01) sheet(f, s, [[at, lo], [a, lo], [a, hi], [at, hi]], 0)
    if (h.lo - lo > 0.02) {
      sheet(f, s, [[a, lo], [b, lo], [b, h.lo], [a, h.lo]], 0)
      f.g.quad(f.at(a, h.lo, 0), f.at(b, h.lo, 0), f.at(b, h.lo, -deep), f.at(a, h.lo, -deep), s.c)
    }
    for (const e of [a, b]) f.g.quad(f.at(e, h.lo, -deep), f.at(e, h.lo, 0), f.at(e, h.hi, 0), f.at(e, h.hi, -deep), shade)
    const c = cuts(h)
    for (let i = 1; i < c.length; i++) {
      const t = h.t + (c[i - 1] * h.w) / 2,
        T = h.t + (c[i] * h.w) / 2,
        y = h.hi + (h.rise ? bow(h, c[i - 1]) : 0),
        Y = h.hi + (h.rise ? bow(h, c[i]) : 0)
      sheet(f, s, [[t, y], [T, Y], [T, hi], [t, hi]], 0)
      f.g.quad(f.at(t, y, 0), f.at(T, Y, 0), f.at(T, Y, -deep), f.at(t, y, -deep), shade)
    }
    fill(f, x, h, -deep, seed + Math.round(h.t * 10))
    at = b
  }
  if (f.length - at > 0.01) sheet(f, s, [[at, lo], [f.length, lo], [f.length, hi], [at, hi]], 0)
}
function fill(f: Face, x: Face, h: Hole, d: number, seed: number) {
  const top = h.hi + (h.rise ?? 0),
    trim = h.trim ?? white,
    leaf = h.leaf ?? oak,
    m = (h.lo + top) / 2
  if (h.fill === 'board' || h.fill === 'shutter') {
    f.plate(h.fill === 'board' ? 0xb99a68 : leaf, h.t, m, d, h.w, top - h.lo)
    const n = h.fill === 'board' ? 1 : Math.floor((top - h.lo) / 0.16)
    for (let i = 1; i <= n; i++)
      if (h.fill === 'board') for (let t = h.t - h.w / 2 + 1.2; t < h.t + h.w / 2; t += 1.2) x.plate(0x7d633c, t, m, d + 0.01, 0.03, top - h.lo)
      else x.plate(darker(leaf, 0.72), h.t, h.lo + i * 0.16, d + 0.01, h.w, 0.03)
    return
  }
  if (h.fill === 'gate') {
    // Iron bars before a dark passage.
    f.plate(0x141416, h.t, m, d, h.w, top - h.lo)
    for (let t = h.t - h.w / 2 + 0.08; t < h.t + h.w / 2; t += 0.13) x.plate(iron, t, (h.lo + h.hi) / 2, d + 0.1, 0.024, h.hi - h.lo)
    for (const y of [h.lo + 0.2, (h.lo + h.hi) / 2, h.hi]) x.plate(iron, h.t, y, d + 0.11, h.w, 0.05)
    return
  }
  glazing(f, h.fill === 'sash' ? 0x2f3c44 : 0x28323a, h.t, h.lo, top, d, h.w, Math.max(1, Math.round(h.w / 1.1)), 1, seed)
  const e = 0.07
  for (const s of [-1, 1]) f.plate(trim, h.t + s * (h.w / 2 - e / 2), (h.lo + h.hi) / 2, d + 0.04, e, h.hi - h.lo)
  if (h.fill === 'sash') {
    x.plate(trim, h.t, (h.lo + top) / 2, d + 0.045, h.w, 0.07)
    x.plate(trim, h.t, m, d + 0.03, 0.035, top - h.lo)
    x.plate(trim, h.t, h.lo + 0.04, d + 0.05, h.w, 0.08)
    if (h.w < 1.6) for (const q of [0.25, 0.75]) x.plate(trim, h.t, h.lo + (top - h.lo) * q, d + 0.03, h.w, 0.03)
    return
  }
  const rail = h.rise ? h.hi : h.hi - 0.62
  f.plate(trim, h.t, rail, d + 0.05, h.w, 0.1)
  if (h.fill !== 'shop') {
    f.plate(leaf, h.t, h.lo + 0.48, d + 0.035, h.w - 0.1, 0.96)
    const n = Math.max(2, Math.round(h.w / 0.75))
    for (let i = 0; i <= n; i++) x.plate(leaf, h.t + (i / n - 0.5) * (h.w - 0.1), (h.lo + rail) / 2, d + 0.06, 0.11, rail - h.lo)
    x.plate(darker(leaf, 1.25), h.t, h.lo + 1.02, d + 0.065, h.w - 0.1, 0.07)
  } else {
    f.plate(leaf, h.t, h.lo + 0.22, d + 0.05, h.w, 0.44)
    const n = Math.max(1, Math.round(h.w / 1.25))
    for (let i = 1; i < n; i++) x.plate(trim, h.t + (i / n - 0.5) * h.w, (h.lo + h.hi) / 2, d + 0.05, 0.06, h.hi - h.lo)
  }
  if (h.rise && h.rise > h.w * 0.4)
    for (const a of [0.25, 0.5, 0.75]) {
      const c = Math.cos(a * Math.PI) * h.w * 0.48,
        r = Math.sin(a * Math.PI) * h.rise * 0.96
      x.g.quad(x.at(h.t - 0.02, h.hi, d + 0.05), x.at(h.t + 0.02, h.hi, d + 0.05), x.at(h.t + c + 0.02, h.hi + r, d + 0.05), x.at(h.t + c - 0.02, h.hi + r, d + 0.05), trim)
    }
  // The room behind: shelves, bottles, tables and lamps from the shop atlas.
  if (h.kind === undefined) return
  const lo = h.fill === 'shop' ? h.lo + 0.46 : h.lo + 0.98
  x.plate(0x8a8f92, h.t, (lo + rail) / 2, d + 0.02, h.w - 0.14, rail - lo)
  display(x.g, h.kind, h.w, seed % 29)
}
// Rings of voussoirs over each opening with a keystone.
function hoods(k: Kit, { f, x }: Pair, holes: Hole[], c: number, w = 0.2, key = true, ears = false) {
  if (!k.near) return
  for (const h of holes) {
    if (!h.rise) {
      f.box(c, h.t, h.hi + w / 2, 0.03, h.w + 0.3, w, 0.1)
      continue
    }
    const q = cuts(h)
    for (let i = 1; i < q.length; i++) {
      const p = (s: number, o: number): [number, number] => [h.t + (s * (h.w + 2 * o)) / 2, h.hi + bow(h, s) * (1 + (h.rise! > h.w * 0.4 ? o / h.rise! : 0)) + (h.rise! > h.w * 0.4 ? 0 : o)]
      const [a, b, e, g] = [p(q[i - 1], 0), p(q[i], 0), p(q[i], w), p(q[i - 1], w)]
      f.g.quad(f.at(...a, 0.05), f.at(...b, 0.05), f.at(...e, 0.05), f.at(...g, 0.05), c)
    }
    if (key) x.box(c, h.t, h.hi + h.rise + w * 0.55, 0.05, 0.2, w * 1.7, 0.14)
    if (ears) for (const s of [-1, 1]) x.box(c, h.t + s * (h.w / 2 + w / 2), h.hi - 0.05, 0.05, w * 1.15, 0.22, 0.13)
  }
}
const sills = (k: Kit, { f }: Pair, holes: Hole[], c: number) => k.near && holes.forEach((h) => f.box(c, h.t, h.lo - 0.07, 0.05, h.w + 0.3, 0.13, 0.16))
// Evenly spaced openings along a wall.
function run(F: Pair, n: number, w: number, lo: number, hi: number, o: Partial<Hole> & { fill: Fill }, a = 0, b = F.f.length): Hole[] {
  return Array.from({ length: n }, (_, i) => ({ t: a + ((i + 0.5) * (b - a)) / n, w, lo, hi, ...o }))
}
function cornice(k: Kit, { f, x }: Pair, c: number, y: number, h: number, d: number, pitch = 0.5) {
  f.box(c, f.m, y + h - 0.09, d / 2, f.length, 0.18, d)
  f.box(c, f.m, y + h / 2 - 0.09, d * 0.28, f.length, h - 0.18, d * 0.56)
  for (let t = pitch / 2; t < f.length; t += pitch) x.box(darker(c, 0.86), t, y + h * 0.6, d * 0.65, 0.12, h * 0.42, d * 0.55)
}
// Brick courses stepped out under a parapet.
function corbel(k: Kit, { f, x }: Pair, c: number, y: number, pitch = 0.36, zig = false) {
  f.box(c, f.m, y, 0.05, f.length, 0.1, 0.12)
  for (let t = pitch / 2, i = 0; t < f.length; t += pitch, i++) {
    x.box(c, t, y - 0.18, 0.05, pitch * 0.45, 0.24, 0.1)
    if (zig) x.box(darker(c, 0.8), t, y - 0.42 - (i % 4 > 1 ? 3 - (i % 4) : i % 4) * 0.13, 0.03, pitch * 0.9, 0.1, 0.07)
  }
}
function sign(k: Kit, { x }: Pair, word: string, t: number, y: number, size: number, back: number | null, ink: number, d = 0.1, glow = true) {
  if (!k.near) return
  if (back !== null) x.box(back, t, y, d, word.length * size * 1.02 + 0.5, size * 1.8, 0.12)
  lettering(x, word, t, y, d + 0.07, size, ink, glow ? k.l : undefined)
}
// Neon tube outline, a closed run of points.
function tube(k: Kit, { x }: Pair, pts: [number, number][], c: number, d: number, w = 0.05) {
  if (!k.near) return
  for (let i = 0; i < pts.length; i++) {
    const [a, h] = pts[i],
      [b, H] = pts[(i + 1) % pts.length],
      n = Math.hypot(b - a, H - h) || 1,
      X = ((H - h) / n) * (w / 2),
      Y = ((b - a) / n) * (w / 2)
    for (const g of k.l ? [x.g, k.l] : [x.g])
      g.quad(x.at(a + X, h - Y, d), x.at(b + X, H - Y, d), x.at(b - X, H + Y, d), x.at(a - X, h + Y, d), c)
  }
}
const box = (t: number, y: number, w: number, h: number): [number, number][] => [[t - w / 2, y - h / 2], [t + w / 2, y - h / 2], [t + w / 2, y + h / 2], [t - w / 2, y + h / 2]]
// Hanging signs, awnings and bills belong to the close view.
const small = (k: Kit): Rooms => ({ ...k, g: k.x })
function hang(k: Kit, F: Pair, word: string, t: number, y: number, size: number, back: number, ink: number) {
  if (!k.near) return
  const { x } = F,
    w = Math.max(0.9, word.length * size * 1.02 + 0.3)
  // A board across the walk on an iron bracket, lettered on both faces.
  x.box(iron, t, y + size * 1.3, w / 2 + 0.1, 0.05, 0.05, w + 0.3)
  x.box(back, t, y, w / 2 + 0.2, 0.1, size * 2, w)
  for (const s of [-1, 1]) {
    const a = x.at(t + s * 0.06, 0, s > 0 ? w + 0.2 : 0.2),
      b = x.at(t + s * 0.06, 0, s > 0 ? 0.2 : w + 0.2)
    lettering(wall(x.g, [a[0], a[2]], [b[0], b[2]], 0), word, w / 2, y, 0.012, size, ink, k.l)
  }
}
function shades(k: Kit, F: Pair, c: number, a: number, b: number, y: number, deep: number, word?: string, ink = white) {
  if (!k.near) return
  awning(small(k), F.x, c, a, b, y, deep)
  if (word) lettering(F.x, word, (a + b) / 2, y + 0.02, deep + 0.04, 0.24, ink, k.l)
}
function goose(k: Kit, { x }: Pair, ts: number[], y: number) {
  if (!k.near) return
  for (const t of ts) {
    x.box(iron, t, y + 0.12, 0.3, 0.04, 0.04, 0.6)
    x.box(0x3c5248, t, y, 0.58, 0.3, 0.14, 0.3)
    lamp(x, k.l, t, y - 0.05, 0.74, 0.2)
  }
}
function shutters(k: Kit, { x }: Pair, holes: Hole[], c: number) {
  for (const h of holes)
    for (const s of [-1, 1]) {
      const t = h.t + s * (h.w / 2 + 0.26),
        n = h.hi - h.lo
      x.box(c, t, h.lo + n / 2, 0.05, 0.42, n, 0.06)
      for (let y = h.lo + 0.15; y < h.hi - 0.1; y += 0.16) x.plate(darker(c, 0.75), t, y, 0.085, 0.32, 0.05)
    }
}
// Our own bands and discs over a wall, seeded so that no two murals match.
function mural(k: Kit, f: Face, a: number, b: number, lo: number, hi: number, inks: number[], seed: number, d = 0.03) {
  const n = k.near ? 14 : 5,
    m = 6,
    w = b - a,
    line = (j: number, t: number) => {
      const q = j / m + 0.13 * Math.sin(t * 5.1 + seed + j * 0.8) + 0.07 * Math.sin(t * 11 + seed * 2)
      return lo + (hi - lo) * Math.min(1, Math.max(0, j === 0 ? 0 : j === m ? 1 : q))
    }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const t = i / n,
        T = (i + 1) / n
      f.g.quad(f.at(a + t * w, line(j, t), d), f.at(a + T * w, line(j, T), d), f.at(a + T * w, Math.max(line(j, T), line(j + 1, T)), d), f.at(a + t * w, Math.max(line(j, t), line(j + 1, t)), d), inks[(j + seed) % inks.length])
    }
  if (!k.near) return
  for (let i = 0; i < 3; i++) {
    const r = (hi - lo) * (0.1 + 0.07 * noise(i, seed, 2)),
      t = a + w * (0.2 + 0.3 * i),
      y = lo + r + (hi - lo - 2 * r) * noise(i, seed, 5)
    radial(f, inks[(i * 2 + seed + 1) % inks.length], t, y, d + 0.012, r, r)
    radial(f, inks[(i + seed + 3) % inks.length], t, y, d + 0.02, r * 0.6, r * 0.6)
  }
}
// Shell of every plate but the street front, which `storey` builds.
function shell(k: Kit, i: number, s: Skin, front: number, rim = 0.35, cap = darker(s.c, 0.9)) {
  const { g, near, p, foot } = k,
    [r, base, top] = p[i]
  for (let e = 0; e < r.length; e++) {
    if (e === front) continue
    const f = side(g, p[i], e),
      lo = base ?? foot
    sheet(f, s, [[0, lo], [f.length, lo], [f.length, top], [0, top]], 0)
  }
  g.cap(r, top, tar)
  if (rim) coping(g, p[i], cap, rim, near)
}
function plain(k: Kit, i: number, s: Skin, rim = 0.25) {
  shell(k, i, s, -1, rim)
  if (k.p[i][1] !== null) k.g.cap(k.p[i][0], k.p[i][1]!, darker(s.c, 0.6))
}
function roofKit(k: Kit, u: number, v: number, y: number, n: number) {
  if (!k.near) return
  const f = face(k.x, u, v, u + 1, v)
  for (let i = 0; i < n; i++) {
    f.box(0x9b9d9a, 0, y + 0.55, i * 3.1, 1.5, 1, 1.5)
    f.box(0x4b4e50, 0, y + 1.08, i * 3.1, 1.1, 0.07, 1.1)
  }
}
function railing(k: Kit, f: Face, a: number, b: number, y: number, d: number) {
  for (const h of [0.12, 0.98]) f.box(iron, (a + b) / 2, y + h, d, b - a, 0.05, 0.05)
  if (!k.near) return
  const x = { ...f, ...wall(k.x, [f.at(0, 0, 0)[0], f.at(0, 0, 0)[2]], [f.at(f.length, 0, 0)[0], f.at(f.length, 0, 0)[2]], 0) }
  for (let t = a + 0.08; t < b; t += 0.15) x.plate(iron, t, y + 0.55, d, 0.022, 0.86)
  for (let t = a; t <= b; t += 1.55) x.box(iron, t, y + 0.55, d, 0.07, 1.15, 0.07)
}
const inks = [0xd98b3a, 0x2f7f86, 0xe7c35c, 0xb9472f, 0x27435c, 0xe6dcc4]

const builders: Record<string, (k: Kit) => void> = {
  // Trinity to Neches, north side: limestone and brick of the 1870s and 80s.
  [north4](k) {
    const { g, near } = k,
      F = (i: number) => pair(k, i, SOUTH)
    const upper = (a: Pair, n: number, w: number, hi: number, rise = 0.16, trim = white) => run(a, n, w, a.y + 4.75, hi, { rise, fill: 'sash', trim })
    let a = F(0),
      s = stone(lime),
      w = upper(a, 3, 0.95, a.y + 6.55)
    shell(k, 0, s, SOUTH, 0.3)
    storey(k, a, s, a.y - 1, a.y + 4, [{ t: 1.9, w: 2.7, lo: a.y + 0.1, hi: a.y + 3, fill: 'shop', trim: black, leaf: black, kind: 1 }, { t: 5, w: 2.5, lo: a.y + 0.02, hi: a.y + 3, fill: 'doors', trim: black, leaf: black, kind: 0 }], 0.35, 5)
    storey(k, a, s, a.y + 4, 25.2, w, 0.24, 9)
    hoods(k, a, w, pale, 0.24, false)
    sills(k, a, w, pale)
    corbel(k, a, darker(lime, 0.94), 24.9)
    shades(k, a, black, 0.2, 6.5, a.y + 2.95, 1.7, 'PIZZA BY THE SLICE')
    // Long rubble wall to Trinity Street.
    const west = pair(k, 0, WEST),
      ws = run(west, 5, 0.95, west.y + 4.5, west.y + 6.2, { rise: 0.15, fill: 'sash' as const, trim: white })
    if (near) {
      for (const h of ws) fill({ ...west.f, plate: west.f.plate }, west.x, h, 0.05, 40 + h.t)
      sills(k, west, ws, pale)
    } else for (const h of ws) glazing(west.f, 0x2b363d, h.t, h.lo, h.hi, 0.04, h.w, 1, 1, 3)
    glazing(west.f, 0x28323a, west.f.length - 2.2, west.y + 0.6, west.y + 3, 0.05, 2.6, 3, 1, 61)
    hang(k, west, 'BAR', west.f.length - 0.5, west.y + 3.9, 0.36, 0x7c2320, 0xffd08a)

    a = F(1)
    s = stone(0xc2b28f)
    shell(k, 1, s, SOUTH, 0.3)
    w = upper(a, 3, 0.95, a.y + 6.6)
    let d = run(a, 3, 1.55, a.y + 0.02, a.y + 2.75, { rise: 0.32, fill: 'doors', trim: black, leaf: 0x3d2a20, kind: 0 })
    storey(k, a, s, a.y - 1, a.y + 4, d, 0.4, 15)
    storey(k, a, s, a.y + 4, 25.3, w, 0.24, 19)
    hoods(k, a, [...w, ...d], pale, 0.24, false)
    sills(k, a, w, pale)
    corbel(k, a, darker(s.c, 0.94), 25)
    blade(small(k), a.x, 'MUSIC', 6.6, a.y + 7.1, 0.42, black, 0xff8a4a)

    a = F(2)
    s = stone(0xdad3c2)
    shell(k, 2, s, SOUTH, 0.3)
    w = upper(a, 3, 0.95, a.y + 6.6)
    storey(k, a, s, a.y - 1, a.y + 4, [{ t: 2.2, w: 3.2, lo: a.y + 0.1, hi: a.y + 3, fill: 'board' }, { t: 5.5, w: 2.4, lo: a.y + 0.02, hi: a.y + 3, fill: 'doors', trim: black, leaf: 0x37302a, kind: 5 }], 0.35, 25)
    storey(k, a, s, a.y + 4, 25.4, w, 0.24, 29)
    hoods(k, a, w, pale, 0.24, false)
    sills(k, a, w, pale)
    corbel(k, a, darker(s.c, 0.92), 25.1)
    hang(k, a, 'TAPROOM', 0.6, a.y + 3.6, 0.2, 0x2c4038, white)

    a = F(3)
    s = stone(0xe0dacb)
    shell(k, 3, s, SOUTH, 0.25)
    w = run(a, 3, 0.85, a.y + 4.7, a.y + 6.2, { fill: 'sash', trim: black })
    storey(k, a, s, a.y - 1, a.y + 4, [{ t: 1.5, w: 1.9, lo: a.y + 0.1, hi: a.y + 2.8, fill: 'board' }, { t: 3.9, w: 1.5, lo: a.y + 0.02, hi: a.y + 2.8, fill: 'doors', trim: black, leaf: black, kind: 5 }, { t: 6.2, w: 1.9, lo: a.y + 0.1, hi: a.y + 2.8, fill: 'board' }], 0.3, 33)
    storey(k, a, s, a.y + 4, 24.6, w, 0.2, 39)
    sills(k, a, w, pale)
    sign(k, a, 'NIGHT MARKET', a.f.m, a.y + 3.45, 0.34, black, 0xf2e7cf)

    // A wide blue-framed arch over a dark ground floor.
    a = F(4)
    s = stone(0xb8ae9a)
    shell(k, 4, s, SOUTH, 0.25)
    w = [{ t: a.f.m, w: 4.6, lo: a.y + 4.5, hi: a.y + 5.8, rise: 0.85, fill: 'shop', trim: 0x55788c, leaf: 0x55788c, kind: 1 }]
    storey(k, a, s, a.y - 1, a.y + 4, [{ t: 1.6, w: 2.4, lo: a.y + 0.1, hi: a.y + 2.7, fill: 'shutter', leaf: 0x3a3d42 }, { t: 4.6, w: 2.9, lo: a.y + 0.02, hi: a.y + 2.7, fill: 'bar', trim: black, leaf: oak, kind: 0 }], 0.35, 43)
    storey(k, a, s, a.y + 4, 25.1, w, 0.35, 49)
    hoods(k, a, w, 0x55788c, 0.2, false)
    if (near) a.f.box(0x4a5258, a.f.m, a.y + 3.1, 0.75, 6.2, 0.12, 1.5)
    sign(k, a, 'SHOTS', 1.7, a.y + 3.6, 0.36, 0xe8e2d2, 0x273a5a, 0.3)
    tube(k, a, box(1.7, a.y + 3.6, 2.5, 0.75), 0x7fd0ff, 0.4)

    // 1881 saloon: tan brick, red cornice with an arched middle, shutters.
    a = F(5)
    s = bricks(0xb79c72)
    const cap = 0x7e382b
    shell(k, 5, s, SOUTH, 0)
    w = upper(a, 3, 1.0, a.y + 6.6, 0.24)
    d = run(a, 3, 1.35, a.y + 0.02, a.y + 2.5, { rise: 0.675, fill: 'gate' })
    d[1].fill = 'gate'
    d[0] = { ...d[0], fill: 'doors', leaf: 0x59402c, trim: 0x59402c }
    d[2] = { ...d[2], fill: 'doors', leaf: 0x59402c, trim: 0x59402c }
    storey(k, a, s, a.y - 1, a.y + 4, d, 0.4, 53)
    storey(k, a, s, a.y + 4, 25.1, w, 0.24, 59)
    hoods(k, a, [...w, ...d], darker(s.c, 1.08), 0.24, false)
    sills(k, a, w, pale)
    if (near) shutters(k, a, w, 0xd2bd84)
    a.f.box(pale, a.f.m, a.y + 4.05, 0.05, a.f.length, 0.16, 0.12)
    cornice(k, a, cap, 24.75, 0.75, 0.42)
    const arch: [number, number][] = []
    for (let i = 0; i <= 14; i++) {
      const q = (i / 14) * 2 - 1
      arch.push([a.f.m + q * 1.75, Math.abs(q) > 0.72 ? 0.12 + 0.3 * (1 - Math.abs(q)) : 0.25 + 1.15 * Math.sqrt(1 - (q / 0.75) ** 2)])
    }
    crown(a.f, cap, 25.45, arch, 0.3, -0.1)
    if (near) radial(a.x, darker(cap, 1.3), a.f.m, 25.5, 0.32, 0.85, 0.85, true)

    a = F(6)
    s = stone(0xc9bfa6)
    shell(k, 6, s, SOUTH, 0.25)
    w = run(a, 2, 1.0, a.y + 4.5, a.y + 6.2, { fill: 'sash', trim: black })
    storey(k, a, s, a.y - 1, a.y + 4, [{ t: 1.4, w: 1.6, lo: a.y + 0.1, hi: a.y + 2.7, fill: 'shop', trim: 0x2f6a55, leaf: 0x2f6a55, kind: 3 }, { t: 3.5, w: 1.5, lo: a.y + 0.02, hi: a.y + 2.7, fill: 'doors', trim: 0x2f6a55, leaf: 0x2f6a55, kind: 3 }], 0.35, 63)
    storey(k, a, s, a.y + 4, 24.4, w, 0.24, 69)
    for (const h of w) shades(k, a, 0x2d8a68, h.t - 0.85, h.t + 0.85, h.hi - 0.1, 0.8)
    sign(k, a, 'GIFTS', a.f.m, a.y + 3.4, 0.36, 0x7c2320, 0xf5e3b0)

    a = F(7)
    s = bricks(0x9d6a4c)
    shell(k, 7, s, SOUTH, 0.3)
    storey(k, a, s, a.y - 1, 21.4, [{ t: 1.7, w: 2.2, lo: a.y + 0.1, hi: a.y + 2.8, fill: 'shop', trim: white, leaf: red, kind: 1 }, { t: 4.1, w: 1.7, lo: a.y + 0.02, hi: a.y + 2.8, fill: 'doors', trim: white, leaf: red, kind: 1 }], 0.35, 73)
    corbel(k, a, darker(s.c, 1.15), 21.2)
    shades(k, a, 0x7f2a26, 0.2, 5.3, a.y + 2.75, 1.4, 'TACOS')
    goose(k, a, [1.2, 2.8, 4.4], a.y + 4.1)

    // One storey with its three arches of 1872.
    a = F(8)
    s = bricks(0x8e4d39)
    shell(k, 8, s, SOUTH, 0.3)
    d = run(a, 3, 1.5, a.y + 0.02, a.y + 2.7, { rise: 0.75, fill: 'bar', trim: black, leaf: 0x3a2a22, kind: 0 })
    storey(k, a, s, a.y - 1, 23, d, 0.42, 83)
    hoods(k, a, d, pale, 0.26)
    corbel(k, a, darker(s.c, 1.15), 22.7, 0.36, true)
    sign(k, a, 'SALOON', a.f.m, a.y + 4.5, 0.62, null, 0xff5a4a, 0.06)
    tube(k, a, box(a.f.m, a.y + 4.5, 4.6, 1.05), 0xffb347, 0.09)

    // Low lobby before a taller music hall with a painted wall above.
    a = F(9)
    s = bricks(0x4a4c55)
    shell(k, 9, s, SOUTH, 0.3)
    plain(k, 16, stucco(0x6d7178), 0.3)
    const hall = side(g, k.p[16], SOUTH)
    mural(k, hall, 0.2, hall.length - 0.2, 22.9, 25, [0xc24e3a, 0xe0a743, 0x2a5a63, 0xe6d9b8, 0x5a2f45], 3)
    storey(k, a, s, a.y - 1, 22.6, [{ t: 2.4, w: 3.6, lo: a.y + 0.5, hi: a.y + 2.9, fill: 'shop', trim: black, leaf: black, kind: 5 }, { t: 5.9, w: 2.2, lo: a.y + 0.02, hi: a.y + 2.9, fill: 'doors', trim: 0x8b2f2a, leaf: 0x8b2f2a, kind: 0 }, { t: 9.2, w: 3.4, lo: a.y + 0.5, hi: a.y + 2.9, fill: 'shop', trim: black, leaf: black, kind: 5 }], 0.35, 93)
    marquee(k, a, 5.75, a.y + 3.5, 6.4, ['LIVE MUSIC', 'NO SHOW TONIGHT'])
    bills(small(k), a.x, 0.6, 4.2, a.y - 0.9, 17)

    // Rubble corner of 1877: five windows over three wide segmental arches.
    a = F(10)
    s = stone(0xc4b189)
    shell(k, 10, s, SOUTH, 0.3)
    w = upper(a, 5, 1, a.y + 6.7, 0.2, 0x3a4a40)
    d = run(a, 3, 2.9, a.y + 0.02, a.y + 2.75, { rise: 0.5, fill: 'bar', trim: 0x3a4a40, leaf: 0x3a4a40, kind: 0 })
    storey(k, a, s, a.y - 1, a.y + 4, d, 0.42, 103)
    storey(k, a, s, a.y + 4, 25.3, w, 0.24, 109)
    hoods(k, a, [...w, ...d], pale, 0.3)
    sills(k, a, w, pale)
    corbel(k, a, darker(s.c, 0.95), 25)
    sign(k, a, 'BEER GARDEN', a.f.m, a.y + 4.1, 0.42, 0x2d3a33, 0xf2d58c)
    goose(k, a, [2.4, 7.2, 12], a.y + 4.6)
    const east = pair(k, 10, EAST)
    for (const t of [3, 6.4, 9.8, 13]) {
      glazing(east.f, 0x2f3c44, t, east.y + 4.7, east.y + 6.6, 0.05, 1, 1, 1, 113 + t)
      if (near) east.f.box(pale, t, east.y + 4.6, 0.06, 1.35, 0.13, 0.16)
    }
    mural(k, east.f, 5.5, 14.8, east.y + 0.4, east.y + 3.7, inks, 8)

    plain(k, 11, stone(0xc9bfa8))
    plain(k, 12, bricks(0x9a7a58))
    plain(k, 13, bricks(0x9a7a58))
    plain(k, 14, stone(0xcfc7b3))
    plain(k, 15, stone(0xcfc7b3))
    plain(k, 17, stone(0xb6a47e))
    plain(k, 18, stone(0xc4b189))
    plain(k, 19, bricks(0x8e4d39))
    plain(k, 20, stucco(0x8d8f8c), 0)
    plain(k, 21, stucco(0x3a3e41), 0)
    roofKit(k, 392, 740, 25.1, 4)
    roofKit(k, 366, 738, 25.1, 3)
  },
  // Trinity to Neches, south side: the two warehouses of 1874-75, the ashlar
  // front beside them, a triple commercial block of 1893 and Paggi's shops.
  [south4](k) {
    const { g, x, near } = k,
      F = (i: number) => pair(k, i, NORTH)
    // 401: red brick between limestone quoins.
    let a = F(0),
      s = bricks(red)
    shell(k, 0, stone(pale), NORTH, 0.35, lime)
    let d = run(a, 3, 1.5, a.y + 0.02, a.y + 2.95, { rise: 0.75, fill: 'doors', trim: oak, leaf: oak, kind: 0 }, 0.35, a.f.length - 0.6),
      w = run(a, 3, 0.98, a.y + 5.45, a.y + 7.7, { rise: 0.3, fill: 'sash', trim: 0x2f5a4c }, 0.35, a.f.length - 0.6)
    const two = (n: number, seed: number, trim = pale, zig = true) => {
      storey(k, a, s, a.y - 1, a.y + 4.7, d, 0.45, seed)
      storey(k, a, s, a.y + 4.7, k.p[n][2], w, 0.26, seed + 6)
      hoods(k, a, d, darker(s.c, 1.12), 0.3)
      hoods(k, a, w, darker(s.c, 1.12), 0.26, true, true)
      sills(k, a, w, trim)
      a.f.box(trim, a.f.m, a.y + 4.95, 0.06, a.f.length, 0.16, 0.16)
      if (zig) corbel(k, a, darker(s.c, 1.1), a.y + 9.3, 0.36, true)
      if (near) for (const [i, h] of d.entries()) if (i) a.x.box(trim, (h.t + d[i - 1].t) / 2, a.y + 2.92, 0.05, 0.62, 0.2, 0.16)
    }
    two(0, 203)
    // Quoins at both corners of the Trinity end.
    const wst = pair(k, 0, WEST)
    for (let y = a.y, i = 0; y < 27.2; y += 0.42, i++) {
      const q = i % 2 ? 0.34 : 0.56
      a.f.plate(pale, a.f.length - q / 2, y + 0.21, 0.03, q, 0.39)
      if (near) wst.f.plate(darker(pale, 1.04), q / 2 + 0.1, y + 0.21, 0.03, q + 0.2, 0.39)
    }
    cornice(k, a, lime, 26.75, 0.6, 0.32)
    cornice(k, wst, lime, 26.75, 0.6, 0.32, 0.8)
    hang(k, a, 'BAR', a.f.m - 1.1, a.y + 4.2, 0.4, black, 0xffc873)
    // Trinity elevation: corner door, a dozen upper windows, a rear door.
    const upper = run(wst, 12, 0.92, wst.y + 5.4, wst.y + 7.5, { rise: 0.16, fill: 'sash' as const, trim: 0x39392f })
    for (const h of upper) {
      if (near) fill(wst.f, wst.x, h, 0.05, 220 + Math.round(h.t))
      else glazing(wst.f, 0x2b363d, h.t, h.lo, h.hi, 0.04, h.w, 1, 1, 3)
    }
    if (near) sills(k, wst, upper, lime)
    for (const [t, q] of [[1.7, 1.6], [18.2, 1.5]]) {
      const h: Hole = { t, w: q, lo: wst.y + 0.02, hi: wst.y + 2.95, rise: q / 2, fill: 'doors', trim: oak, leaf: oak, kind: 0 }
      if (near) {
        const e = { ...h, rise: 0 }
        fill(wst.f, wst.x, e, 0.05, 240 + t)
        hoods(k, wst, [e], pale, 0.3)
      } else wst.f.plate(oak, t, wst.y + 1.5, 0.04, q, 2.9)
    }
    // Iron gallery the length of the side wall, over the pavement.
    const deck = side(g, k.p[10], WEST)
    for (const [i, c] of [[10, 0x33373a], [11, 0x3b4042]] as const) {
      g.cap(k.p[i][0], k.p[i][2], c)
      g.cap(k.p[i][0], k.p[i][1]!, darker(c, 0.7))
      for (const e of [WEST, SOUTH, NORTH]) {
        const f = side(g, k.p[i], e)
        f.plate(c, f.m, (k.p[i][1]! + k.p[i][2]) / 2, 0, f.length, 0.27)
      }
    }
    railing(k, deck, 0, deck.length, 21.15, -0.12)
    for (const e of [SOUTH, NORTH]) {
      const f = side(g, k.p[10], e)
      railing(k, f, 0.1, f.length, 21.15, -0.08)
    }
    for (const [u, v] of galleryColumns) {
      const [X, Z] = avenue(u, v),
        y = k.ground(X, Z)
      g.cyl(iron, X, (y + 25.85) / 2, Z, 0.075, 25.85 - y, 0, 0, near ? 8 : 4)
      if (!near) continue
      x.cyl(iron, X, y + 0.35, Z, 0.14, 0.7, 0, 0, 8)
      for (const h of [20.7, 25.6]) x.box(iron, X, h, Z, 0.3, 0.3, 0.3)
      if (Math.round(v) % 2) k.l?.oval(0xffd48a, X, 25.4, Z, 0.09, 0.12, 0.09, 0, 0, 0, true)
    }
    if (near) for (let i = 1; i < 10; i++) {
      // Bistro tables pushed together where the evening ended.
      const [X, Z] = avenue(324.4, 798 + i * 2.8)
      x.cyl(0x54371f, X, 21.88, Z, 0.36, 0.05, 0, 0, 10)
      x.cyl(iron, X, 21.5, Z, 0.04, 0.72, 0, 0, 5)
    }

    // 403: lighter brick, four bays with keystones and a corbelled zigzag.
    a = F(1)
    s = bricks(0xa89272)
    shell(k, 1, bricks(0xa08a6c), NORTH, 0.35, lime)
    d = run(a, 4, 1.6, a.y + 0.02, a.y + 2.9, { rise: 0.8, fill: 'doors', trim: 0x2f4a55, leaf: 0x2f4a55, kind: 5 })
    w = run(a, 4, 1.02, a.y + 5.45, a.y + 7.7, { rise: 0.3, fill: 'sash', trim: 0x39443f })
    two(1, 253)
    cornice(k, a, lime, 26.9, 0.65, 0.3)
    hang(k, a, 'LOUNGE', 1.1, a.y + 4.1, 0.24, 0x1d4a63, 0xa5e4ff)
    // 407: coursed limestone, arches carried on short piers.
    a = F(2)
    s = stone(0xd5c9ac)
    shell(k, 2, stone(0xc8bb9c), NORTH, 0.4, pale)
    d = run(a, 4, 1.75, a.y + 0.02, a.y + 2.75, { rise: 0.875, fill: 'bar', trim: 0x7a4b2c, leaf: 0x7a4b2c, kind: 0 })
    w = run(a, 4, 1.12, a.y + 5.4, a.y + 7.7, { rise: 0.2, fill: 'sash', trim: 0x3a3430 })
    storey(k, a, s, a.y - 1, a.y + 4.6, d, 0.45, 303)
    storey(k, a, s, a.y + 4.6, 27.5, w, 0.28, 309)
    hoods(k, a, d, darker(s.c, 1.07), 0.32)
    hoods(k, a, w, darker(s.c, 1.07), 0.24, true, true)
    a.f.box(pale, a.f.m, a.y + 5.1, 0.07, a.f.length, 0.18, 0.18)
    if (near) for (let i = 0; i <= 4; i++) {
      const t = Math.min(a.f.length - 0.3, Math.max(0.3, (i * a.f.length) / 4))
      a.f.box(lime, t, a.y + 2.72, 0.09, 0.66, 0.24, 0.24)
      a.f.box(lime, t, a.y + 0.2, 0.09, 0.66, 0.4, 0.24)
    }
    cornice(k, a, pale, 26.9, 0.5, 0.28, 0.7)
    hang(k, a, 'ROOFTOP', 9.2, a.y + 4, 0.22, 0x29201c, 0xff9a4d)
    hang(k, a, 'WHISKEY', 4.9, a.y + 4, 0.26, 0x6b2f25, white)
    flags(k, a, [1.3, 3.7, 6.2, 8.6], a.y + 3.8, 0xc4662a)

    // 409-415: three stores of 1893 under one pressed-metal cornice.
    a = F(3)
    s = bricks(0xae8f63)
    shell(k, 3, bricks(0xa4875f), NORTH, 0.2)
    const L = a.f.length,
      third = L / 3,
      cream = 0xd9cca9
    w = [3, 4, 3].flatMap((n, j) => run(a, n, 0.92, a.y + 5.1, a.y + 7.1, { rise: 0.22, fill: 'sash', trim: 0xd3c7a5 }, third * j + 1, third * (j + 1) - 1))
    d = [
      { t: third / 2, w: 3.6, lo: a.y + 0.02, hi: a.y + 2.3, rise: 1.25, fill: 'bar', trim: 0x4a2a1e, leaf: 0x4a2a1e, kind: 1 },
      { t: L / 2, w: 5.3, lo: a.y + 0.02, hi: a.y + 3.4, fill: 'bar', trim: 0x2c241f, leaf: 0x4a3222, kind: 0 },
      { t: third * 2.5, w: 5.3, lo: a.y + 0.02, hi: a.y + 3.4, fill: 'bar', trim: 0x7a2b28, leaf: 0x7a2b28, kind: 0 },
    ]
    storey(k, a, s, a.y - 1, a.y + 4.4, d, 0.45, 333)
    storey(k, a, s, a.y + 4.4, 26.1, w, 0.24, 341)
    hoods(k, a, w, cream, 0.2, true, true)
    hoods(k, a, [d[0]], cream, 0.42)
    sills(k, a, w, cream)
    a.f.box(cream, a.f.m, a.y + 4.35, 0.07, L, 0.2, 0.2)
    cornice(k, a, cream, 25.1, 0.75, 0.5, 0.42)
    crown(a.f, cream, 25.85, [[third, 0.1], [third + 0.02, 0.75], [L / 2, 1.05], [2 * third - 0.02, 0.75], [2 * third, 0.1]], 0.35, 0.05)
    sign(k, a, '1893', L / 2, 26.3, 0.3, null, darker(cream, 0.6), 0.3, false)
    for (const t of [0.35, third, 2 * third, L - 0.35]) a.f.box(cream, t, 25.6, 0.3, 0.55, 1.35, 0.55)
    if (near) for (const t of [third + 1.9, third + 4.6, 2 * third + 1.9, 2 * third + 4.6]) a.f.box(iron, t, a.y + 1.75, 0, 0.16, 3.4, 0.2)
    sign(k, a, 'TAVERN', L / 2, a.y + 3.95, 0.4, 0x2d2420, 0xf0c066)
    sign(k, a, 'CAJUN KITCHEN', third * 2.5, a.y + 3.95, 0.36, 0x5d1f22, white)
    hang(k, a, 'OYSTERS', third * 2 + 0.5, a.y + 3.4, 0.2, white, 0x7c2320)
    sign(k, a, 'STEAK', third / 2, a.y + 4, 0.34, null, 0xff7a55, 0.07)

    // 415-417: a pair of single-storey brick shops.
    a = F(4)
    s = bricks(0x9b7a5a)
    shell(k, 4, s, NORTH, 0.35)
    storey(k, a, s, a.y - 1, 22.2, [{ t: 1.7, w: 2, lo: a.y + 0.1, hi: a.y + 2.9, fill: 'shop', trim: black, leaf: 0x4a2d3e, kind: 4 }, { t: 3.7, w: 1.4, lo: a.y + 0.02, hi: a.y + 2.9, fill: 'doors', trim: black, leaf: 0x4a2d3e, kind: 4 }, { t: 6, w: 1.5, lo: a.y + 0.02, hi: a.y + 2.9, fill: 'doors', trim: black, leaf: black, kind: 0 }, { t: 7.9, w: 1.9, lo: a.y + 0.1, hi: a.y + 2.9, fill: 'shop', trim: black, leaf: black, kind: 0 }], 0.35, 403)
    corbel(k, a, darker(s.c, 1.12), 21.9)
    a.f.box(darker(s.c, 1.12), a.f.length / 2, 19.6, 0.06, 0.34, 5.4, 0.2)
    sign(k, a, 'SHIRTS AND HATS', 2.4, a.y + 3.6, 0.22, black, white)
    sign(k, a, 'DISCO', 7, a.y + 3.7, 0.52, 0xc13a2a, 0xffe3a0)
    shades(k, a, 0x202226, 0.3, 4.4, a.y + 2.6, 1.1)

    // 419: charcoal stucco, four white-hooded arches, stepped parapet.
    a = F(5)
    s = stucco(0x4c4e54)
    shell(k, 5, stone(0xa79a82), NORTH, 0.25)
    w = run(a, 4, 0.95, a.y + 5.1, a.y + 7.2, { rise: 0.35, fill: 'sash', trim: white })
    storey(k, a, s, a.y - 1, a.y + 4.3, [{ t: 1.8, w: 2.4, lo: a.y + 0.1, hi: a.y + 3, fill: 'shop', trim: 0x37745f, leaf: 0x245244, kind: 5 }, { t: 4.3, w: 1.6, lo: a.y + 0.02, hi: a.y + 3, fill: 'doors', trim: 0x37745f, leaf: 0x245244, kind: 0 }, { t: 6.8, w: 2.4, lo: a.y + 0.1, hi: a.y + 3, fill: 'shop', trim: 0x37745f, leaf: 0x245244, kind: 5 }], 0.35, 433)
    storey(k, a, s, a.y + 4.3, 26.4, w, 0.24, 441)
    hoods(k, a, w, white, 0.26, true, true)
    sills(k, a, w, white)
    const teeth: [number, number][] = [[0, 0.75]]
    for (let i = 0; i < 6; i++) {
      const t = ((i + 0.6) * a.f.length) / 6.4
      teeth.push([t, 0.75], [t + 0.01, 0.15], [t + 0.7, 0.15], [t + 0.71, 0.75])
    }
    crown(a.f, s.c, 26.4, [...teeth, [a.f.length, 0.75]])
    sign(k, a, 'COCKTAILS', a.f.m, a.y + 3.85, 0.5, black, 0x6fe3c2)
    blade(small(k), a.x, 'MIDNIGHT', 0.5, a.y + 8.4, 0.4, 0x1c2b4a, 0x8cc7ff)

    // 421: brick diapers under the cornice, segmental arches with keystones.
    a = F(6)
    s = bricks(0xb0895c)
    shell(k, 6, s, NORTH, 0.3)
    w = run(a, 4, 1, a.y + 5.1, a.y + 7.2, { rise: 0.26, fill: 'sash', trim: 0x44352a })
    d = run(a, 4, 1.65, a.y + 0.02, a.y + 2.95, { rise: 0.36, fill: 'doors', trim: 0x44352a, leaf: 0x44352a, kind: 1 })
    storey(k, a, s, a.y - 1, a.y + 4.3, d, 0.42, 463)
    storey(k, a, s, a.y + 4.3, 26.1, w, 0.24, 471)
    hoods(k, a, [...w, ...d], darker(s.c, 1.12), 0.26)
    sills(k, a, w, pale)
    a.f.box(pale, a.f.m, a.y + 4.35, 0.06, a.f.length, 0.2, 0.16)
    corbel(k, a, darker(s.c, 1.1), a.y + 8.5, 0.3, true)
    if (near) for (let t = 0.6; t < a.f.length; t += 0.78) a.x.g.quad(a.x.at(t, a.y + 8.66, 0.06), a.x.at(t + 0.24, a.y + 8.88, 0.06), a.x.at(t, a.y + 9.1, 0.06), a.x.at(t - 0.24, a.y + 8.88, 0.06), 0x7f5538)
    hang(k, a, 'DINER', 0.7, a.y + 4, 0.28, 0x284238, 0xffe2a4)

    // 423: low corner piano bar.
    a = F(7)
    s = stucco(0xd2bf97)
    shell(k, 7, s, NORTH, 0.4)
    plain(k, 8, stucco(0xc2b089), 0.3)
    plain(k, 9, bricks(0x9b7a5a), 0.25)
    storey(k, a, s, a.y - 1, 21.5, [{ t: 2, w: 2.6, lo: a.y + 0.5, hi: a.y + 2.9, fill: 'shop', trim: 0x7a2b28, leaf: black, kind: 1 }, { t: 5, w: 1.9, lo: a.y + 0.02, hi: a.y + 2.9, fill: 'doors', trim: 0x7a2b28, leaf: 0x7a2b28, kind: 0 }, { t: 7.9, w: 2.6, lo: a.y + 0.5, hi: a.y + 2.9, fill: 'shop', trim: 0x7a2b28, leaf: black, kind: 1 }], 0.35, 483)
    shades(k, a, black, 0.2, 9.6, a.y + 2.85, 1.7, 'DUELING PIANOS')
    sign(k, a, 'PIANO BAR', a.f.m, a.y + 4.2, 0.6, null, 0xb03028, 0.06)
    const e = pair(k, 7, EAST)
    glazing(e.f, 0x28323a, e.f.length / 2, e.y + 0.7, e.y + 3, 0.05, 5, 4, 1, 491)
    // Keys along the Neches wall, drawn as plain black and white bars.
    const keys = side(g, k.p[9], EAST)
    if (near) for (let t = 0.3, i = 0; t < keys.length - 0.6; t += 0.55, i++) {
      keys.plate(white, t + 0.26, 17.6, 0.03, 0.5, 2)
      if (![2, 6].includes(i % 7)) keys.plate(black, t + 0.53, 18, 0.045, 0.27, 1.2)
    }
    roofKit(k, 340, 806, 27.6, 4)
    roofKit(k, 364, 806, 26.1, 5)
    roofKit(k, 389, 812, 26.4, 3)
  },
  // Neches to Red River, south side.
  [south5](k) {
    const { g, x, near } = k,
      F = (i: number) => pair(k, i, NORTH)
    // 525: comedy house with an overscaled mural box above the corner.
    let a = F(10),
      s = stucco(0xd8c79f),
      d: Hole[],
      w: Hole[]
    shell(k, 10, s, NORTH, 0.3)
    plain(k, 12, bricks(0x8f7a5c), 0.3)
    plain(k, 13, bricks(0x8f7a5c))
    storey(k, a, s, a.y - 1, 24.2, [{ t: 2.3, w: 2.6, lo: a.y + 0.6, hi: a.y + 2.9, fill: 'shop', trim: black, leaf: black, kind: 5 }, { t: 6.6, w: 3.4, lo: a.y + 0.02, hi: a.y + 2.9, fill: 'doors', trim: 0x7c2a30, leaf: 0x7c2a30, kind: 0 }, { t: 11.2, w: 2.6, lo: a.y + 0.6, hi: a.y + 2.9, fill: 'shop', trim: black, leaf: black, kind: 5 }], 0.35, 503)
    mural(k, a.f, 0.4, a.f.length - 0.4, a.y + 4.1, 23.9, [0xd8572f, 0xf0b13f, 0x3c8f8a, 0x7a3b6b, 0xf1e4c3], 12)
    marquee(k, a, 6.6, a.y + 3.5, 5.6, ['COMEDY', 'SHOW AT NINE'])
    const east = pair(k, 10, EAST)
    mural(k, east.f, 0.3, east.f.length - 0.3, east.y + 3.3, 23.9, [0xf0b13f, 0x3c8f8a, 0xd8572f, 0xf1e4c3, 0x7a3b6b], 5)
    sign(k, a, 'COMEDY', a.f.m, 24.9, 1.35, 0x2b2531, 0xffc24a, 0.2)
    tube(k, a, box(a.f.m, 24.9, 9.2, 2.6), 0xff5a4a, 0.36, 0.07)
    if (near) for (const t of [3.5, 6.9, 10.3]) x.box(iron, ...a.x.at(t, 24.9, -0.3), 0.1, 2.3, 0.1)
    const rear = pair(k, 12, EAST)
    glazing(rear.f, 0x28323a, 5, rear.y + 0.8, rear.y + 2.8, 0.05, 3, 3, 1, 511)
    bills(small(k), rear.x, 9, 16, rear.y, 23)

    // 521: stucco box with a deep black awning.
    a = F(9)
    s = stucco(0x6a5546)
    shell(k, 9, s, NORTH, 0.3)
    plain(k, 11, bricks(0x7c6a55))
    storey(k, a, s, a.y - 1, 22, [{ t: 1.8, w: 2.1, lo: a.y + 0.02, hi: a.y + 2.5, fill: 'shutter', leaf: 0x3f3a38 }, { t: 5, w: 1.8, lo: a.y + 0.02, hi: a.y + 2.5, fill: 'doors', trim: black, leaf: black, kind: 0 }], 0.4, 523)
    shades(k, a, black, 0.2, 6.8, a.y + 2.75, 2.1, 'STAND UP')
    hang(k, a, 'OPEN MIC', 6.7, a.y + 4.6, 0.24, 0x7c2320, white)

    // 519: brown brick, tall transom windows, gable step.
    a = F(8)
    s = bricks(0x5e5044)
    shell(k, 8, s, NORTH, 0.2)
    plain(k, 14, bricks(0x6b5c4e))
    storey(k, a, s, a.y - 1, a.y + 3.1, [{ t: 1.7, w: 2.3, lo: a.y + 0.02, hi: a.y + 2.8, fill: 'doors', trim: black, leaf: black, kind: 3 }, { t: 4.7, w: 3.1, lo: a.y + 0.35, hi: a.y + 2.8, fill: 'shop', trim: black, leaf: 0x7c2320, kind: 3 }], 0.35, 533)
    storey(k, a, s, a.y + 3.1, 21.6, run(a, 4, 1.4, a.y + 3.5, a.y + 4.85, { fill: 'shop', trim: 0x3c4a46, leaf: 0x3c4a46, kind: 4 }, 0.3, a.f.length - 0.3), 0.25, 541)
    crown(a.f, s.c, 21.6, [[0, 0.5], [1.3, 0.5], [1.32, 0.85], [a.f.m, 1.45], [5.38, 0.85], [5.4, 0.5], [a.f.length, 0.5]])
    sign(k, a, 'SOUVENIRS AND SNACKS', a.f.m, a.y + 3.12, 0.28, black, 0xfff0d0)
    sign(k, a, 'GIFTS', a.f.m, 21.85, 0.5, 0xe6e2d5, black, 0.1, false)

    // 517: blue front under a shingled hood, string lights round the door.
    a = F(7)
    s = stucco(0x31517a)
    shell(k, 7, bricks(0x7a6650), NORTH, 0.3)
    storey(k, a, s, a.y - 1, 21.7, [{ t: 1.6, w: 2, lo: a.y + 0.7, hi: a.y + 3, fill: 'shop', trim: 0xc24a35, leaf: 0x31517a, kind: 1 }, { t: 3.9, w: 1.6, lo: a.y + 0.02, hi: a.y + 3, fill: 'doors', trim: 0xc24a35, leaf: 0x8b2f2a, kind: 0 }, { t: 5.7, w: 1.4, lo: a.y + 0.7, hi: a.y + 3, fill: 'shop', trim: 0xc24a35, leaf: 0x31517a, kind: 1 }], 0.4, 553)
    a.f.g.quad(a.f.at(0, a.y + 3.4, 1.35), a.f.at(a.f.length, a.y + 3.4, 1.35), a.f.at(a.f.length, a.y + 5.1, 0.05), a.f.at(0, a.y + 5.1, 0.05), 0x7a6a52)
    if (near) {
      for (let i = 1; i < 9; i++) {
        const q = i / 9
        a.x.box(0x66573f, a.f.m, a.y + 3.4 + q * 1.7, 1.38 - q * 1.3, a.f.length, 0.05, 0.05)
      }
      festoon({ g: x, near, l: k.l }, a.x.at(0.2, a.y + 3.35, 1.4), a.x.at(a.f.length - 0.2, a.y + 3.35, 1.4), 0.12, 0.42)
    }
    sign(k, a, 'CANTINA', 2.4, a.y + 2.55, 0.32, 0xd8a53a, 0x7c2320, 0.25)
    tube(k, a, box(5.7, a.y + 2, 1.1, 0.9), 0x5bff9a, 0.05)

    // 515: board front with bare lamps, the reggae room of the block.
    a = F(6)
    s = stucco(0x81603d)
    shell(k, 6, bricks(0x7a6650), NORTH, 0.3)
    storey(k, a, s, a.y - 1, 21.1, [{ t: 1.7, w: 2, lo: a.y + 0.9, hi: a.y + 2.6, fill: 'shop', trim: 0x3f2c1c, leaf: 0x3f2c1c, kind: 5 }, { t: 4, w: 1.7, lo: a.y + 0.02, hi: a.y + 2.6, fill: 'doors', trim: 0x3f2c1c, leaf: 0x3f2c1c, kind: 0 }, { t: 6.2, w: 1.8, lo: a.y + 0.9, hi: a.y + 2.6, fill: 'shop', trim: 0x3f2c1c, leaf: 0x3f2c1c, kind: 5 }], 0.35, 563)
    if (near) for (let y = a.y + 2.9; y < 21; y += 0.2) a.x.plate(0x5d4329, a.f.m, y, 0.012, a.f.length, 0.025)
    goose(k, a, [1.3, 3.8, 6.4], a.y + 4.6)
    sign(k, a, 'REGGAE NIGHTLY', a.f.m, a.y + 3.7, 0.36, 0x2e5a38, 0xf5cf4e)

    // 513: scarlet piers under three round heads, tattoo parlour upstairs sign.
    a = F(5)
    s = stucco(0xa32a22)
    shell(k, 5, bricks(0x8a6a55), NORTH, 0.35)
    d = run(a, 3, 1.35, a.y + 0.02, a.y + 2.6, { rise: 0.675, fill: 'bar', trim: black, leaf: black, kind: 0 })
    storey(k, a, s, a.y - 1, 20.8, d, 0.45, 573)
    hoods(k, a, d, 0xd8b45a, 0.12, false)
    crown(a.f, s.c, 20.8, [[0, 0.3], [1.5, 0.3], [1.9, 1.05], [3.1, 1.35], [4.3, 1.05], [4.7, 0.3], [a.f.length, 0.3]])
    sign(k, a, 'WHISKEY ROOM', a.f.m, a.y + 3.95, 0.4, black, 0xffb23f)
    // 511 and 509: tattooist and a whitewashed dive.
    a = F(4)
    s = bricks(0x86807a)
    shell(k, 4, s, NORTH, 0.3)
    storey(k, a, s, a.y - 1, 20.7, [{ t: 1.4, w: 1.7, lo: a.y + 0.6, hi: a.y + 2.8, fill: 'shop', trim: black, leaf: black, kind: 4 }, { t: 3.4, w: 1.3, lo: a.y + 0.02, hi: a.y + 2.8, fill: 'doors', trim: black, leaf: black, kind: 4 }], 0.35, 583)
    hang(k, a, 'TATTOO', 0.3, a.y + 2.9, 0.26, black, 0xff6a5a)
    sign(k, a, 'PIERCING', a.f.m, a.y + 3.7, 0.36, null, white, 0.05)
    a = F(3)
    s = bricks(0xd5d0c4)
    shell(k, 3, s, NORTH, 0.25)
    d = run(a, 2, 1.7, a.y + 0.02, a.y + 2.4, { rise: 0.6, fill: 'doors', trim: 0x8b2f2a, leaf: 0x8b2f2a, kind: 5 })
    storey(k, a, s, a.y - 1, 20.5, d, 0.4, 593)
    crown(a.f, s.c, 20.5, [[0, 0.3], [1.4, 0.3], [1.42, 0.85], [3.8, 0.85], [3.82, 0.3], [a.f.length, 0.3]])
    const bolt: [number, number][] = [[1.7, a.y + 4.3], [2.7, a.y + 3.7], [2.4, a.y + 3.65], [3.6, a.y + 3.1], [2.9, a.y + 3.75], [3.2, a.y + 3.85]]
    tube(k, a, bolt, 0xb98cff, 0.09, 0.07)
    // 505: a pair of old garages made into one rock bar.
    a = F(2)
    s = bricks(0xc9bb9a)
    shell(k, 2, s, NORTH, 0.3)
    storey(k, a, s, a.y - 1, 21.2, [{ t: 2.4, w: 3.6, lo: a.y + 0.02, hi: a.y + 3, fill: 'bar', trim: black, leaf: 0x2c4038, kind: 0 }, { t: 5.7, w: 1.5, lo: a.y + 0.02, hi: a.y + 3, fill: 'doors', trim: black, leaf: black, kind: 5 }, { t: 8.7, w: 3.4, lo: a.y + 0.02, hi: a.y + 3, fill: 'bar', trim: black, leaf: 0x2c4038, kind: 5 }], 0.42, 603)
    corbel(k, a, darker(s.c, 0.9), 20.9)
    a.f.box(0x4a4f52, a.f.m, a.y + 3.2, 0.7, a.f.length - 0.4, 0.12, 1.4)
    sign(k, a, 'ROCK BAR', a.f.m, a.y + 4.05, 0.55, null, 0xe8483a, 0.06)
    hang(k, a, 'CHEAP BEER', 0.6, a.y + 4, 0.24, 0x7c2320, white)
    if (near) for (let t = 0.6; t < a.f.length - 0.3; t += 0.55) lamp(a.x, k.l, t, a.y + 3.13, 1.42, 0.12)

    // 503 and the two-storey corner with its shaped gable.
    a = F(1)
    s = bricks(0x5b4a44)
    shell(k, 1, s, NORTH, 0.35)
    w = run(a, 3, 0.9, a.y + 4.9, a.y + 6.8, { rise: 0.18, fill: 'sash', trim: 0xb5a98c })
    storey(k, a, s, a.y - 1, a.y + 4.1, [{ t: 1.9, w: 2.6, lo: a.y + 0.5, hi: a.y + 2.9, fill: 'shop', trim: black, leaf: black, kind: 1 }, { t: 4.8, w: 1.8, lo: a.y + 0.02, hi: a.y + 2.9, fill: 'doors', trim: black, leaf: 0x4a2a1e, kind: 0 }], 0.38, 613)
    storey(k, a, s, a.y + 4.1, 24.9, w, 0.22, 619)
    hoods(k, a, w, 0xb5a98c, 0.2)
    sills(k, a, w, 0xb5a98c)
    corbel(k, a, darker(s.c, 1.2), 24.6)
    sign(k, a, 'BOURBON', a.f.m, a.y + 3.6, 0.44, black, 0xffa54d)
    a = F(0)
    s = bricks(0xc7b48c)
    shell(k, 0, s, NORTH, 0.3)
    w = run(a, 4, 0.72, a.y + 4.9, a.y + 7, { fill: 'sash', trim: 0x3a3430 })
    storey(k, a, s, a.y - 1, a.y + 4.3, run(a, 4, 1.7, a.y + 0.02, a.y + 2.9, { fill: 'doors', trim: 0x3a2a20, leaf: 0x3a2a20, kind: 0 }), 0.4, 623)
    storey(k, a, s, a.y + 4.3, 25.4, w, 0.22, 631)
    hoods(k, a, w, pale, 0.18)
    sills(k, a, w, pale)
    const M = a.f.m
    crown(a.f, s.c, 25.4, [[0, 1], [0.9, 1], [0.92, 0.4], [M - 1.7, 0.4], [M - 1.68, 0.95], [M - 0.9, 1.05], [M - 0.5, 1.5], [M + 0.5, 1.5], [M + 0.9, 1.05], [M + 1.68, 0.95], [M + 1.7, 0.4], [a.f.length - 0.92, 0.4], [a.f.length - 0.9, 1], [a.f.length, 1]])
    plain(k, 16, stucco(0x6d7274), 0)
    for (const [u, v] of canopyColumns) {
      const [X, Z] = avenue(u, v),
        y = k.ground(X, Z)
      g.cyl(iron, X, (y + 20.6) / 2, Z, 0.07, 20.6 - y, 0, 0, near ? 8 : 4)
    }
    const lip = pair(k, 16, NORTH)
    sign(k, lip, 'ICE COLD BEER', lip.f.m, 21.35, 0.5, 0x2a1c1a, 0xff5a4a, 0.02)
    if (near) for (let t = 0.3; t < lip.f.length; t += 0.4) lamp(lip.x, k.l, t, 20.72, 0.03, 0.1)
    // Neches wall: scattered old windows and an awning.
    const west = pair(k, 0, WEST)
    for (const t of [4, 9, 14, 21, 27, 33]) {
      glazing(west.f, 0x2f3c44, t, west.y + 4.9, west.y + 6.7, 0.05, 0.9, 1, 1, 641 + t)
      if (near) west.f.box(pale, t, west.y + 4.8, 0.06, 1.2, 0.12, 0.16)
    }
    plain(k, 17, stucco(0x3d4144), 0)
    for (const t of [12, 20, 28]) glazing(west.f, 0x28323a, t, west.y + 0.7, west.y + 2.9, 0.05, 2.4, 2, 1, 651 + t)
    plain(k, 15, stucco(0x9a8f7c))
    roofKit(k, 456, 806, 21.2, 4)
    roofKit(k, 512, 811, 20.6, 4)
  },
  // North-east corner of Red River: limestone store of paired lancets, then
  // the six granite arches whose room behind them has lost its roof.
  [cornerId](k) {
    const { g, near } = k
    let a = pair(k, 0, SOUTH),
      s = stone(0xc9ad7c)
    shell(k, 0, stone(0xcdb68b), SOUTH, 0.3)
    const L = a.f.length,
      green = 0x3f7a4a
    const w: Hole[] = [0.17, 0.5, 0.83].flatMap((q) => [-0.55, 0.55].map((o): Hole => ({ t: q * L + o, w: 0.72, lo: a.y + 4.95, hi: a.y + 7, rise: 0.36, fill: 'sash', trim: 0x4a3f30 })))
    // The lobby door keeps its place in the eastern bay.
    const d: Hole[] = [
      { t: 3.4, w: 4.6, lo: a.y + 0.05, hi: a.y + 3.4, fill: 'shop', trim: green, leaf: 0x335c42, kind: 1 },
      { t: 9.6, w: 4.6, lo: a.y + 0.05, hi: a.y + 3.4, fill: 'shop', trim: green, leaf: 0x335c42, kind: 0 },
      { t: 14.6, w: 3, lo: a.y + 0.05, hi: a.y + 3.4, fill: 'shop', trim: green, leaf: 0x335c42, kind: 5 },
      { t: 18.9, w: 2.4, lo: a.y + 0.02, hi: a.y + 3.1, fill: 'doors', trim: black, leaf: 0x7c2f2a, kind: 0 },
    ]
    storey(k, a, s, a.y - 1.3, a.y + 4.1, d, 0.4, 703)
    storey(k, a, s, a.y + 4.1, 23.4, w, 0.26, 709)
    hoods(k, a, w, pale, 0.2, false)
    sills(k, a, w, pale)
    a.f.box(darker(s.c, 1.08), a.f.m, a.y + 4.1, 0.08, L, 0.24, 0.22)
    // Raked green transoms over the two western windows.
    if (near) for (const h of d.slice(0, 2)) {
      for (let i = 0; i <= 8; i++) {
        const t = h.t + (i / 8 - 0.5) * h.w
        a.x.g.quad(a.x.at(t - 0.03, h.hi - 1, 0.45), a.x.at(t + 0.03, h.hi - 1, 0.45), a.x.at(t + 0.03, h.hi, 0.02), a.x.at(t - 0.03, h.hi, 0.02), green)
      }
      for (const [y, e] of [[h.hi - 1, 0.45], [h.hi - 0.5, 0.23]]) a.x.box(green, h.t, y, e, h.w, 0.07, 0.07)
      a.f.g.quad(a.f.at(h.t - h.w / 2, h.hi - 1, 0.42), a.f.at(h.t + h.w / 2, h.hi - 1, 0.42), a.f.at(h.t + h.w / 2, h.hi, 0), a.f.at(h.t - h.w / 2, h.hi, 0), 0x3d4a48)
    }
    // The way into the lobby, lit and hooded so that it can be found.
    a.f.box(0xd78238, 18.9, a.y + 3.4, 0.7, 3, 0.16, 1.4)
    if (near) lamp(a.x, k.l, 18.9, a.y + 3.3, 1.2, 1.6)
    sign(k, a, 'OPEN', 18.9, a.y + 3.85, 0.36, black, 0xffc873, 0.1)
    sign(k, a, 'DANCE HALL', 6.4, a.y + 4.55, 0.42, 0x2b4a35, 0xf5e3b0)
    hang(k, a, 'LIVE', 12.6, a.y + 4.1, 0.4, black, 0xff7a55)
    const west = pair(k, 0, WEST)
    for (const t of [3.5, 9, 14.5, 19.5]) glazing(west.f, 0x2f3c44, t, west.y + 4.7, west.y + 6.2, 0.05, 1, 1, 1, 721 + t)
    mural(k, west.f, 1, 14, west.y + 0.3, west.y + 3.9, [0x2f6f8f, 0xe8d9b5, 0xc8553a, 0x24344f, 0xe0a23e], 2)
    glazing(west.f, 0x28323a, west.f.length - 3.4, west.y + 0.6, west.y + 3.2, 0.05, 4.4, 4, 1, 731)
    a = pair(k, 1, SOUTH)
    s = stone(0xb5a282)
    shell(k, 1, s, SOUTH, 0.2)
    const arches = run(a, 6, 1.55, a.y + 0.02, a.y + 2.35, { rise: 0.775, fill: 'doors', trim: 0x2f62a8, leaf: 0x2f62a8 })
    storey(k, a, s, a.y - 1.4, 18.3, arches, 0.45, 743)
    hoods(k, a, arches, darker(s.c, 1.13), 0.36, false)
    const Q = a.f.length
    crown(a.f, s.c, 18.3, [[0, 0.7], [Q * 0.22, 0.7], [Q * 0.23, 1.5], [Q * 0.4, 1.5], [Q * 0.41, 2.1], [Q * 0.6, 2.1], [Q * 0.61, 1.5], [Q * 0.78, 1.5], [Q * 0.79, 0.7], [Q, 0.7]])
    goose(k, a, [2.5, 6, 9, 12, 15.5], 18.8)
    if (near) for (let i = 0; i < 70; i++) {
      const t = noise(i, 1, 9) * (Q - 1) + 0.5
      a.x.plate(darker(s.c, 0.72 + 0.4 * noise(i, 3, 9)), t, 17.6 + noise(i, 2, 9) * 1.3, 0.05, 0.3 + 0.5 * noise(i, 4, 9), 0.24)
    }
    plain(k, 2, stone(0xa8966f))
    plain(k, 3, bricks(0x7d5a48), 0.35)
    plain(k, 4, stucco(0x8d8f8c), 0)
    const bar = pair(k, 3, WEST)
    for (const t of [3, 12.6]) glazing(bar.f, 0x28323a, t, bar.y + 0.7, bar.y + 2.8, 0.05, 2.8, 3, 1, 751 + t)
    bar.f.plate(0x3a2c26, 8, bar.y + 1.2, 0.05, 1.8, 2.4)
    shades(k, bar, 0x3b3d41, 6.3, 9.7, bar.y + 2.7, 1.3)
    roofKit(k, 551, 757, 23.4, 4)
    if (near) g.cap(k.p[4][0], 16.82, 0x7a776f)
  },
  // Brown brick office court of 1981 with two shallow shop wings on Sixth.
  [liner1]: (k) => wing(k, ['LATE NIGHT', 'ARCADE'], 811),
  [liner2]: (k) => wing(k, ['BARBER', 'HOT DOGS'], 851),
  [officeId](k) {
    const { g, near, p, foot } = k,
      skin = { wall: 0x8a5f48, brick: true, glass: 0x33424a, floor: 4.1, bay: 1.5, band: [0x8a5f48, 1.9, 0.18] as [number, number, number], pier: [0x7a523e, 0.9, 0.24, 7.1] as [number, number, number, number], inset: [3.4, 0.9, 0.8] as [number, number, number] }
    mass(g, p[0], skin, near, 900, foot)
    coping(g, p[0], 0x9b7058, 0.5, near)
    mass(g, p[1], { wall: 0x7d6454, floor: 300 }, near, 9, foot)
    const f = side(g, p[0], NORTH),
      y = pair(k, 0, NORTH).y
    facade(f, y + 0.2, y + 3.6, { wall: 0, glass: 0x3a4a50, floor: 3.4, bay: 1.8 }, near, 930, 14, 28)
    f.box(0x6f4a38, 21, y + 3.9, 1, 14.5, 0.5, 2.2)
    sign(k, pair(k, 0, NORTH), 'OFFICES', 21, y + 3.92, 0.34, null, pale, 2.12)
    roofKit(k, 598, 830, 31.2, 5)
  },
}
function wing(k: Kit, words: string[], seed: number) {
  const { near, p } = k,
    top = p[0][2],
    last = p[0][0].length - 1,
    // Listed corners: long north front and its chamfer.
    front = seed === 811 ? 3 : 4,
    cut = seed === 811 ? 4 : 3,
    s = bricks(0x8f6048)
  shell(k, 0, s, front, 0.4, 0xa07660)
  const a = pair(k, 0, front),
    n = Math.round(a.f.length / 5.2),
    two = top - a.y > 8
  // The pavement falls along the front, so the glass steps with it.
  const holes: Hole[] = []
  for (let i = 0; i < n; i++) {
    const t = ((i + 0.5) * a.f.length) / n,
      [X, , Z] = a.f.at(t, 0, 1),
      y = k.ground(X, Z)
    holes.push({ t, w: 4, lo: y + 0.1, hi: y + 3, fill: i % 3 === 1 ? 'doors' : 'shop', trim: 0x3a2f2a, leaf: i % 2 ? 0x3a2f2a : 0x6b4329, kind: [1, 3, 0, 5, 4][(i + seed) % 5] })
    if (i % 2) shades(k, a, [0x7c2f2a, 0x2f4a42, 0x2c2e33][i % 3], t - 2, t + 2, y + 2.8, 1.3)
    else if (words[i / 2]) sign(k, a, words[i / 2], t, y + 3.65, 0.42, black, [0xffc873, 0x8fe0ff][(i / 2) % 2])
  }
  const mid = a.y + 4.2
  storey(k, a, s, a.y - 1.6, mid, holes, 0.4, seed)
  storey(k, a, s, mid, top, two ? run(a, n * 2, 1.3, mid + 1, mid + 2.9, { fill: 'sash', trim: 0x3a2f2a }) : run(a, n, 3.4, mid + 0.6, mid + 1.8, { fill: 'shop', trim: 0x3a2f2a, leaf: 0x3a2f2a }), 0.22, seed + 9)
  a.f.box(0xb08a70, a.f.m, mid, 0.07, a.f.length, 0.26, 0.2)
  corbel(k, a, 0xa07660, top - 0.3, 0.5)
  for (const e of [0, 1, 2, cut]) {
    if (e === front || e > last) continue
    const f = side(k.g, p[0], e)
    if (e !== cut) facade(f, 15, top - 0.8, { wall: s.c, glass: 0x33424a, floor: 4.1, bay: 1.5, inset: [0.6, 0.6, 1.4] }, near, seed + e, f.length * 0.1, f.length * 0.9)
  }
}
// Changeable letters on a lit box over the walk.
function marquee(k: Kit, { f, x }: Pair, t: number, y: number, w: number, lines: string[]) {
  f.box(0x24262b, t, y + 0.35, 0.75, w, 1.3, 1.5)
  if (!k.near) return
  x.plate(0xf3ead2, t, y + 0.35, 1.515, w - 0.3, 1.02)
  k.l?.quad(x.at(t - w / 2 + 0.15, y - 0.16, 1.512), x.at(t + w / 2 - 0.15, y - 0.16, 1.512), x.at(t + w / 2 - 0.15, y + 0.86, 1.512), x.at(t - w / 2 + 0.15, y + 0.86, 1.512), 0xe9d9ad)
  lines.forEach((s, i) => lettering(x, s, t, y + 0.6 - i * 0.46, 1.525, Math.min(0.36, (w - 0.6) / s.length), 0x1d1e22))
  for (let q = -w / 2 + 0.15; q < w / 2; q += 0.32) for (const h of [y - 0.24, y + 0.94]) lamp(x, k.l, t + q, h, 1.52, 0.1)
}
function flags(k: Kit, { x }: Pair, ts: number[], y: number, c: number) {
  if (!k.near) return
  for (const t of ts) {
    x.box(0xc9b27a, t, y + 0.25, 0.55, 0.035, 0.035, 1.3, -0.6)
    x.g.quad(x.at(t, y - 0.75, 0.55), x.at(t + 0.08, y - 0.6, 1.0), x.at(t, y + 0.58, 1.08), x.at(t, y + 0.1, 0.35), c)
  }
}
// The barriers have stood in traffic grime since the summer of 2025.
const worn = inks.map((c) => [16, 8, 0].reduce((o, b) => o | (Math.round(((c >> b) & 255) * 0.72 + [30, 32, 33][b / 8]) << b), 0))
function street(k: Kit, id: string) {
  for (const b of barriers(id)) {
    const c = Math.cos(b.turn) * 1.5,
      q = Math.sin(b.turn) * 1.5,
      [X, Z] = avenue(b.u, b.v),
      y = k.ground(X, Z)
    const a = worn[b.seed % 6],
      e = worn[(b.seed + 2) % 6]
    // Two sloping faces and a flat top, painted with bands and half discs.
    for (const s of [-1, 1]) {
      const f = face(k.g, b.u - s * c, b.v - s * q, b.u + s * c, b.v + s * q),
        x = face(k.x, b.u - s * c, b.v - s * q, b.u + s * c, b.v + s * q),
        L = f.length,
        on = (g: Face, t: number, h: number, o = 0) => g.at(t, y + h, 0.3 - (h > 0.3 ? 0.13 + (h - 0.3) * 0.1 : h * 0.43) + o)
      f.g.quad(on(f, 0, 0), on(f, L, 0), on(f, L, 0.3), on(f, 0, 0.3), a)
      f.g.quad(on(f, 0, 0.3), on(f, L, 0.3), on(f, L, 0.84), on(f, 0, 0.84), a)
      f.g.quad(f.at(L, y, 0.3), f.at(L, y, -0.01), f.at(L, y + 0.84, -0.01), f.at(L, y + 0.84, 0.12), 0xa9a69c)
      for (let i = 0; i < 4; i++) {
        const t = 0.1 + i * 0.72,
          w = 0.24 + 0.3 * noise(i, b.seed, s),
          lean = 0.55 * (noise(i, b.seed, 4) - 0.35),
          C = worn[(b.seed + i * 2 + 1) % 6]
        x.g.quad(on(x, t, 0.3, 0.012), on(x, Math.min(L, t + w), 0.3, 0.012), on(x, Math.min(L, Math.max(0, t + w + lean)), 0.84, 0.012), on(x, Math.min(L, Math.max(0, t + lean)), 0.84, 0.012), C)
        x.g.quad(on(x, t, 0.02, 0.012), on(x, Math.min(L, t + w), 0.02, 0.012), on(x, Math.min(L, t + w), 0.3, 0.012), on(x, t, 0.3, 0.012), C)
      }
      const m = L * (0.3 + 0.4 * noise(b.seed, 1, s))
      for (let i = 0; i < 8; i += 2) {
        const r = (n: number) => on(x, m + 0.36 * Math.cos((n * Math.PI) / 8), 0.34 + 0.44 * Math.sin((n * Math.PI) / 8), 0.02)
        x.g.quad(on(x, m, 0.34, 0.02), r(i), r(i + 1), r(i + 2), e)
      }
    }
    const f = face(k.g, b.u - c, b.v - q, b.u + c, b.v + q)
    f.g.quad(f.at(0, y + 0.84, 0.12), f.at(f.length, y + 0.84, 0.12), f.at(f.length, y + 0.84, -0.12), f.at(0, y + 0.84, -0.12), 0xb9b6ab)
  }
}
function build(b: Building, g: Batch, x: Batch, ground: Ground, near: boolean, l?: Batch) {
  const { foot, plates } = rows[b.id],
    k: Kit = { g, x, near, l, ground, foot, p: plates }
  builders[b.id](k)
  if (near) street(k, b.id)
}
export function eastSixthDisplays(b: Building, g: Batch, ground: Ground) {
  if (isEastSixth(b.id)) build(b, new Batch(), g, ground, true)
}
export function eastSixthExterior(b: Building, g: Batch, ground: Ground, near: boolean, probe = 0.5, l?: Batch) {
  if (!isEastSixth(b.id)) return
  const start = g.uv.length
  build(b, g, new Batch(), ground, near, near ? l : undefined)
  probeWindows(g, start, probe)
}
