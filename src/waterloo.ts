import { avenue, inAvenue } from './avenuePlan'
import { face, side, textured, type Ground } from './brazosFacade'
import { wall, type Face } from './frontage'
import type { Batch, V } from './mesh'
import { darker } from './raineyRow'
import { lettering } from './rioLetters'
import { glazing, noise } from './towerKit'
import {
  bridgeWidth,
  canopy,
  columns,
  creekBridge,
  drum,
  inletPlates,
  isWaterloo,
  lawns,
  plaza,
  pond,
  pondLevel,
  service,
  skywalk,
  stage,
  terraceRing,
  walks,
  weirs,
  walkWidth,
  woodchips,
} from './waterlooPlan'
import type { Building, Point } from './world'
import { probeWindows } from './windowGrid'

const pale = 0xd8cfbd,
  steel = 0x4c5a68,
  white = 0xf1f0ea,
  concrete = 0xaaa496,
  grass = 0x5b6b37,
  grit = 22000

// Even steps along a line, with the unit normal at each.
function steps(line: [number, number, number?][], pitch: number) {
  const out: { x: number; z: number; y: number; nx: number; nz: number; s: number }[] = []
  let s = 0
  for (let i = 1; i < line.length; i++) {
    const [a, b, p = 0] = line[i - 1],
      [c, d, q = 0] = line[i],
      l = Math.hypot(c - a, d - b),
      n = Math.max(1, Math.round(l / pitch))
    for (let j = i === 1 ? 0 : 1; j <= n; j++) {
      const t = j / n
      out.push({ x: a + (c - a) * t, z: b + (d - b) * t, y: p + (q - p) * t, nx: 0, nz: 0, s: s + l * t })
    }
    s += l
  }
  out.forEach((p, i) => {
    const a = out[Math.max(0, i - 1)],
      b = out[Math.min(out.length - 1, i + 1)],
      l = Math.hypot(b.x - a.x, b.z - a.z) || 1
    p.nx = -(b.z - a.z) / l
    p.nz = (b.x - a.x) / l
  })
  return out
}
// Chaikin corner cutting, keeping the ends.
export function smooth<T extends number[]>(line: T[], passes = 2): T[] {
  for (; passes > 0; passes--) {
    const next: T[] = [line[0]]
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1],
        b = line[i]
      next.push(a.map((v, k) => v * 0.75 + b[k] * 0.25) as T, a.map((v, k) => v * 0.25 + b[k] * 0.75) as T)
    }
    next.push(line[line.length - 1])
    line = next
  }
  return line
}
function ribbon(g: Batch, ground: Ground, line: [number, number][], w: number, c: number, lift: number, near: boolean) {
  const rows = steps(smooth(line), near ? 1.6 : 6),
    across = near ? Math.max(2, Math.ceil(w / 2)) : 1,
    first = g.pos.length / 3
  rows.forEach((p, i) => {
    for (let k = 0; k <= across; k++) {
      const d = (k / across - 0.5) * w,
        x = p.x + p.nx * d,
        z = p.z + p.nz * d
      g.vertex(x, ground(x, z) + lift, z, c, grit + 50 + d, p.s)
      if (i && k) {
        const q = first + i * (across + 1) + k
        g.idx.push(q - across - 2, q, q - 1, q - across - 2, q - across - 1, q)
      }
    }
  })
}
// Star-shaped surface over the terrain, built in rings from its middle.
function patch(g: Batch, ground: Ground | number, p: [number, number][], c: number, lift: number, near: boolean, uv?: [number, number]) {
  const cx = p.reduce((s, q) => s + q[0], 0) / p.length,
    cz = p.reduce((s, q) => s + q[1], 0) / p.length,
    edge = steps(smooth([...p, p[0]], 1), near ? 2.4 : 9),
    n = near ? 7 : 2,
    first = g.pos.length / 3
  for (let j = 0; j <= n; j++)
    edge.forEach((q, i) => {
      const x = cx + ((q.x - cx) * j) / n,
        z = cz + ((q.z - cz) * j) / n
      g.vertex(x, (typeof ground === 'number' ? ground : ground(x, z)) + lift, z, c, uv ? uv[0] : grit + 200 + x - cx, uv ? uv[1] : z - cz)
      if (i && j) {
        const k = first + j * edge.length + i
        g.idx.push(k - edge.length - 1, k - edge.length, k, k - edge.length - 1, k, k - 1)
      }
    })
}
function deck(g: Batch, ground: Ground, line: [number, number, number][], w: number, near: boolean) {
  const rows = steps(smooth(line, near ? 2 : 1), near ? 1.7 : 6)
  rows.forEach((p, i) => {
    if (!i) return
    const q = rows[i - 1],
      at = (r: typeof p, s: number, y: number): V => [r.x + r.nx * s, r.y + y, r.z + r.nz * s],
      h = w / 2
    g.quad(at(q, -h, 0.05), at(q, h, 0.05), at(p, h, 0.05), at(p, -h, 0.05), pale)
    g.uv.splice(-8, 8, grit + 50 - h, q.s, grit + 50 + h, q.s, grit + 50 + h, p.s, grit + 50 - h, p.s)
    g.quad(at(q, -h, -0.38), at(q, h, -0.38), at(p, h, -0.38), at(p, -h, -0.38), 0x77726a)
    for (const s of [-h, h]) {
      g.quad(at(q, s, -0.38), at(p, s, -0.38), at(p, s, 0.05), at(q, s, 0.05), concrete)
      if (!near) continue
      const r = s * 0.97
      // Dark mesh guard between posts, with a round-looking top rail.
      g.quad(at(q, r, 1.12), at(p, r, 1.12), at(p, r, 1.19), at(q, r, 1.19), 0x34383c)
      g.quad(at(q, r * 0.988, 1.19), at(q, r * 1.012, 1.19), at(p, r * 1.012, 1.19), at(p, r * 0.988, 1.19), 0x3d4246)
      for (const y of [0.16, 0.4, 0.64, 0.88]) g.quad(at(q, r, y), at(p, r, y), at(p, r, y + 0.018), at(q, r, y + 0.018), 0x34383c)
      g.box(0x2f3337, p.x + p.nx * r, p.y + 0.6, p.z + p.nz * r, 0.055, 1.18, 0.055, Math.atan2(p.nx, p.nz))
    }
    if (i % (near ? 6 : 3) === 0) {
      const low = ground(p.x + p.nx * (h + 3), p.z + p.nz * (h + 3)) - 1.2
      if (p.y - low > 1.2) g.box(concrete, p.x, (p.y - 0.4 + low) / 2, p.z, 0.7, p.y - 0.4 - low, 2.6, Math.atan2(p.nx, p.nz))
    }
  })
}
const inside = ([x, z]: Point, p: [number, number][]) => {
  let q = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b] = p[i],
      [c, d] = p[j]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) q = !q
  }
  return q
}
function inlet(g: Batch, ground: Ground, near: boolean) {
  const { x, z, r, inner, deck: floor, rim } = drum,
    n = near ? 48 : 24,
    // North side only: the back joins the service hall.
    at = (i: number, q: number, y: number): V => {
      const a = (i * 2 * Math.PI) / n
      return [x + q * Math.cos(a), y, z + q * Math.sin(a)]
    }
  for (let i = 0; i < n; i++) {
    g.quad(at(i, r, 11), at(i + 1, r, 11), at(i + 1, r, rim), at(i, r, rim), i % 5 === 2 ? 0x5c5145 : 0x4c4a44)
    g.quad(at(i, r - 0.5, rim), at(i + 1, r - 0.5, rim), at(i + 1, r, rim), at(i, r, rim), concrete)
    g.quad(at(i, r - 0.5, floor), at(i + 1, r - 0.5, floor), at(i + 1, r - 0.5, rim), at(i, r - 0.5, rim), concrete)
    // White water in the pond at the foot of the wall.
    g.quad(at(i, r, pondLevel + 0.05), at(i + 1, r, pondLevel + 0.05), at(i + 1, r + 0.85, pondLevel + 0.05), at(i, r + 0.85, pondLevel + 0.05), 0xdfe6e4)
    if (!near) continue
    for (let q = 0; q < 7; q++) {
      const s = noise(i, q, 1),
        t = i + (q + s * 0.7) / 7,
        top = rim - 0.35 - s * 0.2,
        w = 0.03 + 0.06 * noise(i, q, 2)
      g.quad(at(t, r + 0.12, pondLevel), at(t + w, r + 0.12, pondLevel), at(t + w * 0.7, r + 0.05, top), at(t, r + 0.05, top), q % 3 ? 0x7d8886 : 0xa9b4b3)
    }
  }
  g.cap(Array.from({ length: 24 }, (_, i): Point => { const p = at((i * n) / 24, r - 0.4, 0); return [p[0], p[2]] }), floor, 0x9b968a)
  // Annular roof on raking steel legs.
  const from = Math.round(n * 0.44),
    to = Math.round(n * 1.13)
  for (let i = from; i < to; i++) {
    g.quad(at(i, inner, 24.5), at(i + 1, inner, 24.5), at(i + 1, r + 0.6, 24.2), at(i, r + 0.6, 24.2), 0xd5dadb)
    g.quad(at(i, inner, 23.95), at(i + 1, inner, 23.95), at(i + 1, r + 0.6, 23.8), at(i, r + 0.6, 23.8), 0x5b6468)
    g.quad(at(i, r + 0.6, 23.75), at(i + 1, r + 0.6, 23.75), at(i + 1, r + 0.6, 24.25), at(i, r + 0.6, 24.25), steel)
    g.quad(at(i, inner, 23.95), at(i + 1, inner, 23.95), at(i + 1, inner, 24.5), at(i, inner, 24.5), steel)
  }
  for (let i = from; i <= to; i += n / 12) {
    const a = at(i, r - 1, 0),
      b = at(i, inner + 0.5, 0)
    for (const p of [a, b]) g.box(steel, p[0], (floor + 23.9) / 2, p[2], 0.42, 23.9 - floor, 0.42, -(i * 2 * Math.PI) / n)
    if (!near) continue
    for (const s of [-1, 1]) {
      const p = at(i, r - 1, floor + 0.4),
        q = at(i + s * 2.6, r - 1, 23.7)
      g.quad(p, [p[0] + 0.2, p[1], p[2]], [q[0] + 0.2, q[1], q[2]], q, steel)
      g.quad(p, [p[0], p[1], p[2] + 0.2], [q[0], q[1], q[2] + 0.2], q, steel)
    }
  }
  // Plant on the deck: screen rakes, a skip and a little service cart.
  if (near) {
    for (const [a, w, h, c] of [
      [1.5, 5, 2.2, 0x3c4246],
      [1.36, 3, 1.4, 0x5b5f60],
      [1.66, 2.4, 1.1, 0x3f7f9b],
      [1.27, 1.8, 1.3, 0xc77d2d],
    ] as [number, number, number, number][])
      g.box(c, x + 11 * Math.cos(a * Math.PI), floor + h / 2, z + 11 * Math.sin(a * Math.PI), w, h, 1.6, -a * Math.PI - Math.PI / 2)
  }
  // Service hall behind, with doors to the yard on the south.
  for (let i = 0; i < 4; i++) {
    const f = side(g, service, i)
    textured(f, 0xb9b3a4, f.m, 14, 23.8, 0, f.length)
    f.plate(steel, f.m, 23.6, 0.35, f.length + 0.7, 0.6)
    if (i === 1) {
      const [px, , pz] = f.at(f.m, 0, 2),
        y = ground(px, pz)
      for (let t = 5; t < f.length - 3; t += 8.2) {
        f.plate(0x7d868a, t, y + 2, 0.05, 4.4, 4)
        if (near) for (let h = 0.3; h < 4; h += 0.36) f.plate(0x5d666a, t, y + h, 0.07, 4.4, 0.04)
      }
      glazing(f, 0x3c4b55, f.m, y + 4.6, y + 5.6, 0.06, f.length - 6, 18, 1, 40)
    } else glazing(f, 0x3c4b55, f.m, 21.6, 23, 0.06, f.length * 0.8, 12, 1, 90 + i * 20)
  }
  g.cap(service[0], 24.1, 0xd5dadb)
}
function amphitheater(g: Batch, ground: Ground, near: boolean, l?: Batch) {
  const { u, U, v, V: W, y, wall: top, roof } = stage,
    floor = [avenue(u, v), avenue(u, W), avenue(U, W), avenue(U, v)]
  g.cap(floor, y, 0xc3bdb0)
  // Four broad risers down to the lawn.
  const front = face(g, U, W, U, v)
  for (let i = 0; i < 4; i++) {
    const h = y - i * 0.34
    front.plate(0xd3cdbf, front.m, h - 0.17, i * 0.95, front.length + i * 1.7, 0.34)
    front.g.quad(front.at(-i * 0.85, h - 0.34, i * 0.95), front.at(front.length + i * 0.85, h - 0.34, i * 0.95), front.at(front.length + (i + 1) * 0.85, h - 0.34, (i + 1) * 0.95), front.at(-(i + 1) * 0.85, h - 0.34, (i + 1) * 0.95), 0xc3bdb0)
  }
  front.plate(0xb9b3a4, front.m, y - 1.9, 3.8, front.length + 6.4, 1.1)
  // Backdrop of upright louvres in a shallow arc.
  const n = near ? 88 : 22,
    bow = (t: number) => u + 1.2 - 1.4 * Math.sin(Math.PI * t)
  for (let i = 0; i < n; i++) {
    const a = i / n,
      b = (i + 1) / n,
      p = avenue(bow(a), v + (W - v) * a),
      q = avenue(bow(b) + (near ? 0.17 : 0), v + (W - v) * b)
    g.quad([p[0], y, p[1]], [q[0], y, q[1]], [q[0], top, q[1]], [p[0], top, p[1]], i % 2 ? 0x828c86 : 0x757f7a)
  }
  // Splayed side walls, the south one wrapped in ivy.
  for (const i of [5, 6]) {
    for (let e = 0; e < 4; e++) {
      const f = side(g, inletPlates[i], e)
      textured(f, 0xc4c0b5, f.m, 17, inletPlates[i][2], 0, f.length)
      if (f.length < 2) continue
      const all = i === 6
      for (let k = 0; k < f.length * (near ? (all ? 26 : 7) : all ? 3 : 0); k++) {
        const a = noise(k, i, e) * f.length * (all ? 1 : 0.4) + (all ? 0 : f.length * 0.5),
          h = noise(k, e, 9)
        const [x, , z] = f.at(a, 0, 0.05),
          low = ground(x, z)
        const s = near ? 0.55 : 1.9
        f.plate([0x3f6b2c, 0x4f7d35, 0x31561f][k % 3], a, low + s / 2 + h * (inletPlates[i][2] - low - s * 0.6) * (all ? 1 : 0.6), 0.06 + 0.12 * noise(k, 2, 2), s, s)
      }
    }
    g.cap(inletPlates[i][0], inletPlates[i][2], 0xcfcbc0)
  }
  // Backstage rooms towards Trinity Street.
  for (let e = 0; e < 4; e++) {
    const f = side(g, inletPlates[3], e)
    textured(f, 0xb7b0a1, f.m, 18, 25.2, 0, f.length)
    if (e === 0) {
      const [x, , z] = f.at(f.m, 0, 2),
        h = ground(x, z)
      for (const t of [5, 11, 29, 35]) f.plate(0x4d5a5c, t, h + 1.1, 0.04, 1.1, 2.2)
    }
  }
  g.cap(inletPlates[3][0], 25.2, 0xb3ada0)
  // Canopy: two crossed layers of white tube with ragged ends.
  const hull = canopy.map(([x, z]) => inAvenue(x, z)),
    us = hull.map((p) => p[0]),
    vs = hull.map((p) => p[1]),
    [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)],
    pitch = near ? 1.05 : 3.2,
    span = (fixed: number, alongV: boolean): [number, number] | undefined => {
      let a = Infinity,
        b = -Infinity
      hull.forEach((p, i) => {
        const q = hull[(i + 1) % hull.length],
          [s, t, c, d] = alongV ? [p[0], q[0], p[1], q[1]] : [p[1], q[1], p[0], q[0]]
        if (s > fixed === t > fixed) return
        const w = c + ((d - c) * (fixed - s)) / (t - s)
        a = Math.min(a, w)
        b = Math.max(b, w)
      })
      return b > a ? [a, b] : undefined
    }
  const beam = (alongV: boolean, fixed: number, a: number, b: number, h: number, w: number, d: number) => {
    const [x, z] = alongV ? avenue(fixed, (a + b) / 2) : avenue((a + b) / 2, fixed)
    if (alongV) g.box(white, x, h, z, w, d, b - a, -0.306)
    else g.box(white, x, h, z, b - a, d, w, -0.306)
  }
  let i = 0
  for (let q = u0 + 0.4; q < u1; q += pitch, i++) {
    const s = span(q, true)
    if (s) beam(true, q, s[0] - 1.4 * noise(i, 1, 1), s[1] + 1.4 * noise(i, 2, 1), roof + 0.32, near ? 0.09 : 0.24, 0.2)
  }
  for (let q = v0 + 0.4; q < v1; q += pitch, i++) {
    const s = span(q, false)
    if (s) beam(false, q, s[0] - 1.4 * noise(i, 1, 1), s[1] + 1.6 * noise(i, 2, 1), roof, near ? 0.09 : 0.24, 0.24)
  }
  for (const q of [336.4, 345, 353.6, 361]) {
    const s = span(q, true)
    if (s) beam(true, q, s[0], s[1], roof - 0.34, 0.24, 0.4)
  }
  // Closer panels shade the middle of the stage.
  for (let a = 0; a < 5; a++)
    for (let b = 0; b < 9; b++) {
      const p = [avenue(342.4 + a * 3.4, -102 + b * 3.8), avenue(342.4 + a * 3.4, -98.6 + b * 3.8), avenue(345.4 + a * 3.4, -98.6 + b * 3.8), avenue(345.4 + a * 3.4, -102 + b * 3.8)]
      g.cap(p, roof + 0.16, 0xb4b9b9)
    }
  for (const [cu, cv] of columns) {
    const [x, z] = avenue(cu, cv),
      low = cu > u && cu < U && cv > v && cv < W ? y : ground(x, z) - 0.2
    g.cyl(white, x, (low + roof) / 2, z, 0.13, roof - low, 0, 0, near ? 10 : 5)
  }
  if (!near) return
  // Black loudspeaker lines, light bars and what was left on the stage.
  for (const q of [-99, -73]) {
    const [x, z] = avenue(355, q)
    for (let k = 0; k < 7; k++) g.box(0x1d1f21, x, roof - 1 - k * 0.42, z, 0.7, 0.36, 1.1, -0.306)
  }
  for (const q of [343, 350]) {
    const [x, z] = avenue(q, -86)
    g.box(0x26282a, x, roof - 1, z, 0.12, 0.12, 26, -0.306)
    for (let k = -5; k <= 5; k++) {
      const [a, b] = avenue(q, -86 + k * 2.4)
      g.cyl(0x26282a, a, roof - 1.3, b, 0.13, 0.42, 0.35)
      if (k % 2 === 0) l?.oval(0xffe3b4, a, roof - 1.53, b, 0.09, 0.05, 0.09, 0, 0, 0, true)
    }
  }
  const drums = avenue(344, -88)
  for (const [a, b, w, h] of [
    [0, 0, 0.42, 0.7],
    [0.9, 0.2, 0.28, 0.6],
    [-0.6, 0.8, 0.24, 0.55],
  ]) g.cyl(0x8c2f28, drums[0] + a, y + h / 2, drums[1] + b, w, h)
  for (const [a, b] of [
    [350, -94],
    [350.6, -80],
    [346, -76],
  ]) {
    const [x, z] = avenue(a, b)
    g.box(0x232527, x, y + 0.45, z, 1.1, 0.9, 0.6, -0.306)
  }
  const sign = face(g, 359, -112, 338, -104.6)
  if (sign.length) lettering(sign, 'WATERLOO', sign.length * 0.36, 25.2, 0.12, 0.7, 0x4b5154)
}
function play(g: Batch, ground: Ground) {
  // Timber towers, a tube slide and a low net on the bark.
  const post = (x: number, z: number, h: number) => g.cyl(0x8b6b48, x, ground(x, z) + h / 2, z, 0.11, h, 0, 0, 8)
  for (const [x, z, h, c] of [
    [349, 109.6, 3.4, 0x3f7f86],
    [357.2, 105.4, 4.6, 0xc77d2d],
  ]) {
    const y = ground(x, z)
    for (const a of [-1, 1]) for (const b of [-1, 1]) post(x + a, z + b, h + 1.4)
    g.box(0x9b7a52, x, y + h - 1.2, z, 2.3, 0.12, 2.3)
    for (const a of [-1, 1]) {
      g.box(0x9b7a52, x + a, y + h - 0.65, z, 0.06, 0.8, 2)
      g.box(0x9b7a52, x, y + h - 0.65, z + a, a > 0 ? 2 : 0.9, 0.8, 0.06)
    }
    const f = wall(g, [x - 1.6, z - 1.5], [x + 1.6, z - 1.5], 0)
    g.quad(f.at(-0.1, y + h + 1.2, 0.2), f.at(3.3, y + h + 1.2, 0.2), f.at(3.3, y + h + 2, -1.5), f.at(-0.1, y + h + 2, -1.5), c)
    g.quad(f.at(-0.1, y + h + 1.2, -3.2), f.at(3.3, y + h + 1.2, -3.2), f.at(3.3, y + h + 2, -1.5), f.at(-0.1, y + h + 2, -1.5), darker(c, 0.85))
    // Slide.
    for (let k = 0; k < 6; k++) {
      const a: V = [x + 1.2 + k * 0.6, y + h - 1.1 - (k * (h - 1.4)) / 6, z],
        b: V = [x + 1.8 + k * 0.6, y + h - 1.1 - ((k + 1) * (h - 1.4)) / 6, z]
      g.quad([a[0], a[1], z - 0.4], [b[0], b[1], z - 0.4], [b[0], b[1], z + 0.4], [a[0], a[1], z + 0.4], c)
      for (const s of [-0.4, 0.4]) g.quad([a[0], a[1], z + s], [b[0], b[1], z + s], [b[0], b[1] + 0.3, z + s], [a[0], a[1] + 0.3, z + s], darker(c, 0.85))
    }
  }
}
function lamps(g: Batch, ground: Ground, l?: Batch) {
  for (const [w, line] of walks.slice(0, 5)) {
    const rows = steps(line, 1)
    for (let i = 9; i < rows.length; i += 19) {
      const p = rows[i],
        x = p.x + p.nx * (w / 2 + 0.6),
        z = p.z + p.nz * (w / 2 + 0.6),
        y = ground(x, z)
      g.cyl(0x34383c, x, y + 2, z, 0.05, 4.1, 0, 0, 8)
      g.box(0x34383c, x - p.nx * 0.35, y + 4.05, z - p.nz * 0.35, 0.16, 0.09, 0.86, Math.atan2(p.nx, p.nz))
      l?.box(0xffe0ad, x - p.nx * 0.45, y + 3.99, z - p.nz * 0.45, 0.12, 0.03, 0.5, Math.atan2(p.nx, p.nz))
      if (i % 2) {
        // Slatted bench facing the walk.
        const f: Face = wall(g, [x - p.nz * 1.6, z + p.nx * 1.6], [x - p.nz * 3.4, z + p.nx * 3.4], y)
        for (const d of [0, 0.17, 0.34]) f.box(0x9a7650, f.m, 0.46, d, f.length, 0.04, 0.14)
        for (const t of [0.25, f.length - 0.25]) f.box(0x4c5154, t, 0.22, 0.17, 0.08, 0.44, 0.44)
      }
    }
  }
}
export function waterlooExterior(b: Building, g: Batch, ground: Ground, near: boolean, probe = 0.5, l?: Batch) {
  if (!isWaterloo(b.id)) return
  const start = g.uv.length
  // Still water: one unframed pane of the reflecting public glazing.
  patch(g, pondLevel, pond, 0x26352f, 0, near, [-5350.5, 1.5])
  for (const i of [0, 2]) {
    const f = wall(g, weirs[i], weirs[i + 1], 0)
    f.box(concrete, f.m, pondLevel - 1.2, 0, f.length, 2.8, 0.7)
  }
  for (const p of lawns) patch(g, ground, p, grass, 0.07, near)
  patch(g, ground, plaza, 0xc9c1b1, 0.075, near)
  if (near) {
    patch(g, ground, woodchips, 0x9a6f4b, 0.08, near)
    patch(g, ground, terraceRing, 0xcdbf9f, 0.075, near)
  }
  for (const [w, line] of walks) if (near || w > 4.5) ribbon(g, ground, line, w, pale, 0.09, near)
  deck(g, ground, skywalk, walkWidth, near)
  deck(g, ground, creekBridge, bridgeWidth, near)
  inlet(g, ground, near)
  amphitheater(g, ground, near, near ? l : undefined)
  if (near) {
    play(g, ground)
    lamps(g, ground, l)
  }
  probeWindows(g, start, probe)
}
