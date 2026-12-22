import { avenue } from './avenuePlan'
import { face, lamp, textured, type Ground } from './brazosFacade'
import { radial, type Face } from './frontage'
import type { Batch, V } from './mesh'
import { display } from './shopGlass'
import {
  bangersId,
  fences,
  houses,
  isRaineyRow,
  poles,
  serviceId,
  sheds,
  tables,
  terraceId,
  trailers,
  yards,
  type House,
} from './raineyRowPlan'
import { lettering } from './rioLetters'
import { glazing, noise, stack, upright } from './towerKit'
import type { Building } from './world'
import { probeWindows } from './windowGrid'

const timber = 0x7b5c41,
  dark = 0x2b2a29,
  steel = 0x8d9293,
  bulb = 0xffd48a,
  pale = 0xece8dc
type Kit = { g: Batch; near: boolean; l?: Batch }

// Front wall of a house with t from left to right as seen from the street,
// d towards the street and negative d into the lot.
function front(g: Batch, h: House): Face {
  const [u, v, U, V] = h.body
  return h.side === 1 ? face(g, u, v, u, V) : face(g, U, V, U, v)
}
const along = (h: House, v: number) => (h.side === 1 ? v - h.body[1] : h.body[3] - v)

// Overlapping boards, one quad. The city shader draws and filters the laps.
const lap = (t: number, y: number) => [1000 + (t + 1) / 3.6, y / 0.17],
  shake = (t: number, y: number) => [1000 + (t + 1) / 0.3, y / 0.21]
// Upright ribs or battens on the wall panel drawn last.
function ribbed(f: Face, pitch: number) {
  const n = 1000 + Math.round(f.length / pitch)
  f.g.uv.splice(-8, 8, 1000, 0.3, n, 0.3, n, 0.7, 1000, 0.7)
}
function siding(f: Face, c: number, lo: number, hi: number, near: boolean, a = 0, b = f.length) {
  f.plate(c, (a + b) / 2, (lo + hi) / 2, 0, b - a, hi - lo)
  if (near) f.g.uv.splice(-8, 8, ...lap(a, lo), ...lap(b, lo), ...lap(b, hi), ...lap(a, hi))
}
export function darker(c: number, k: number) {
  const q = (s: number) => Math.round(((c >> s) & 255) * k) << s
  return q(16) | q(8) | q(0)
}
// Triangle of wall under a gable, in courses so that the boards line up.
function pediment(f: Face, c: number, a: number, b: number, y: number, rise: number, d: number, near: boolean, shingle = false) {
  const m = (a + b) / 2
  f.g.quad(f.at(a, y, d), f.at(b, y, d), f.at(m, y + rise, d), f.at(m, y + rise, d), c)
  if (!near) return
  const at = shingle ? shake : lap
  f.g.uv.splice(-8, 8, ...at(a, y), ...at(b, y), ...at(m, y + rise), ...at(m, y + rise))
}
// Two slopes with the ridge running into the lot, fascias and an underside.
export function gable(f: Face, c: number, trim: number, a: number, b: number, eave: number, rise: number, d0: number, d1: number, near: boolean, metal = false, over = 0.5) {
  const m = (a + b) / 2,
    pitch = rise / (m - a),
    y = eave - over * pitch
  for (const s of [-1, 1]) {
    const e = s < 0 ? a - over : b + over
    const p: V[] = [f.at(e, y + 0.14, d1), f.at(e, y + 0.14, d0), f.at(m, eave + rise + 0.14, d0), f.at(m, eave + rise + 0.14, d1)]
    if (s > 0) f.g.quad(p[1], p[0], p[3], p[2], c)
    else f.g.quad(p[0], p[1], p[2], p[3], c)
    const run = Math.abs(d1 - d0),
      slope = Math.hypot(m - a + over, rise + over * pitch)
    if (!metal) {
      const u = 3000 + run / 0.42,
        v = slope / 0.19
      f.g.uv.splice(-8, 8, 3000, 0, u, 0, u, v, 3000, v)
    } else if (near) {
      const n = Math.round(run / 0.55)
      for (let i = 0; i <= n; i++) {
        const d = d0 + ((d1 - d0) * i) / n
        f.g.quad(f.at(e, y + 0.2, d - 0.03), f.at(e, y + 0.2, d + 0.03), f.at(m, eave + rise + 0.2, d + 0.03), f.at(m, eave + rise + 0.2, d - 0.03), darker(c, 0.8))
      }
    }
    f.g.quad(f.at(e, y, d1), f.at(e, y, d0), f.at(m, eave + rise, d0), f.at(m, eave + rise, d1), darker(trim, 0.72))
    f.g.quad(f.at(e, y - 0.03, d1), f.at(e, y - 0.03, d0), f.at(e, y + 0.16, d0), f.at(e, y + 0.16, d1), trim)
    for (const d of near ? [d0, d1] : [d0])
      f.g.quad(f.at(e, y - 0.05, d + 0.01), f.at(m, eave + rise - 0.05, d + 0.01), f.at(m, eave + rise + 0.18, d + 0.01), f.at(e, y + 0.18, d + 0.01), trim)
  }
  if (near && !metal) f.g.quad(f.at(m - 0.12, eave + rise + 0.15, d1), f.at(m - 0.12, eave + rise + 0.15, d0), f.at(m + 0.12, eave + rise + 0.17, d0), f.at(m + 0.12, eave + rise + 0.17, d1), darker(c, 0.82))
}
export function sash(f: Face, trim: number, t: number, lo: number, w: number, h: number, near: boolean, s: number, d = 0.02) {
  if (near) {
    f.plate(trim, t, lo + h / 2, d + 0.03, w + 0.26, h + 0.26)
    f.box(trim, t, lo - 0.14, d + 0.09, w + 0.4, 0.07, 0.16)
  }
  glazing(f, 0x33434c, t, lo, lo + h, d + 0.05, w, Math.max(1, Math.round(w / 0.9)), 1, s)
  if (near) {
    f.plate(trim, t, lo + h / 2, d + 0.075, w, 0.055)
    if (w > 1.3) f.plate(trim, t, lo + h / 2, d + 0.075, 0.09, h)
  }
}
function door(f: Face, c: number, trim: number, t: number, y: number, near: boolean, d = 0.02) {
  f.plate(trim, t, y + 1.12, d + 0.03, 1.24, 2.3)
  f.plate(c, t, y + 1.05, d + 0.05, 0.96, 2.08)
  if (!near) return
  f.plate(0x3a4850, t, y + 1.6, d + 0.06, 0.6, 0.72)
  for (const s of [-0.22, 0.22]) f.plate(darker(c, 0.75), t + s, y + 0.66, d + 0.06, 0.34, 0.8)
  f.box(0xb8a468, t + 0.38, y + 1.02, d + 0.09, 0.05, 0.14, 0.07)
}
// A run of festoon lamps with sagging cable between two points.
export function festoon(k: Kit, p: V, q: V, sag = 0.5, pitch = 0.75) {
  if (!k.near) return
  const n = Math.max(2, Math.round(Math.hypot(q[0] - p[0], q[2] - p[2]) / pitch)),
    at = (i: number): V => {
      const t = i / n
      return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - sag * 4 * t * (1 - t), p[2] + (q[2] - p[2]) * t]
    }
  for (let i = 0; i < n; i++) {
    const a = at(i),
      b = at(i + 1)
    k.g.quad(a, b, [b[0], b[1] + 0.022, b[2]], [a[0], a[1] + 0.022, a[2]], 0x1d1d1d)
    // Two crossed diamonds read as a round bulb at a fifth of the triangles.
    if (i && k.l)
      for (const [e, o] of [[0.034, 0], [0, 0.034]])
        k.l.quad([a[0] - e, a[1] - 0.07, a[2] - o], [a[0], a[1] - 0.12, a[2]], [a[0] + e, a[1] - 0.07, a[2] + o], [a[0], a[1] - 0.02, a[2]], bulb)
  }
}
function board(k: Kit, f: Face, word: string, t: number, y: number, d: number, size: number, c = dark, ink = 0xf4e6c4) {
  const w = word.length * size + 0.5
  f.box(c, t, y, d, w, size * 1.7, 0.08)
  lettering(f, word, t, y, d + 0.05, size, ink, k.near ? k.l : undefined)
}
function bench(k: Kit, [u, v, y, shade]: [number, number, number, number], seed: number, dining = false) {
  if (!k.near) return
  const { g } = k,
    f = face(g, u - 1, v, u + 1, v),
    over = !dining && noise(seed, u, v) > 0.83
  const c = noise(u, v, 1) > 0.5 ? 0x8d6b48 : 0x7c6249
  if (over) {
    // One table lies on its side where the evening ended.
    f.box(c, 1, y + 0.42, 0, 1.9, 0.78, 0.07)
    f.box(c, 1, y + 0.3, 0.62, 1.9, 0.27, 0.05)
    for (const t of [0.35, 1.65]) f.box(c, t, y + 0.42, 0.34, 0.09, 0.09, 0.7)
    return
  }
  for (const d of [-0.28, 0, 0.28]) f.box(c, 1, y + 0.75, d, 1.9, 0.05, 0.26)
  for (const d of [-0.72, 0.72]) f.box(c, 1, y + 0.45, d, 1.9, 0.05, 0.27)
  for (const t of [0.35, 1.65]) {
    f.box(darker(c, 0.8), t, y + 0.42, 0, 0.09, 0.08, 1.5)
    for (const s of [-1, 1]) f.box(darker(c, 0.8), t, y + 0.37, s * 0.42, 0.08, 0.86, 0.08, -s * 0.42)
  }
  if (!shade) return
  f.box(0x5a4632, 1, y + 1.3, 0, 0.06, 2.6, 0.06)
  const [x, , z] = f.at(1, 0, 0)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      b = ((i + 1) * Math.PI) / 4,
      r = 1.55
    g.quad([x + r * Math.cos(a), y + 2.18, z + r * Math.sin(a)], [x + r * Math.cos(b), y + 2.18, z + r * Math.sin(b)], [x, y + 2.68, z], [x, y + 2.68, z], i % 2 ? shade : darker(shade, 0.88))
  }
}
function porch(k: Kit, h: House, f: Face, ground: Ground) {
  const { near } = k,
    [v0, v1, depth, own] = h.porch!,
    a = Math.min(along(h, v0), along(h, v1)),
    b = Math.max(along(h, v0), along(h, v1)),
    m = (a + b) / 2,
    y = h.floor,
    [x, , z] = f.at(m, 0, depth + 0.4),
    low = ground(x, z)
  f.box(0x8d8a82, m, (y + low - 0.5) / 2, depth / 2, b - a, y - low + 0.5, depth)
  if (near) {
    f.g.quad(f.at(a, y + 0.02, depth), f.at(b, y + 0.02, depth), f.at(b, y + 0.02, 0), f.at(a, y + 0.02, 0), 0x857562)
    f.g.uv.splice(-8, 8, ...lap(a, depth * 0.71), ...lap(b, depth * 0.71), ...lap(b, 0), ...lap(a, 0))
  }
  // Tapered posts on masonry piers.
  const beam = y + (own ? 2.55 : 2.4)
  for (const t of b - a > 7.5 ? [a + 0.35, m, b - 0.35] : [a + 0.35, b - 0.35]) {
    f.box(darker(h.wall, 0.86), t, y + 0.45, depth - 0.3, 0.5, 0.9, 0.5)
    f.box(h.trim, t, y + 0.93, depth - 0.3, 0.58, 0.07, 0.58)
    f.box(h.trim, t, (y + 0.95 + beam) / 2, depth - 0.3, 0.3, beam - y - 0.95, 0.3)
  }
  f.box(h.trim, m, beam + 0.12, depth - 0.3, b - a + 0.2, 0.26, 0.24)
  if (own) {
    const rise = (b - a) * 0.27
    gable(f, h.roof, h.trim, a, b, beam + 0.24, rise, depth + 0.35, -2.2, near, h.metal, 0.4)
    pediment(f, h.wall, a, b, beam + 0.24, rise, depth - 0.2, near, h.shingled)
    if (h.sign) board(k, f, h.sign, m, beam + 0.24 + rise * 0.3, depth - 0.1, Math.min(0.36, ((b - a) * 0.62) / h.sign.length))
    festoon(k, f.at(a - 0.3, beam + 0.05, depth + 0.4), f.at(m, beam + rise + 0.1, depth + 0.4), 0.12, 0.6)
    festoon(k, f.at(m, beam + rise + 0.1, depth + 0.4), f.at(b + 0.3, beam + 0.05, depth + 0.4), 0.12, 0.6)
  } else {
    const back = y + h.eave + 0.25
    f.g.quad(f.at(a - 0.35, beam + 0.2, depth + 0.35), f.at(b + 0.35, beam + 0.2, depth + 0.35), f.at(b + 0.35, back + 0.35, -0.1), f.at(a - 0.35, back + 0.35, -0.1), h.roof)
    if (!h.metal) f.g.uv.splice(-8, 8, 3000, 0, 3000 + (b - a) / 0.42, 0, 3000 + (b - a) / 0.42, depth / 0.19, 3000, depth / 0.19)
    f.g.quad(f.at(a - 0.35, beam + 0.12, depth + 0.35), f.at(b + 0.35, beam + 0.12, depth + 0.35), f.at(b + 0.35, back + 0.27, -0.1), f.at(a - 0.35, back + 0.27, -0.1), darker(h.trim, 0.7))
    f.plate(h.trim, m, beam + 0.17, depth + 0.36, b - a + 0.7, 0.18)
    if (h.sign) board(k, f, h.sign, m, beam + 0.12, depth + 0.42, 0.32)
    festoon(k, f.at(a, beam, depth + 0.2), f.at(b, beam, depth + 0.2), 0.2, 0.6)
  }
  if (!near) return
  // Rails either side of the steps.
  for (const [s, e] of [
    [a + 0.6, m - 0.8],
    [m + 0.8, b - 0.6],
  ]) {
    if (e - s < 0.5) continue
    f.box(h.trim, (s + e) / 2, y + 0.86, depth - 0.3, e - s, 0.06, 0.09)
    f.box(h.trim, (s + e) / 2, y + 0.18, depth - 0.3, e - s, 0.05, 0.05)
    for (let t = s; t <= e; t += 0.15) f.plate(h.trim, t, y + 0.52, depth - 0.3, 0.035, 0.66)
  }
  const steps = Math.max(1, Math.ceil((y - low) / 0.17))
  for (let i = 0; i < steps; i++) {
    const h = y - 0.17 * i - 0.06,
      d = depth + 0.33 + i * 0.3
    f.plate(0x8a867d, m, h - 0.085, d, 1.5, 0.17)
    f.g.quad(f.at(m - 0.75, h, d), f.at(m + 0.75, h, d), f.at(m + 0.75, h, d - 0.34), f.at(m - 0.75, h, d - 0.34), 0x9c988e)
  }
  if (k.l) lamp(f, k.l, m, beam - 0.05, depth / 2, 0.24)
}
function house(k: Kit, h: House, ground: Ground, seed: number) {
  const { g, near } = k,
    [u, v, U, V] = h.body,
    f = front(g, h),
    depth = U - u,
    y = h.floor,
    top = y + h.eave
  const sides = [face(g, u, v, u, V), face(g, u, V, U, V), face(g, U, V, U, v), face(g, U, v, u, v)]
  sides.forEach((s, i) => {
    siding(s, h.wall, y - 0.1, top, near)
    s.plate(0x77736a, s.m, y - 0.75, 0.01, s.length, 1.35)
    if (near) for (const t of [0.06, s.length - 0.06]) s.plate(h.trim, t, (y + top) / 2, 0.03, 0.13, h.eave)
    // Windows along the flanks and rear.
    if (i % 2) for (let t = 2.2; t < s.length - 1.4; t += 3.5) sash(s, h.trim, t, y + 0.95, 1, 1.5, near, seed + i * 40 + Math.floor(t))
  })
  gable(f, h.roof, h.trim, 0, f.length, top, h.rise, 0.55, -depth - 0.45, near, h.metal)
  pediment(f, h.shingled ? 0x6e4b33 : h.wall, 0, f.length, top, h.rise, 0.01, near, h.shingled)
  const rear = h.side === 1 ? sides[2] : sides[0]
  pediment(rear, h.wall, 0, rear.length, top, h.rise, 0.01, false)
  // Louvred attic vent.
  if (near) {
    const m = f.m,
      a = top + h.rise * 0.42
    f.plate(h.trim, m, a, 0.05, 1.3, 0.72)
    for (let j = 0; j < 5; j++) f.plate(darker(h.trim, 0.6), m, a - 0.22 + j * 0.11, 0.06, 1.08, 0.045)
  }
  const p = h.porch
  if (p) {
    const a = Math.min(along(h, p[0]), along(h, p[1])),
      b = Math.max(along(h, p[0]), along(h, p[1])),
      m = (a + b) / 2
    porch(k, h, f, ground)
    door(f, h.door, h.trim, m + 0.1, y, near)
    sash(f, h.trim, (a + m) / 2 - 0.3, y + 0.8, 1.1, 1.5, near, seed + 3)
    if (b - a > 6) sash(f, h.trim, (b + m) / 2 + 0.3, y + 0.8, 1.1, 1.5, near, seed + 5)
    // A picture window beside a porch that does not span the front.
    const [s, e] = a > f.length - b ? [0, a] : [b, f.length]
    if (e - s > 3) sash(f, h.trim, (s + e) / 2, y + 0.75, Math.min(2.6, e - s - 1.2), 1.7, near, seed + 9)
    if (h.number && near) lettering(f, h.number, m + 0.1, y + 2.36, 0.06, 0.2, dark)
    if (near && k.l) f.box(bulb, m + 1, y + 1.9, 0.1, 0.13, 0.22, 0.13)
  } else if (h.sign) {
    door(f, h.door, h.trim, f.m, y, near)
    sash(f, h.trim, f.m - 1.6, y + 0.9, 1.1, 1.4, near, seed)
    board(k, f, h.sign, f.m, top - 0.1, 0.2, 0.28)
  } else {
    // Service building: a wide roller door and hood.
    f.plate(darker(h.door, 0.8), f.m, y + 1.25, 0.03, Math.min(3, f.length - 2), 2.5)
    if (near) for (let j = 0; j < 12; j++) f.plate(darker(h.door, 1.4), f.m, y + 0.2 + j * 0.2, 0.04, Math.min(3, f.length - 2), 0.03)
  }
}
// The big sausage hall: half dining room, half open timber shed.
function hall(k: Kit) {
  const { g, near } = k,
    h = houses[bangersId],
    [u, v, U, V] = h.body,
    f = face(g, u, v, u, V),
    y = h.floor,
    top = y + h.eave,
    deep = U - u,
    split = 9.8
  gable(f, h.roof, h.trim, 0, f.length, top, h.rise, 1.4, -deep - 0.4, near, false, 0.8)
  pediment(f, 0x6b4931, 0, f.length, top, h.rise, 0.02, near, true)
  const back = face(g, U, V, U, v)
  pediment(back, h.wall, 0, back.length, top, h.rise, 0, false)
  siding(back, h.wall, y - 0.6, top, near)
  const south = face(g, u, V, U, V),
    north = face(g, U, v, 676.4, v),
    inner = face(g, U, 1623.8, u, 1623.8),
    rear = face(g, 676.4, v, 676.4, 1623.8)
  for (const s of [south, north, inner, rear]) siding(s, h.wall, y - 0.6, top, near)
  for (let t = 3; t < south.length - 2; t += 4.4) sash(south, h.trim, t, y + 0.95, 1.2, 1.5, near, 31 + t)
  for (const t of [18, 22.4, 26]) sash(inner, h.trim, t, y + 0.9, 1.7, 1.7, near, 51 + t)
  // Boarded wall and door of the dining room on the street.
  siding(f, h.wall, y - 0.6, top, near, split, f.length)
  sash(f, h.trim, 18.4, y + 0.8, 1.7, 1.6, near, 77)
  door(f, h.door, h.trim, 13.6, y, near)
  lettering(f, '79', 13.6, y + 2.42, 0.08, 0.24, pale)
  // Smaller gabled porch in front of the door.
  const a = 10.4,
    b = 18,
    m = (a + b) / 2
  gable(f, h.roof, h.trim, a, b, y + 2.8, 2.3, 4.2, 0, near, false, 0.6)
  pediment(f, 0x6b4931, a, b, y + 2.8, 2.3, 3.7, near, true)
  for (const t of [a + 0.4, b - 0.4]) {
    f.box(h.trim, t, y + 0.5, 3.6, 0.85, 1.2, 0.85)
    f.box(h.trim, t, y + 1.9, 3.6, 0.55, 1.9, 0.55)
  }
  f.box(h.trim, m, y + 2.75, 3.6, b - a, 0.3, 0.3)
  f.box(0x8d8a82, m, y - 0.25, 2, b - a, 0.5, 4)
  // Upright sign in the gable, lit from both sides.
  const word = 'BEER'
  f.box(dark, m, y + 3.5, 4, 0.52, 2.2, 0.3)
  for (let i = 0; i < word.length; i++) lettering(f, word[i], m, y + 4.25 - i * 0.48, 4.17, 0.4, 0xf4e6c4, near ? k.l : undefined)
  // Posts, ties and a hanging host board along the open hall.
  for (const d of [0.9, -4.4, -9.6, -14.8])
    for (const t of [0.15, split - 0.3]) {
      if (t > 1 && d < -1) continue
      f.box(h.trim, t, y + h.eave / 2 - 0.1, d, 0.26, h.eave + 0.2, 0.26)
      if (near) f.box(timber, t + (t < 1 ? 0.5 : -0.5), top - 0.5, d, 1.3, 0.14, 0.14, 0, t < 1 ? -0.75 : 0.75)
    }
  for (const q of [top - 0.12, top - 0.95]) {
    f.box(timber, split / 2, q, 0.9, split, 0.28, 0.2)
    if (near) f.box(timber, 0.15, q, -7.3, 0.18, 0.24, 16.4)
  }
  if (!near) return
  for (const d of [-2.2, -5.8, -9.4, -13]) festoon(k, f.at(0.4, top - 0.2, d), f.at(split - 0.4, top - 0.2, d), 0.35, 0.9)
  festoon(k, f.at(-0.7, top - 0.5, 1.45), f.at(f.m, top + h.rise, 1.45), 0.05, 0.42)
  festoon(k, f.at(f.m, top + h.rise, 1.45), f.at(f.length + 0.7, top - 0.5, 1.45), 0.05, 0.42)
  board(k, f, 'HOST', 2.6, y + 2.5, 1.06, 0.34, pale, 0x9a2a22)
  for (const t of [2.1, 3.1]) f.plate(dark, t, y + 2.95, 1.06, 0.03, 0.45)
  // Barrels, planters and a tap wall at the back of the hall.
  for (const [t, d] of [
    [1.2, 2.6],
    [8.6, 2.4],
    [9.2, -3],
  ]) {
    const [x, , z] = f.at(t, 0, d)
    g.cyl(0x7a5a3a, x, y + 0.45, z, 0.34, 0.9)
    for (const r of [0.2, 0.7]) g.cyl(0x55585a, x, y + r, z, 0.355, 0.06)
    g.oval(0x4d6b32, x, y + 1.05, z, 0.42, 0.3, 0.42, 0, 0, 0, true)
    for (let i = 0; i < 5; i++) g.oval(0xb8475a, x + 0.3 * Math.sin(i * 2.4), y + 1.24, z + 0.3 * Math.cos(i * 2.4), 0.08, 0.07, 0.08, 0, 0, 0, true)
  }
  const bar = face(g, 676.4, 1614.6, 676.4, 1623.4)
  bar.box(0x5a4030, bar.m, y + 0.55, 0.9, 7.6, 1.1, 0.7)
  bar.box(0x9a7448, bar.m, y + 1.12, 0.95, 7.9, 0.07, 0.95)
  bar.plate(0x8d9293, bar.m, y + 1.8, 0.05, 6, 0.7)
  for (let i = 0; i < 24; i++) bar.box(i % 3 ? 0x2f3b42 : 0xc49a3e, 1.6 + i * 0.24, y + 1.78, 0.14, 0.05, 0.3, 0.05)
}
// Two storeys in steel and timber with a roof bar.
function terrace(k: Kit) {
  const { g, near } = k,
    f = face(g, 658.8, 1580, 658.8, 1595.4),
    sides = [f, face(g, 658.8, 1595.4, 687.6, 1595.4), face(g, 687.6, 1595.4, 687.6, 1580), face(g, 687.6, 1580, 658.8, 1580)]
  for (const [i, s] of sides.entries()) {
    textured(s, 0x5b5c5a, s.m, 8.5, 18.6, 0, s.length)
    s.plate(timber, s.m, 14.95, 0.06, s.length, 0.5)
    s.plate(darker(timber, i ? 0.8 : 1), s.m, 16.9, 0.08, s.length, 3.4)
    if (near) ribbed(s, 0.3)
    if (i) for (let t = 3; t < s.length - 2; t += 5) glazing(s, 0x3a4a52, t, 15.8, 17.8, 0.14, 2.4, 2, 1, 90 + t + i * 31)
  }
  g.cap([avenue(658.8, 1580), avenue(658.8, 1595.4), avenue(687.6, 1595.4), avenue(687.6, 1580)], 18.6, 0x857562)
  // Folding glass below, a balcony over it.
  glazing(f, 0x384750, f.m, 11.4, 14.5, 0.1, 14.2, 9, 1, 700)
  for (let i = 0; i <= 6; i++) upright(f, dark, 0.6 + i * 2.36, 11, 14.7, 0.2, 0.12, near)
  stack(f, 14.75, 17.9, 3.2, f.m, 14.8, 1.8, 0x6d6e6c, 0x45484a, near)
  for (const t of [0.6, 7.7, 14.8]) f.box(dark, t, 12.9, 1.7, 0.16, 4.2, 0.16)
  glazing(f, 0x384750, f.m, 15.4, 18, 0.16, 9, 5, 1, 730)
  board(k, f, 'ROOFTOP', f.m, 18.25, 0.3, 0.5)
  for (const s of sides) {
    s.box(dark, s.m, 19.66, -0.1, s.length, 0.07, 0.07)
    if (near) for (let t = 0.05; t < s.length; t += 1.2) s.box(dark, t, 19.1, -0.1, 0.05, 1.1, 0.05)
  }
  for (const [a, b, c, d] of [
    [672, 1583, 672, 1594.6],
    [672, 1594.6, 686, 1594.6],
    [686, 1594.6, 686, 1583],
    [686, 1583, 672, 1583],
  ]) {
    const s = face(g, a, b, c, d)
    s.plate(0x6d6257, s.m, 20.2, 0, s.length, 3.2)
    s.plate(dark, s.m, 21.8, 0.3, s.length + 0.6, 0.24)
  }
  g.cap([avenue(671.7, 1582.7), avenue(671.7, 1594.9), avenue(686.3, 1594.9), avenue(686.3, 1582.7)], 21.92, 0x9b9c99)
  for (const v of [1582, 1586, 1590, 1594]) {
    const p = avenue(659.4, v),
      q = avenue(671.6, v)
    festoon(k, [p[0], 21.4, p[1]], [q[0], 21.6, q[1]], 0.4, 0.85)
  }
  if (near) for (const v of [1580.4, 1595]) for (const u of [659.2, 665.4]) {
    const [x, z] = avenue(u, v)
    g.box(dark, x, 20.1, z, 0.09, 3, 0.09)
  }
}
function trailer(k: Kit, [u, v, w, y, way, c, word]: [number, number, number, number, 1 | -1, number, string]) {
  const { g, near } = k,
    f = way === 1 ? face(g, u - w / 2, v + 1.15, u + w / 2, v + 1.15) : face(g, u + w / 2, v - 1.15, u - w / 2, v - 1.15)
  f.box(c, f.m, y + 1.7, -1.15, w, 2.2, 2.3)
  f.box(0xe6e3da, f.m, y + 2.84, -1.15, w + 0.04, 0.1, 2.34)
  if (!near) return
  f.plate(darker(c, 0.7), f.m, y + 0.82, 0.01, w, 0.4)
  f.box(0x3c3e3f, f.m, y + 0.5, -1.15, w - 0.2, 0.2, 1.9)
  for (const t of [w * 0.42, w * 0.6]) {
    radial(f, 0x1d1e1f, t, y + 0.36, 0.05, 0.36, 0.36)
    radial(f, 0xa9acad, t, y + 0.36, 0.07, 0.17, 0.17)
  }
  // Serving hatch, propped shutter, counter and menu.
  const s = Math.min(3, w * 0.56),
    t = w * 0.44
  f.plate(0x241f1b, t, y + 1.9, 0.015, s, 1.05)
  f.plate(0x7c6a50, t, y + 2.05, 0.02, s - 0.2, 0.5)
  if (k.l) f.plate(0xffd9a0, t, y + 2.33, 0.03, s - 0.3, 0.07, k.l)
  g.quad(f.at(t - s / 2, y + 2.45, 0.02), f.at(t + s / 2, y + 2.45, 0.02), f.at(t + s / 2, y + 2.95, 1), f.at(t - s / 2, y + 2.95, 1), darker(c, 0.9))
  f.box(0xb5b8b8, t, y + 1.33, 0.2, s + 0.1, 0.05, 0.4)
  f.box(dark, w * 0.86, y + 1.9, 0.04, 0.8, 1.1, 0.04)
  for (let i = 0; i < 6; i++) f.plate(0xd8d2c2, w * 0.86, y + 2.3 - i * 0.16, 0.07, 0.56 - 0.1 * (i % 3), 0.035)
  lettering(f, word, t, y + 2.63, 0.05, 0.3, 0xf6efdd, k.l)
  f.box(0x9a9c9c, -0.5, y + 0.55, -1.15, 1, 0.1, 0.12)
  const [x, , z] = f.at(-0.4, 0, -0.8)
  for (const d of [0, 0.4]) g.cyl(0xe8e6de, x + d, y + 0.85, z, 0.16, 0.7)
}
// Loose surfaces follow the ground in two-metre squares.
function drape(g: Batch, ground: Ground, [u, v, U, V]: [number, number, number, number], c: number, brick: boolean) {
  const n = Math.ceil((U - u) / 2),
    m = Math.ceil((V - v) / 2),
    first = g.pos.length / 3
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const a = u + ((U - u) * i) / n,
        b = v + ((V - v) * j) / m,
        [x, z] = avenue(a, b)
      g.vertex(x, ground(x, z) + 0.075, z, c, brick ? 1000 + (a - u) / 0.23 : 22000 + a - u, brick ? (b - v) / 0.11 : b - v)
      if (i && j) {
        const q = first + j * (n + 1) + i
        g.idx.push(q - n - 2, q - 1, q, q - n - 2, q, q - n - 1)
      }
    }
}
function grounds(k: Kit, id: string, ground: Ground) {
  const { g, near } = k
  for (const [r, y, kind] of yards[id] ?? []) {
    if (kind !== 1) {
      drape(g, ground, r, kind ? 0x8c6757 : 0xa89d8a, kind === 2)
      continue
    }
    const [u, v, U, V] = r,
      first = g.pos.length / 3
    g.cap([avenue(u, v), avenue(u, V), avenue(U, V), avenue(U, v)], y, 0x8a7359)
    g.uv.splice(2 * first, 8, 3000, 0, 3000, (V - v) / 0.15, 3000 + (U - u) / 2.6, (V - v) / 0.15, 3000 + (U - u) / 2.6, 0)
    for (const s of [face(g, u, v, u, V), face(g, u, V, U, V), face(g, U, V, U, v), face(g, U, v, u, v)])
      s.plate(0x5f4d3b, s.m, y - 0.6, 0, s.length, 1.2)
  }
  for (const [i, t] of (tables[id] ?? []).entries()) {
    const [x, z] = avenue(t[0], t[1])
    bench(k, [t[0], t[1], t[2] || ground(x, z) + 0.08, t[3]], i + 1, id === bangersId)
  }
  for (const [u, v, U, V, y, picket] of fences[id] ?? []) {
    const f = face(g, u, v, U, V),
      c = picket ? pale : 0xb79a72
    if (!near) {
      f.plate(c, f.m, y + 0.55, 0, f.length, 0.9)
      continue
    }
    for (const h of [0.3, 0.86]) f.box(c, f.m, y + h, -0.05, f.length, 0.08, 0.04)
    for (let t = 0.08; t < f.length; t += 0.155) {
      const a = t - 0.05,
        b = t + 0.05,
        h = picket ? 1 : 1.1
      g.quad(f.at(a, y - 0.1, 0), f.at(b, y - 0.1, 0), f.at(b, y + h, 0), f.at(a, y + h, 0), c)
      if (picket) g.quad(f.at(a, y + h, 0), f.at(b, y + h, 0), f.at(t, y + h + 0.09, 0), f.at(t, y + h + 0.09, 0), c)
    }
    for (let t = 0; t <= f.length + 0.1; t += Math.max(1.6, f.length / Math.max(1, Math.round(f.length / 2)))) f.box(c, t, y + 0.5, -0.05, 0.1, 1.2, 0.1)
  }
}
// Strings of lamps across the food court and the street-side yards.
const spans: Record<string, [number, number, number, number, number][]> = {
  '533744': [
    [653.4, 1670, 672, 1682.8, 12.4],
    [672, 1682.8, 691.4, 1670.4, 12.4],
    [653.4, 1682.8, 672, 1670, 12.4],
    [672, 1670, 691.4, 1682.8, 12.4],
    [653.4, 1670, 691.4, 1670.4, 12.4],
  ],
  '654535': [
    [653.2, 1573, 662, 1578.4, 14.8],
    [653.2, 1578.4, 662, 1573, 14.8],
  ],
  '612499': [[652.8, 1662.4, 660.8, 1667.4, 12]],
  '683606': [[634, 1537.2, 626.6, 1541.2, 15.8]],
  '463549': [
    [636, 1633.8, 630, 1638.8, 12.2],
    [630, 1633.8, 636, 1638.8, 12.2],
  ],
}
function service(k: Kit) {
  const tops: V[] = []
  for (const [i, [u, v, y]] of poles.entries()) {
    const [x, z] = avenue(u, v)
    k.g.cyl(0x6a5744, x, y + 5, z, 0.15, 10.6, 0.008 * (i % 3), 0, k.near ? 10 : 5)
    const f = face(k.g, u - 1.1, v, u + 1.1, v)
    f.box(0x6a5744, 1.1, y + 9.5, 0.16, 2.2, 0.12, 0.1)
    if (k.near) for (const t of [0.12, 0.7, 1.5, 2.08]) f.box(0x8fa3a0, t, y + 9.64, 0.16, 0.08, 0.16, 0.08)
    if (k.near && i % 3 === 1) {
      const [a, b] = avenue(u + 0.42, v)
      k.g.cyl(0x8d9293, a, y + 8.2, b, 0.27, 1)
    }
    tops.push([x, y + 9.7, z])
  }
  if (!k.near) return
  for (let i = 1; i < tops.length; i++)
    for (const s of [-1, -0.4, 0.4, 1, 0.1]) {
      const low = s === 0.1 ? 2.6 : 0,
        [ox, oz] = avenue(s, 0),
        p = tops[i - 1],
        q = tops[i]
      for (let j = 0; j < 8; j++) {
        const at = (t: number): V => [p[0] + (q[0] - p[0]) * t + ox, p[1] + (q[1] - p[1]) * t - low - 3 * t * (1 - t), p[2] + (q[2] - p[2]) * t + oz]
        const a = at(j / 8),
          b = at((j + 1) / 8),
          w = low ? 0.05 : 0.025
        k.g.quad(a, b, [b[0], b[1] + w, b[2]], [a[0], a[1] + w, a[2]], 0x222324)
      }
    }
}
export function raineyRowExterior(b: Building, g: Batch, ground: Ground, near: boolean, probe = 0.5, l?: Batch) {
  if (!isRaineyRow(b.id)) return
  const start = g.uv.length,
    k: Kit = { g, near, l: near ? l : undefined },
    seed = Number(b.id.slice(-3))
  if (b.id === bangersId) hall(k)
  else if (b.id === terraceId) terrace(k)
  else if (houses[b.id]) house(k, houses[b.id], ground, seed)
  else if (sheds[b.id]) {
    const [[u, v, U, V], lo, top, c] = sheds[b.id]
    for (const [i, s] of [face(g, u, v, u, V), face(g, u, V, U, V), face(g, U, V, U, v), face(g, U, v, u, v)].entries()) {
      s.plate(c, s.m, (lo + top) / 2, 0, s.length, top - lo)
      if (near) ribbed(s, 0.24)
      s.plate(steel, s.m, top, 0.06, s.length + 0.12, 0.16)
      if (i === 2 && s.length > 3) s.plate(darker(c, 0.5), s.m, lo + 1.7, 0.03, 1.1, 2.3)
    }
    g.cap([avenue(u, v), avenue(u, V), avenue(U, V), avenue(U, v)], top, 0x9b9c99)
  } else if (trailers[b.id]) trailer(k, trailers[b.id])
  if (near) grounds(k, b.id, ground)
  for (const [u, v, U, V, y] of near ? (spans[b.id] ?? []) : []) {
    const p = avenue(u, v),
      q = avenue(U, V)
    festoon(k, [p[0], y, p[1]], [q[0], y, q[1]], 0.7, 0.8)
    for (const [x, z] of [p, q]) g.box(0x4a4036, x, y - 2, z, 0.1, 4.2, 0.1)
  }
  if (b.id === serviceId) service(k)
  probeWindows(g, start, probe)
}
export function raineyRowDisplays(b: Building, g: Batch) {
  const h = houses[b.id]
  if (!h?.sign || !h.porch || b.id === bangersId) return
  const f = front(g, h),
    a = Math.min(along(h, h.porch[0]), along(h, h.porch[1])),
    c = Math.max(along(h, h.porch[0]), along(h, h.porch[1])),
    m = (a + c) / 2
  f.plate(0x6b8496, (a + m) / 2 - 0.3, h.floor + 1.55, 0.082, 1.06, 1.44)
  display(g, 5, 1.06, Number(b.id.slice(-2)))
}
