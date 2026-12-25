import { textured, type Ground } from './brazosFacade'
import { drape } from './eastAvenueGround'
import { radial, wall } from './frontage'
import { Batch, type V } from './mesh'
import { darker } from './raineyRow'
import { lettering } from './rioLetters'
import { glazing, noise } from './towerKit'
import {
  type Band,
  across,
  apron,
  backdrop,
  beams,
  bridge,
  canopy,
  canopyLevel,
  columns,
  commons,
  court,
  courtFloor,
  crescent,
  doors,
  drum,
  eastBank,
  pathBank,
  westBank,
  floor,
  gate,
  foot,
  front,
  gear,
  inside,
  islands,
  isWaterloo,
  ivyWall,
  kiosk,
  kioskTop,
  lattice,
  lawn,
  lebermann,
  lounge,
  mulch,
  nearest,
  northWall,
  parked,
  parkWalls,
  pavers,
  playLawn,
  pond,
  pondLevel,
  promenade,
  ramps,
  rim,
  ring,
  rock,
  roof,
  rooms,
  service,
  skywalk,
  spits,
  spitTop,
  stage,
  steps as stepFoot,
  thick,
  top,
  walks,
  waterlooDeck,
  yard,
  yardSouth,
} from './waterlooPlan'
import type { Building, Point } from './world'
import { ShapeUtils, Vector2 } from 'three'
import type { Strip } from './confluencePlan'
import type { Planting } from './trees'
import { probeWindows } from './windowGrid'

const pale = 0xb4a68f,
  concrete = 0xa7a296,
  cast = 0xaaa79d,
  steel = 0x4c5a68,
  iron = 0x2f3338,
  white = 0xdcdbd4,
  grass = 0x656134,
  soil = 0x55492f,
  stone = 0xb7a27e,
  rubble = 0xa79e8d,
  black = 0x2b2e31,
  grit = 22000

// Even steps along a line, with the unit normal to the right of each.
type Spot = { x: number; z: number; y: number; nx: number; nz: number; s: number; inner?: number }
function along(line: readonly (readonly number[])[], pitch: number) {
  const out: Spot[] = []
  let s = 0
  for (let i = 1; i < line.length; i++) {
    const [a, b, p = 0, r = p] = line[i - 1],
      [c, d, q = 0, w = q] = line[i],
      l = Math.hypot(c - a, d - b),
      n = Math.max(1, Math.round(l / pitch))
    for (let j = i === 1 ? 0 : 1; j <= n; j++) {
      const t = j / n
      out.push({ x: a + (c - a) * t, z: b + (d - b) * t, y: p + (q - p) * t, nx: 0, nz: 0, s: s + l * t, inner: r + (w - r) * t })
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
const put = (p: Spot, d: number, y: number): V => [p.x + p.nx * d, y, p.z + p.nz * d]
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
// A sheet that follows the ground. It is cut along the lines on which the
// terrain bends, as finely as it bends there, so that it never dips under.
function lay(g: Batch, ground: Ground, p: Point[], c: number, lift: number, near: boolean, turf = false) {
  const ring = p.map(([x, z]) => new Vector2(x, z)),
    known = new Map<number, number>()
  const vertex = ([x, z]: Point) => {
    const key = Math.round(x * 50) * 1e6 + Math.round(z * 50) + 1e5
    let i = known.get(key)
    if (i === undefined) {
      known.set(key, (i = g.pos.length / 3))
      g.vertex(x, ground(x, z) + lift, z, c, grit + (turf ? 200 : 50) + x - 380, z)
    }
    return i
  }
  const flat = (q: Point[], finer: Point[][]) => {
    let far = 0,
      [d, e] = [q[1], q[2]]
    const [a] = q
    for (let i = 1; i < q.length; i++)
      for (let j = i + 1; j < q.length; j++) {
        const turn = Math.abs((q[i][0] - a[0]) * (q[j][1] - a[1]) - (q[i][1] - a[1]) * (q[j][0] - a[0]))
        if (turn > far) [far, d, e] = [turn, q[i], q[j]]
      }
    if (far < 0.02) return true
    const [u, v, U, V] = [d[0] - a[0], d[1] - a[1], e[0] - a[0], e[1] - a[1]],
      turn = u * V - v * U,
      y = ground(...a),
      [h, H] = [ground(...d) - y, ground(...e) - y]
    return finer.every((r) => r.every(([x, z]) => {
      const [m, n] = [x - a[0], z - a[1]]
      return Math.abs(ground(x, z) - y - (h * (m * V - n * U) + H * (u * n - v * m)) / turn) < (near ? 0.026 : 0.12)
    }))
  }
  const cut = (q: Point[], step: number) => {
    const finer = step > (near ? 2.5 : 5) ? drape(q, step / 2) : []
    if (finer.length > 1 && !flat(q, finer)) return finer.forEach((r) => cut(r, step / 2))
    const k = q.map(vertex)
    for (let i = 2; i < k.length; i++) {
      const [a, b, d] = [q[0], q[i - 1], q[i]],
        turn = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])
      if (Math.abs(turn) < 1e-4) continue
      if (turn < 0) g.idx.push(k[0], k[i - 1], k[i])
      else g.idx.push(k[0], k[i], k[i - 1])
    }
  }
  for (const t of ShapeUtils.triangulateShape(ring, [])) for (const q of drape(t.map((i) => p[i]), 10)) cut(q, 10)
}
function ribbon(g: Batch, ground: Ground, line: Point[], w: number, c: number, lift: number, near: boolean) {
  const rows = along(smooth(line, near ? 2 : 1), near ? 5 : 12)
  for (let i = 1; i < rows.length; i++) {
    const [a, b] = [rows[i - 1], rows[i]],
      // A little over one another, so that no seam shows.
      at = (p: Spot, s: number, o: number): Point => [p.x + (p.nx * w * s) / 2 + p.nz * o, p.z + (p.nz * w * s) / 2 - p.nx * o]
    lay(g, ground, [at(a, -1, -0.05), at(a, 1, -0.05), at(b, 1, 0.05), at(b, -1, 0.05)], c, lift, near)
  }
}
/** A flat floor at a level of its own. */
function slab(g: Batch, p: Point[], y: number, c: number, turf = false) {
  const i = g.uv.length
  g.cap(p, y, c)
  for (let k = 0; k < p.length; k++) {
    g.uv[i + k * 2] = grit + (turf ? 200 : 50) + p[k][0] - 380
    g.uv[i + k * 2 + 1] = p[k][1]
  }
}
/** Upright concrete between two places, over their own feet and heads. */
function sheet(g: Batch, a: Point, b: Point, lo: [number, number], hi: [number, number], c: number) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1])
  g.quad([a[0], lo[0], a[1]], [b[0], lo[1], b[1]], [b[0], hi[1], b[1]], [a[0], hi[0], a[1]], c)
  g.uv.splice(-8, 8, 3000, lo[0] / 0.58, 3000 + l / 1.25, lo[1] / 0.58, 3000 + l / 1.25, hi[1] / 0.58, 3000, hi[0] / 0.58)
}
function solid(g: Batch, p: Point[], lo: number, hi: number, c: number, cap = c) {
  p.forEach((a, i) => sheet(g, a, p[(i + 1) % p.length], [lo, lo], [hi, hi], c))
  g.cap(p, hi, cap)
}
/** A freestanding wall with its flat head. */
function upright(g: Batch, a: Point, b: Point, lo: number, hi: number, c: number, w = thick) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    u = ((b[0] - a[0]) / l) * w * 0.5,
    v = ((b[1] - a[1]) / l) * w * 0.5,
    e = 0.5
  solid(g, [[a[0] - u * e - v, a[1] - v * e + u], [b[0] + u * e - v, b[1] + v * e + u], [b[0] + u * e + v, b[1] + v * e - u], [a[0] - u * e + v, a[1] - v * e - u]], lo, hi, c, darker(c, 1.06))
}
/** Posts, a round-looking top rail and thin wires between. */
function railing(g: Batch, rows: Spot[], d: number, near: boolean, height = 1.08) {
  rows.forEach((p, i) => {
    if (i) {
      const q = rows[i - 1]
      g.quad(put(q, d, q.y + height - 0.07), put(p, d, p.y + height - 0.07), put(p, d, p.y + height), put(q, d, q.y + height), 0x3a4047)
      if (near) {
        g.quad(put(q, d - 0.035, q.y + height), put(q, d + 0.035, q.y + height), put(p, d + 0.035, p.y + height), put(p, d - 0.035, p.y + height), 0x4a525b)
        for (const [h, r] of [[0.12, 0.05], [0.36, 0.01], [0.58, 0.01], [0.8, 0.01]]) g.quad(put(q, d, q.y + h), put(p, d, p.y + h), put(p, d, p.y + h + r), put(q, d, q.y + h + r), iron)
      }
    }
    if (near) g.box(iron, p.x + p.nx * d, p.y + height / 2, p.z + p.nz * d, 0.05, height, 0.05, Math.atan2(p.nx, p.nz))
  })
}
type Bed = [ring: Point[], count: number, size: number, level?: number]
/** Planted ground on the roofs. */
const roofBeds: Point[][] = [
  [[354, -14.3], [370, -9.6], [367, -6.4], [362, -2.6], [357, -3.4], [353.4, -2], [350.6, -1.6]],
  [[350.4, -1.6], [352.2, -1.4], [349.8, 8.6], [348, 8]],
  [[348.6, 41], [356, 42.4], [361, 44.4], [367, 48.7], [369.5, 53.4], [372.1, 59.7], [367.5, 64.5], [365, 69], [363.6, 73.5], [363.3, 79.3], [357, 76.4], [359, 69], [357, 64.6], [350.6, 60], [347.4, 51]],
]
const beds: Bed[] = [
  ...roofBeds.map((p, i): Bed => [p, [150, 50, 330][i], 0.7, top]),
  ...islands.map(([p, y]): Bed => [p, 60, 0.6, y]),
  [[[311, 143], [318, 135], [330, 130], [340, 134], [341, 150], [334, 158], [322, 160], [310, 156]], 260, 0.8],
  [[[346, 164], [352, 171], [348, 180], [340, 172], [333, 166]], 80, 0.8],
  [[[378, 116], [386, 116], [391, 124], [386, 140], [381, 152], [378, 136]], 150, 0.8],
  [[[427, 66], [434, 70], [433, 86], [426, 96], [420, 98], [427, 84]], 150, 0.8],
  [[[308, 126], [318, 106], [328, 108], [330, 120], [318, 128]], 190, 0.8],
  [[[381.8, -42.6], [386, -41.4], [390.6, -37.6], [390.4, -34.4], [386, -32.4], [380.6, -33.8]], 130, 0.8],
  [[[326, 70], [336, 48], [341.6, 46], [341.8, 62], [336, 74]], 150, 0.8],
  [[[430, 20], [434, 24], [436, 40], [431, 42]], 24, 0.8],
  [[[443, 60], [446, 60], [446, 150], [443, 150]], 60, 0.7],
]
/** Every plant of the beds: place, size, and whether it is an agave. */
function* plants(ground: Ground): Generator<[V, number, boolean, number]> {
  for (const [seed, [p, count, size, level]] of beds.entries()) {
    const [X, Z] = [p.map((q) => q[0]), p.map((q) => q[1])],
      [x0, x1, z0, z1] = [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)]
    for (let i = 0; i < count; i++) {
      const x = x0 + (x1 - x0) * noise(i, seed + 11, 1),
        z = z0 + (z1 - z0) * noise(i, seed + 11, 2)
      if (!inside(x, z, p) || walks.some(([w, line]) => nearest(x, z, line).far < w / 2 + 0.6)) continue
      yield [[x, level ?? waterlooDeck(x, z, -50) ?? ground(x, z), z], size * (0.5 + noise(i, seed + 11, 3)), noise(i, seed + 11, 5) < 0.16, i]
    }
  }
}
/** Shrubs of the beds, and the loose leaves of the ivy. */
export function waterlooPlanting(planting: Planting, ground: Ground) {
  const air = new Batch()
  for (const { line, from, to, crown } of ivied) {
    let s = 0
    for (let i = 1; i < line.length; i++) {
      const f = wall(air, line[i], line[i - 1], 0)
      for (let k = 0; k < f.length * 7; k++) {
        const t = noise(k, i, 31) * f.length,
          gone = s + f.length - t,
          low = to < 99 ? 18.2 + Math.max(0, gone - 2.6) * 0.62 : 18.2,
          r = 0.32 + 0.2 * noise(k, i, 33)
        if (gone < from || gone > to) continue
        const [x, y, z] = f.at(t, low + (crown(gone) - low - 0.35) * noise(k, i, 32), thick / 2 + 0.06)
        planting.shrub([x, y, z], r, r * 1.5)
      }
      s += f.length
    }
  }
  for (const [[x, y, z], r, agave, i] of plants(ground)) if (!agave) planting.shrub([x, y - 0.05, z], r, r * (i % 9 ? 0.9 + 0.7 * noise(i, 3, 3) : 2))
}
/** Stars of stiff leaves among them. */
function agaves(g: Batch, ground: Ground) {
  for (const [[x, y, z], r, agave, i] of plants(ground))
    if (agave)
      for (let k = 0; k < 6; k++) {
        const t = k * 1.05 + i,
          [u, v] = [Math.cos(t), Math.sin(t)],
          a = g.pos.length / 3,
          h = 0.5 + r * 0.5
        g.vertex(x - v * 0.09, y, z + u * 0.09, 0x6f8a80)
        g.vertex(x + v * 0.09, y, z - u * 0.09, 0x6f8a80)
        g.vertex(x + u * h, y + h, z + v * h, 0x93aa9c)
        g.idx.push(a, a + 1, a + 2)
      }
}

function water(g: Batch, near: boolean) {
  // Still water: one unframed pane of the reflecting public glazing.
  const from = g.uv.length
  g.cap(pond, pondLevel, 0x26352f)
  for (let i = from; i < g.uv.length; i += 2) {
    g.uv[i] = -5350.5
    g.uv[i + 1] = 1.5
  }
  // The creek comes down over a concrete apron.
  for (let i = 0; i < 6; i++) {
    const x = 430.4 + i * 2.9
    g.quad([x, 14.42, 42.6], [x + 2.9, 14.42, 42.6], [x + 2.9, pondLevel + 0.03, 47.4 + 0.5 * noise(i, 1, 7)], [x, pondLevel + 0.03, 47.4 + 0.5 * noise(i - 1, 1, 7)], i % 2 ? 0x8d9a8d : 0x7b8a7e)
  }
  spits.forEach((p, i) => {
    solid(g, p, pondLevel - 1.2, spitTop[i], 0xa29c8e, 0xb4ad9e)
    if (near) for (const [a, b] of [[p[0], p[1]]]) g.box(0x8f897c, (a[0] + b[0]) / 2, spitTop[i] + 0.01, (a[1] + b[1]) / 2, 1, 0.02, 0.6)
  })
}
function inlet(g: Batch, ground: Ground, near: boolean) {
  const { x, z, r, inner, deck, rim: lip, eave } = drum,
    n = near ? 48 : 24,
    at = (i: number, q: number, y: number): V => {
      const a = (i * 2 * Math.PI) / n
      return [x + q * Math.cos(a), y, z + q * Math.sin(a)]
    }
  for (let i = 0; i < n; i++) {
    g.quad(at(i, r, 11), at(i + 1, r, 11), at(i + 1, r, lip), at(i, r, lip), i % 5 === 2 ? 0x5c5145 : 0x4c4a44)
    g.quad(at(i, r - 0.5, lip), at(i + 1, r - 0.5, lip), at(i + 1, r, lip), at(i, r, lip), concrete)
    g.quad(at(i, r - 0.5, deck), at(i + 1, r - 0.5, deck), at(i + 1, r - 0.5, lip), at(i, r - 0.5, lip), concrete)
    // White water in the pond at the foot of the wall.
    g.quad(at(i, r, pondLevel + 0.05), at(i + 1, r, pondLevel + 0.05), at(i + 1, r + 0.85, pondLevel + 0.05), at(i, r + 0.85, pondLevel + 0.05), 0xdfe6e4)
    if (!near) continue
    for (let q = 0; q < 6; q++) {
      const s = noise(i, q, 1),
        t = i + (q + s * 0.7) / 6,
        high = lip - 0.35 - s * 0.2,
        w = 0.03 + 0.06 * noise(i, q, 2)
      g.quad(at(t, r + 0.12, pondLevel), at(t + w, r + 0.12, pondLevel), at(t + w * 0.7, r + 0.05, high), at(t, r + 0.05, high), q % 3 ? 0x7d8886 : 0xa9b4b3)
    }
  }
  g.cap(Array.from({ length: 24 }, (_, i): Point => { const p = at((i * n) / 24, r - 0.4, 0); return [p[0], p[2]] }), deck, 0x9b968a)
  // The ring of roof on raking steel legs, north side only: the back joins the hall.
  const from = Math.round(n * 0.44),
    to = Math.round(n * 1.13)
  for (let i = from; i < to; i++) {
    g.quad(at(i, inner, eave + 0.5), at(i + 1, inner, eave + 0.5), at(i + 1, r + 0.6, eave), at(i, r + 0.6, eave), 0xd5dadb)
    g.quad(at(i, inner, eave), at(i + 1, inner, eave), at(i + 1, r + 0.6, eave - 0.4), at(i, r + 0.6, eave - 0.4), 0x5b6468)
    g.quad(at(i, r + 0.6, eave - 0.45), at(i + 1, r + 0.6, eave - 0.45), at(i + 1, r + 0.6, eave + 0.04), at(i, r + 0.6, eave + 0.04), steel)
    g.quad(at(i, inner, eave), at(i + 1, inner, eave), at(i + 1, inner, eave + 0.5), at(i, inner, eave + 0.5), steel)
  }
  for (let i = from; i <= to; i += n / 12) {
    const a = at(i, r - 1, 0),
      b = at(i, inner + 0.5, 0)
    for (const p of [a, b]) g.box(steel, p[0], (deck + eave) / 2, p[2], 0.42, eave - deck, 0.42, -(i * 2 * Math.PI) / n)
    if (!near) continue
    for (const s of [-1, 1]) {
      const p = at(i, r - 1, deck + 0.4),
        q = at(i + s * 2.6, r - 1, eave - 0.3)
      g.quad(p, [p[0] + 0.2, p[1], p[2]], [q[0] + 0.2, q[1], q[2]], q, steel)
      g.quad(p, [p[0], p[1], p[2] + 0.2], [q[0], q[1], q[2] + 0.2], q, steel)
    }
  }
  // The rakes, a control room with its band of windows, a skip and a little orange lift.
  if (near)
    for (const [a, q, w, h, c] of [
      [1.5, 11, 5, 1.5, 0x3c4246],
      [1.36, 11, 3, 1.2, 0x5b5f60],
      [1.66, 11, 1.8, 1.1, 0x3f7f9b],
      [1.27, 11, 1.8, 1.7, 0xc77d2d],
      [1.5, 3.4, 7.4, 2.6, 0xb9b3a4],
      [1.5, 3.54, 6.6, 0.8, 0x23303a],
    ])
      g.box(c, x + q * Math.cos(a * Math.PI), deck + (w === 6.6 ? 1.7 : h / 2), z + q * Math.sin(a * Math.PI), w, h, 1.6, -a * Math.PI - Math.PI / 2)
  // The hall behind, with doors to the yard on the south.
  for (let i = 0; i < 4; i++) {
    const f = wall(g, service[0][i], service[0][(i + 1) % 4], 0),
      [px, , pz] = f.at(f.m, 0, 2),
      y = ground(px, pz)
    textured(f, 0xb9b3a4, f.m, 14, service[2], 0, f.length)
    f.plate(steel, f.m, service[2] - 0.2, 0.35, f.length + 0.7, 0.6)
    if (pz > 192)
      for (let t = 5; t < f.length - 3; t += 8.2) {
        f.plate(0x7d868a, t, y + 2, 0.05, 4.4, 4)
        if (near) for (let h = 0.3; h < 4; h += 0.36) f.plate(0x5d666a, t, y + h, 0.07, 4.4, 0.04)
      }
    else glazing(f, 0x3c4b55, f.m, 21.9, 23, 0.06, f.length * 0.8, 12, 1, 90 + i * 20)
  }
  g.cap(service[0], service[2] + 0.1, 0xd5dadb)
}

/** Every concrete wall, down to the lower ground beside it. */
function walls(g: Batch, ground: Ground, near: boolean) {
  const glass = [lounge[1], lounge[3]]
  for (const { a, b, to } of parkWalls) {
    const [mx, mz] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      [nx, nz] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l],
      low = Math.min(...[-1.4, 1.4].flatMap((d) => [a, [mx, mz], b].map(([x, z]) => ground(x + nx * d, z + nz * d)))) - 0.4
    if (glass.includes(a)) {
      // The lounge looks out on the court through tall panes.
      upright(g, a, b, 22.2, to, cast)
      const f = wall(g, b, a, 0)
      glazing(f, 0x39474d, f.m, court, 22.2, 0.02, f.length, 3, 1, 31)
      for (let i = 0; near && i <= 3; i++) f.box(iron, (f.length * i) / 3, (court + 22.2) / 2, 0, 0.07, 22.2 - court, 0.16)
    } else upright(g, a, b, low, to, cast)
  }
  // Over the doors the wall goes on.
  for (const { a, b, from, to } of doors) upright(g, a, b, from!, to, cast)
  if (!near) return
  for (const { a, b } of doors) for (const p of [a, b]) g.box(0x3a3f42, p[0], 21.05, p[1], 0.2, 2.6, 0.56, -Math.atan2(b[1] - a[1], b[0] - a[0]))
}
/** Where ivy grows: the whole south wall, and the end of the north one from low by the corner to nearly the top. */
const ivied: { line: Point[]; from: number; to: number; crown: (s: number) => number }[] = [
  { line: ivyWall, from: 3.4, to: 99, crown: () => rim + 0.12 },
  { line: [...northWall].reverse(), from: 0.35, to: 5.6, crown: (s) => (s < 2.6 ? 21.5 + s * 0.28 : 22.7 + (s - 2.6) * 0.2) },
]
/** Its even body: dark leaves as thick as a hand on the wall. */
function ivy(g: Batch, near: boolean) {
  for (const { line, from, to, crown } of ivied) {
    let s = 0
    for (let i = 1; i < line.length; i++) {
      const f = wall(g, line[i], line[i - 1], 0),
        n = near ? Math.ceil(f.length / 0.8) : 1
      for (let k = 0; k < n; k++) {
        const [t, T] = [(k * f.length) / n, ((k + 1) * f.length) / n],
          [a, b] = [s + f.length - t, s + f.length - T]
        if (b < from - 0.4 || a > to + 0.4) continue
        const ragged = (q: number) => crown(q) - 0.25 * noise(Math.round(q * 9), i, 4),
          // Beside a bare stretch it thins out towards the ground.
          foot = (q: number) => (to < 99 ? 18.3 + Math.max(0, q - 2.6) * 0.62 : 18.3),
          v = g.uv.length
        g.quad(f.at(t, foot(a), thick / 2 + 0.08), f.at(T, foot(b), thick / 2 + 0.08), f.at(T, ragged(b), thick / 2 + 0.08), f.at(t, ragged(a), thick / 2 + 0.08), 0x34461f)
        ;[[a, foot(a)], [b, foot(b)], [b, ragged(b)], [a, ragged(a)]].forEach(([u, w], j) => {
          g.uv[v + j * 2] = grit + 200 + u
          g.uv[v + j * 2 + 1] = w
        })
      }
      s += f.length
    }
  }
}

function amphitheater(g: Batch, near: boolean, l?: Batch) {
  // The stage and its six broad steps, from wall to wall.
  slab(g, stage, floor + 0.01, 0xa9a396)
  const [[a, b], [c, d]] = [front, stepFoot],
    n = near ? 6 : 1,
    at = (t: number, k: number, y: number): V => {
      const [p, q]: Point[] = [a, c].map((from, i) => { const to = [b, d][i]; return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t] })
      return [p[0] + (q[0] - p[0]) * k, y, p[1] + (q[1] - p[1]) * k]
    }
  for (let i = 0; i < n; i++) {
    const y = floor - ((floor - foot) * i) / n,
      Y = floor - ((floor - foot) * (i + 1)) / n,
      k = i / n,
      K = (i + 1) / n
    g.quad(at(1, k, Y - (i === n - 1 ? 0.5 : 0)), at(0, k, Y - (i === n - 1 ? 0.5 : 0)), at(0, k, y), at(1, k, y), 0x8d877b)
    if (i < n - 1 || !near) g.quad(at(1, k, Y), at(0, k, Y), at(0, K, near ? Y : foot), at(1, K, near ? Y : foot), 0xb3aca0)
  }
  if (near)
    for (const t of [0.018, 0.075, 0.925, 0.982])
      for (const [k, K] of [[0, 1]]) {
        const p = at(t, k, floor),
          q = at(t, K, foot)
        for (const h of [0.5, 0.95]) g.quad([p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]], [q[0], q[1] + h + 0.05, q[2]], [p[0], p[1] + h + 0.05, p[2]], iron)
        for (const r of [p, q]) g.box(iron, r[0], r[1] + 0.47, r[2], 0.05, 0.98, 0.05)
      }

  // The canopy: nine great beams and six across, with a thicket of white tubes
  // in layers between them, thickest round the edges and thin over the stage.
  const hull = canopy.map(([x, z]) => {
    const [u, v] = [x - 356, z - 22],
      [p, q] = [Math.cos(Math.PI / 10), Math.sin(Math.PI / 10)]
    return [u * p + v * q, v * p - u * q]
  })
  const span = (fixed: number, across: boolean): [number, number] | undefined => {
    const cuts: number[] = []
    hull.forEach((p, i) => {
      const q = hull[(i + 1) % hull.length],
        [s, t, m, w] = across ? [p[0], q[0], p[1], q[1]] : [p[1], q[1], p[0], q[0]]
      if (s > fixed !== t > fixed) cuts.push(m + ((w - m) * (fixed - s)) / (t - s))
    })
    return cuts.length > 1 ? [Math.min(...cuts), Math.max(...cuts)] : undefined
  }
  const turn = -Math.PI / 10
  const beam = (across: boolean, fixed: number, from: number, to: number, y: number, w: number, h: number) => {
    const [x, z] = across ? lattice(fixed, (from + to) / 2) : lattice((from + to) / 2, fixed)
    if (across) g.box(white, x, y, z, w, h, to - from, turn)
    else g.box(white, x, y, z, to - from, h, w, turn)
  }
  const low = canopyLevel + 0.09
  for (const [list, across] of [[beams.across, false], [beams.along, true]] as [number[], boolean][])
    for (const q of list) {
      const s = span(q, across)
      if (!s) continue
      // A top and a bottom chord, and short uprights between.
      const y = across ? 0.13 : 0
      beam(across, q, s[0] - 0.7, s[1] + 0.7, low + y, 0.24, 0.22)
      beam(across, q, s[0] - 0.9, s[1] + 0.9, low + 0.78 + y, 0.2, 0.18)
      if (near)
        for (let t = s[0] + 1; t < s[1]; t += 3.05) {
          const [x, z] = across ? lattice(q, t) : lattice(t, q)
          g.box(white, x, low + 0.42 + y, z, 0.13, 0.62, 0.13, turn)
        }
    }
  const pitch = near ? 0.7625 : 3.05
  for (const across of [false, true]) {
    let i = 0
    for (let q = across ? -20 : -30.05 + pitch; q < 30; q += pitch, i++) {
      const s = span(q, across)
      if (!s) continue
      const [from, to] = [s[0] - 1.5 * noise(i, 1, 1), s[1] + 1.5 * noise(i, 2, 1)],
        y = low + 0.24 + (across ? 0.12 : 0) + 0.17 * (i % 3),
        w = near ? 0.13 : 0.3
      // Every other one leaves the middle open.
      const edge = across ? 11 : 8
      if (near && i % 2 && to - from > 3 * edge) {
        beam(across, q, from, from + edge + 3 * noise(i, 3, 1), y, w, near ? 0.13 : 0.16)
        beam(across, q, to - edge - 3 * noise(i, 4, 1), to, y, w, near ? 0.13 : 0.16)
      } else beam(across, q, from, to, y, w, near ? 0.13 : 0.16)
    }
  }
  for (const [x, z] of columns) {
    const y = waterlooDeck(x, z) ?? foot - 0.2,
      wide = nearest(x, z, [front[0], front[1]]).far > 2 && y < floor ? 0.36 : 0.22
    g.box(white, x, (y + low) / 2, z, wide, low - y, wide * 0.7, turn)
  }
  if (!near) return

  // What a night's show left: loudspeakers, lamps, cloths with the name, a kit and its cases.
  const facing = Math.atan2(front[1][0] - front[0][0], front[1][1] - front[0][1])
  for (const t of [0.17, 0.83]) {
    const p = at(t, 0.1, 0)
    g.box(iron, p[0], canopyLevel - 0.35, p[2], 0.1, 0.7, 0.1)
    for (let k = 0; k < 8; k++) g.box(black, p[0] + 0.012 * k * k, canopyLevel - 0.85 - k * 0.36, p[2], 0.62, 0.32, 1.15, facing, 0, -0.03 * k)
  }
  for (const [k, colours] of [[0.42, [0xffd9a8, 0xff6a4d, 0x9a6bff]], [0.9, [0xffe7c4, 0x9a6bff, 0xff6a4d]]] as [number, number[]][]) {
    // Two bars of lamps over the boards.
    const [p, q] = [at(0.16, -k * 2.6, 0), at(0.84, -k * 2.6, 0)]
    g.box(iron, (p[0] + q[0]) / 2, canopyLevel - 0.5, (p[2] + q[2]) / 2, 0.1, 0.1, Math.hypot(q[0] - p[0], q[2] - p[2]), facing)
    for (let i = 0; i <= 12; i++) {
      const [x, z] = [p[0] + ((q[0] - p[0]) * i) / 12, p[2] + ((q[2] - p[2]) * i) / 12]
      g.cyl(black, x, canopyLevel - 0.78, z, 0.13, 0.4, 0.3, 0, 8)
      l?.oval(colours[i % 3], x, canopyLevel - 1, z + 0.06, 0.11, 0.05, 0.11, 0.3, 0, 0, true)
    }
  }
  // A soft line of light under every great beam, and one along the foot of the wall behind.
  if (l) {
    for (const q of beams.across) {
      const s = span(q, false)
      if (!s) continue
      const [x, z] = lattice((s[0] + s[1]) / 2, q)
      l.box(0xd6ae78, x, canopyLevel - 0.02, z, s[1] - s[0], 0.03, 0.15, turn)
    }
    for (let i = 1; i < backdrop.length; i++) {
      const f = wall(l, backdrop[i], backdrop[i - 1], 0)
      f.plate(0xe0b87e, f.m, floor + 0.07, -0.26, f.length, 0.09)
    }
    for (let i = 1; i < 6; i++) {
      const p = at(0.02, i / 6, floor - 0.2167 * i + 0.02),
        q = at(0.98, i / 6, floor - 0.2167 * i + 0.02)
      l.quad([p[0] + 0.02, p[1] + 0.12, p[2]], [q[0] + 0.02, q[1] + 0.12, q[2]], [q[0] + 0.02, q[1] + 0.15, q[2]], [p[0] + 0.02, p[1] + 0.15, p[2]], 0xa88f68)
    }
  }
  for (const [kind, x, z, r, w, deep, h] of gear) {
    const y = waterlooDeck(x, z, 20) ?? foot + 0.8,
      base = kind === 'desk' ? foot + 0.85 : y
    g.box(kind === 'case' ? 0x33373b : black, x, base + h / 2 + (kind === 'case' ? 0.1 : 0), z, w, h - (kind === 'case' ? 0.1 : 0), deep, -r)
    if (kind === 'case') for (const s of [-1, 1]) g.box(0x9aa0a4, x + (s * Math.cos(r) * w) / 2, base + h / 2, z + (s * Math.sin(r) * w) / 2, 0.03, h - 0.12, deep + 0.03, -r)
    if (kind === 'amp') {
      g.box(0x3c3f42, x + 0.36 * Math.sin(r), base + h * 0.42, z - 0.36 * Math.cos(r), w * 0.9, h * 0.72, 0.03, -r)
      l?.box(0xc8402c, x + 0.37 * Math.sin(r) + 0.5 * Math.cos(r), base + h * 0.88, z - 0.37 * Math.cos(r) + 0.5 * Math.sin(r), 0.05, 0.03, 0.03, -r)
    }
  }
  // The drums on their riser, the microphones and the wedges before them.
  const [kx, kz] = [353.4, 25.4]
  g.box(0x26282b, kx, floor + 0.2, kz, 3, 0.4, 3, facing)
  for (const [u, v, r, h, c] of [[0, 0, 0.3, 0.5, 0x6d2a24], [0.45, -0.75, 0.24, 0.6, 0x6d2a24], [0.3, 0.8, 0.27, 0.6, 0x6d2a24], [0.55, 0, 0.2, 0.75, 0x6d2a24], [0.7, -1.1, 0.26, 0.03, 0xc6a34a], [0.7, 1.15, 0.28, 0.03, 0xc6a34a], [-0.4, 0.4, 0.17, 0.5, 0x2a2c2e]]) {
    const high = h < 0.1 ? 1.2 : h / 2
    const [x, z] = [kx + u * Math.sin(facing + 1.57) + v * Math.sin(facing), kz + u * Math.cos(facing + 1.57) + v * Math.cos(facing)]
    g.cyl(c, x, floor + 0.4 + high, z, r, h, 0, 0, 12)
    if (h > 0.1 && h !== 0.5) g.cyl(0xd9d5ca, x, floor + 0.41 + h, z, r * 0.94, 0.02, 0, 0, 12)
  }
  for (const t of [0.34, 0.5, 0.66]) {
    const p = at(t, -0.55, floor)
    g.cyl(iron, p[0], floor + 0.78, p[2], 0.018, 1.56, 0, 0, 5)
    g.cyl(iron, p[0], floor + 0.02, p[2], 0.16, 0.04, 0, 0, 8)
    g.oval(0x55595c, p[0] + 0.05, floor + 1.58, p[2], 0.045, 0.07, 0.045, 0, 0, 0, true)
    const w = at(t + 0.03, -0.18, floor)
    g.box(black, w[0], floor + 0.18, w[2], 0.5, 0.34, 0.72, facing, 0, 0.5)
  }
  // The control place at the back of the lawn, on its riser, under a black cloth.
  const [fx, fz] = [401.4, 38]
  g.box(0x2a2c2e, fx, 19.42, fz, 4.4, 0.16, 5.4, facing)
  for (const u of [-2, 2]) for (const v of [-2.5, 2.5]) g.box(iron, fx + u * Math.cos(facing) + v * Math.sin(facing), 21, fz - u * Math.sin(facing) + v * Math.cos(facing), 0.08, 3.1, 0.08, facing)
  g.box(black, fx, 22.6, fz, 4.6, 0.08, 5.6, facing)
  for (let i = 0; i < 9; i++) l?.box(i % 3 ? 0x5fd08a : 0xe0673f, 401.2 + 0.24 * (i - 4) * Math.sin(facing), 20.46, 37.6 + 0.24 * (i - 4) * Math.cos(facing), 0.05, 0.02, 0.05, facing)
}

/** What stands in the yard. */
function depot(g: Batch, near: boolean) {
  for (const { kind, p, top: head } of parked) {
    // Its longest side first, seen from outside.
    const long = p.reduce((m, a, i) => (Math.hypot(p[(i + 1) % 4][0] - a[0], p[(i + 1) % 4][1] - a[1]) > Math.hypot(p[(m + 1) % 4][0] - p[m][0], p[(m + 1) % 4][1] - p[m][1]) ? i : m), 0),
      turned = [0, 1, 2, 3].map((i) => p[(long + i) % 4]),
      sides = turned.map((a, i) => wall(g, a, turned[(i + 1) % 4], 0))
    solid(g, p, kind === 'bus' ? 19.6 : 18.6, head, kind === 'plant' ? cast : kind === 'racks' ? 0x3a3d3f : 0x39424b, kind === 'plant' ? 0x5d5b55 : kind === 'racks' ? 0x303234 : 0x8f9294)
    if (!near) continue
    const [a, b] = sides
    if (kind === 'plant') {
      // Cooling units behind the parapet.
      const [x, z] = [(p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2],
        turn = Math.atan2(turned[1][0] - turned[0][0], turned[1][1] - turned[0][1])
      for (const s of [-4.4, 0, 4.4]) {
        const [u, v] = [x + s * Math.sin(turn), z + s * Math.cos(turn)]
        g.box(0x868b8c, u, head + 0.5, v, 1.9, 1, 3.4, turn)
        for (const k of [-0.8, 0.8]) g.cyl(0x2f3335, u + k * Math.sin(turn), head + 1.04, v + k * Math.cos(turn), 0.62, 0.08, 0, 0, 10)
      }
      a.plate(0x596166, a.m, 20.4, 0.03, 1, 2.1)
    } else if (kind === 'racks')
      // Crowd barriers on edge, one behind the other.
      for (const f of [a, sides[2]]) for (let t = 0.3; t < f.length - 0.2; t += 0.62) f.box(0x7c8385, t, 20.1, 0.03, 0.05, 1.8, 0.05)
    else
      for (const f of [a, sides[2]]) {
        f.plate(0x11161a, f.m, 21.85, 0.02, f.length - 0.9, 0.95)
        f.plate(0x8e3b2c, f.m, 20.75, 0.02, f.length, 0.12)
        for (const t of [1.7, f.length - 3.2, f.length - 2]) radial(f, 0x17191b, t, 19.72, 0.04, 0.52, 0.52)
      }
    if (kind === 'bus') for (const [f, c] of [[b, 0x11161a], [sides[3], 0x20262b]] as const) f.plate(c, f.m, 21.6, 0.02, f.length - 0.3, 1.5)
  }
}

/** The roofs, the terrace and the plaza on top, the rooms below. */
function upstairs(g: Batch, near: boolean, l?: Batch) {
  slab(g, roof, top, 0xa9a294)
  for (const p of roofBeds) slab(g, p, top + 0.03, soil)
  slab(g, rooms, floor + 0.01, 0x8d8983)
  if (!near) return
  // The rooms: a low ceiling, a lounge on the court and cases along the walls.
  const i = g.uv.length
  // Darker than what the paint wears through on.
  g.cap(rooms, 22.86, 0x8f8d86)
  rooms.forEach(([x, z], k) => { g.uv[i + k * 2] = 3000 + (x - 340) / 1.25; g.uv[i + k * 2 + 1] = (z + 40) / 0.58 })
  for (const [x, z] of [[363.6, -1], [368.6, 1.6], [365.4, -7], [371.6, -6]]) l?.box(0xf3e2c0, x, 22.82, z, 1.5, 0.03, 0.24, 0.3)
  upright(g, rooms[0], [361.6, -12.4], floor, 22.9, 0xcfcabd, 0.3)
  upright(g, lounge[6], [373.2, -12.6], floor, 22.9, 0xcfcabd, 0.3)
  upright(g, [373.2, -12.6], [370.5, -9.7], floor, 22.9, 0xcfcabd, 0.3)
  const room = wall(g, rooms[0], [361.6, -12.4], 0)
  for (const t of [4, 7, 10]) {
    // Dressing tables with their ring of bulbs.
    room.box(0x6b5038, t, floor + 0.74, -0.45, 2, 0.06, 0.55)
    room.plate(0x9fb0b4, t, floor + 1.5, -0.17, 1.5, 1)
    for (let i = 0; i < 6; i++) if (l) { const [x, y, z] = room.at(t - 0.85 + 1.7 * (i > 2 ? 1 : 0), floor + 1.15 + 0.34 * (i % 3), -0.24); l.oval(0xffe2b0, x, y, z, 0.05, 0.05, 0.05, 0, 0, 0, true) }
  }
  // Lockers, a counter with its fridge, posters without a picture and a rug.
  const back = wall(g, northWall[3], northWall[2], 0),
    south = wall(g, rooms[rooms.length - 1], rooms[rooms.length - 2], 0)
  for (let i = 0; i < 7; i++) {
    back.box(i % 2 ? 0x55666b : 0x5f7177, 1.2 + i * 0.5, floor + 0.95, 0.42, 0.48, 1.9, 0.4)
    back.box(0x23282a, 1.36 + i * 0.5, floor + 1.05, 0.63, 0.03, 0.16, 0.02)
  }
  for (const [t, c] of [[5.4, 0x8c4a2f], [6.5, 0x2f5a5e], [7.6, 0xa98a3c]]) {
    back.plate(0x22262a, t, floor + 1.6, 0.24, 0.8, 1.16)
    back.plate(c, t, floor + 1.6, 0.25, 0.68, 1.04)
  }
  south.box(0x6b5038, 2.2, floor + 0.46, 0.5, 2.6, 0.92, 0.5)
  south.box(0xb8b4aa, 2.2, floor + 0.94, 0.5, 2.7, 0.05, 0.56)
  south.box(0xc9ccca, 3.95, floor + 0.95, 0.5, 0.72, 1.9, 0.5)
  slab(g, [[370.4, 3.6], [374, 3.4], [373.6, -5.6], [370, -5.4]], floor + 0.025, 0x5c2f2b)
  for (const [x, z, r] of [[372.4, 0.4, 0.05], [371.6, -3.4, 0.05]]) {
    g.box(0x5a4a3d, x, floor + 0.22, z, 0.9, 0.44, 2.1, r)
    g.box(0x68564a, x - 0.4, floor + 0.55, z, 0.24, 0.6, 2.1, r)
  }
  // The small house at the head of the terrace stairs.
  solid(g, kiosk, 18.8, kioskTop, 0xb9b3a4, 0xe4e4df)
  // Loose chairs and tables of the terrace, and the cloth roof on it.
  for (const [x, z] of [[383, -24], [388, -19.6], [393.6, -15], [380, -28.6]]) {
    g.cyl(0x3a3f44, x, top + 0.7, z, 0.45, 0.04, 0, 0, 10)
    g.cyl(0x3a3f44, x, top + 0.35, z, 0.04, 0.7, 0, 0, 5)
    for (const a of [0.4, 2.5, 4.6]) {
      g.box(0x4a5056, x + 0.8 * Math.cos(a), top + 0.44, z + 0.8 * Math.sin(a), 0.4, 0.04, 0.4, -a)
      g.box(0x4a5056, x + Math.cos(a), top + 0.7, z + Math.sin(a), 0.04, 0.5, 0.4, -a)
    }
  }
  for (const u of [-3, 3]) for (const v of [-3, 3]) g.box(0xd9d9d4, 374.6 + u, top + 1.3, -22.4 + v, 0.08, 2.6, 0.08)
  const peak: V = [374.6, top + 4.8, -22.4],
    eave = ([u, v]: number[]): V => [374.6 + u * 3.1, top + 2.45, -22.4 + v * 3.1]
  for (const [p, q] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) {
    const i = g.pos.length / 3
    for (const v of [eave(p), eave(q), peak]) g.vertex(...v, 0xf0f0ec)
    g.idx.push(i, i + 1, i + 2)
  }
  // The doors to the yard, and its gate slid back.
  const dock = wall(g, yardSouth[1], yardSouth[0], 0)
  for (const t of [1.7, 5.4]) dock.plate(0x8b9296, t, 21, thick / 2 + 0.03, 2.9, 2.9)
  railing(g, along([gate.a, gate.b], 1.1).map((p) => ({ ...p, y: 19.6 })), 0, true, 2.2)
}

/** Raised ground with the wall that holds it up from the water: paving and turf or rock on it, and a rail or none. */
function terrace(g: Batch, band: Band, near: boolean, strips: [number, number, number][]) {
  const rows = along(near && band === ring ? smooth(band.line, 1) : band.line, near ? 2.6 : 9)
  rows.forEach((p, i) => {
    if (!i) return
    const q = rows[i - 1]
    for (const [d, D, c] of strips) {
      const turf = c === grass ? 200 : 50,
        high = (s: Spot, e: number) => put(s, e, across(s.y, s.inner!, e, band.wide) + 0.02)
      g.quad(high(q, d), high(q, D), high(p, D), high(p, d), c)
      g.uv.splice(-8, 8, grit + turf + d, q.s, grit + turf + D, q.s, grit + turf + D, p.s, grit + turf + d, p.s)
    }
    sheet(g, [q.x, q.z], [p.x, p.z], [12.6, 12.6], [q.y + 0.02, p.y + 0.02], 0x9b968a)
    if (!near) return
    // The kerb on its head, and shallow ribs down its face.
    g.quad(put(q, 0.32, q.y + 0.14), put(q, 0, q.y + 0.14), put(p, 0, p.y + 0.14), put(p, 0.32, p.y + 0.14), concrete)
    g.quad(put(p, 0.32, p.y + 0.14), put(p, 0.32, p.y), put(q, 0.32, q.y), put(q, 0.32, q.y + 0.14), concrete)
    for (const t of [0.17, 0.5, 0.83]) {
      const at = (u: number, h: number): V => [q.x + (p.x - q.x) * u - q.nx * 0.02, h, q.z + (p.z - q.z) * u - q.nz * 0.02]
      g.quad(at(t, 12.6), at(t + 0.06, 12.6), at(t + 0.06, Math.min(p.y, q.y) - 0.1), at(t, Math.min(p.y, q.y) - 0.1), 0x7d786d)
    }
  })
  // Its other side, where the ground behind lies lower.
  if (band !== ring) for (let i = 1; i < rows.length; i++) g.quad(put(rows[i], band.wide, rows[i].inner! - 1.6), put(rows[i - 1], band.wide, rows[i - 1].inner! - 1.6), put(rows[i - 1], band.wide, rows[i - 1].inner! + 0.02), put(rows[i], band.wide, rows[i].inner! + 0.02), rubble)
  if (near && band.rail) railing(g, along(band.line, 2.1), 0.14, true)
  return rows
}
/** The ring round the hill, and the walls of the pond. */
function round(g: Batch, near: boolean, l?: Batch) {
  const rows = terrace(g, ring, near, [[0, 5.2, pale], [5.2, ring.wide, grass]])
  terrace(g, eastBank, near, [[0, 1, concrete], [1, eastBank.wide, rubble]])
  terrace(g, pathBank, near, [[0, 4.1, pale], [4.1, pathBank.wide, grass]])
  terrace(g, westBank, near, [[0, 1, concrete], [1, westBank.wide, rubble]])
  // Where the parted creek passes beneath.
  for (const [x, z, w] of [[435.4, 59.2, 5], [413.5, 115.6, 9], [439.2, 93, 3.4]]) {
    const i = rows.reduce((m, p, k) => (Math.hypot(p.x - x, p.z - z) < Math.hypot(rows[m].x - x, rows[m].z - z) ? k : m), 0),
      p = rows[i],
      f = wall(g, [p.x + (p.nz * w) / 2, p.z - (p.nx * w) / 2], [p.x - (p.nz * w) / 2, p.z + (p.nx * w) / 2], 0)
    f.plate(0x15191a, f.m, 14.2, 0.06, w, 2)
  }
  if (l) for (let i = 2; i < rows.length; i += 4) l.box(0xffdca6, rows[i].x + rows[i].nx * 5.3, rows[i].y + 0.86, rows[i].z + rows[i].nz * 5.3, 0.1, 0.05, 0.1)
  if (near) for (let i = 2; i < rows.length; i += 4) g.cyl(iron, rows[i].x + rows[i].nx * 5.3, rows[i].y + 0.42, rows[i].z + rows[i].nz * 5.3, 0.06, 0.84, 0, 0, 7)
}
function raised(g: Batch, ground: Ground, s: Strip, near: boolean, deep: number) {
  const n = Math.ceil(s.length / (near ? 1.9 : 7)),
    at = (i: number, d: number, y: number): V => {
      const t = (s.length * i) / n,
        [x, z] = s.at(t, d)
      return [x, s.height(t) + y, z]
    }
  for (let i = 0; i < n; i++) {
    g.quad(at(i, -s.w, 0.01), at(i, s.w, 0.01), at(i + 1, s.w, 0.01), at(i + 1, -s.w, 0.01), pale)
    const v = (s.length * i) / n,
      V = (s.length * (i + 1)) / n
    g.uv.splice(-8, 8, grit + 50 - s.w, v, grit + 50 + s.w, v, grit + 50 + s.w, V, grit + 50 - s.w, V)
    g.quad(at(i, -s.w, -deep), at(i, s.w, -deep), at(i + 1, s.w, -deep), at(i + 1, -s.w, -deep), 0x8a857b)
    for (const d of [-s.w, s.w]) g.quad(at(i, d, -deep), at(i + 1, d, -deep), at(i + 1, d, 0.12), at(i, d, 0.12), concrete)
    for (const d of [-1, 1]) if (near) g.quad(at(i, d * s.w, 0.12), at(i, d * (s.w - 0.25), 0.12), at(i + 1, d * (s.w - 0.25), 0.12), at(i + 1, d * s.w, 0.12), concrete)
  }
  // The earth or stone at both ends.
  for (const [from, to] of [[0, s.row.open![0]], [s.row.open![1], s.length]])
    for (const d of [-s.w + 0.1, s.w - 0.1]) {
      const [a, b] = [s.at(from, d), s.at(to, d)]
      sheet(g, a, b, [ground(...a) - 0.6, ground(...b) - 0.6], [s.height(from) - 0.1, s.height(to) - 0.1], 0xb4ae9f)
    }
}
function skyway(g: Batch, ground: Ground, near: boolean, l?: Batch) {
  raised(g, ground, skywalk, near, 0.42)
  for (const c of skywalk.columns) {
    const [x, z] = skywalk.at(c),
      y = skywalk.height(c),
      low = ground(x, z)
    g.cyl(cast, x, (y + low) / 2 - 0.4, z, 0.34, y - low + 0.2, 0, 0, near ? 12 : 6)
    if (near) g.box(cast, x, y - 0.6, z, 0.7, 0.4, 0.7)
  }
  const n = Math.ceil(skywalk.length / 2)
  for (const side of [-1, 1]) {
    const rows = Array.from({ length: n + 1 }, (_, i): Spot => {
      const t = (skywalk.length * i) / n,
        [x, z] = skywalk.at(t, side * (skywalk.w - 0.1)),
        [u, v] = skywalk.at(t, 0),
        w = Math.hypot(x - u, z - v) || 1
      return { x, z, y: skywalk.height(t) + 0.02, nx: (x - u) / w, nz: (z - v) / w, s: t }
    })
    railing(g, near ? rows : rows.filter((_, i) => i % 3 === 0 || i === n), 0, near)
    if (near && l) for (let i = 1; i < rows.length; i += 4) l.box(0xffdca6, rows[i].x - rows[i].nx * 0.06, rows[i].y + 0.3, rows[i].z - rows[i].nz * 0.06, 0.06, 0.05, 0.06)
  }
}
/** The old Fourteenth Street bridge: three low arches of 1926 with a balustrade. */
function arches(g: Batch, ground: Ground, near: boolean) {
  raised(g, ground, bridge, near, 0.5)
  const piers = [2.5, 11.4, 20.6, 29.5],
    n = near ? 8 : 3
  for (let k = 0; k < 3; k++) {
    const [a, b] = [piers[k] + 0.4, piers[k + 1] - 0.4],
      curve = (t: number) => bridge.height(a) - 0.7 - 1.7 * (1 - Math.sin(Math.PI * t))
    for (let i = 0; i < n; i++) {
      const [t, T] = [i / n, (i + 1) / n],
        [s, S] = [a + (b - a) * t, a + (b - a) * T]
      for (const d of [-bridge.w + 0.05, bridge.w - 0.05]) sheet(g, bridge.at(s, d), bridge.at(S, d), [curve(t), curve(T)], [bridge.height(s) - 0.4, bridge.height(S) - 0.4], 0xbcae90)
      const [p, q, r, u] = [bridge.at(s, -bridge.w), bridge.at(s, bridge.w), bridge.at(S, bridge.w), bridge.at(S, -bridge.w)]
      g.quad([p[0], curve(t), p[1]], [q[0], curve(t), q[1]], [r[0], curve(T), r[1]], [u[0], curve(T), u[1]], 0x8f8670)
    }
  }
  for (const s of piers) {
    const [p, q] = [bridge.at(s, -bridge.w), bridge.at(s, bridge.w)]
    upright(g, p, q, Math.min(ground(...p), ground(...q)) - 0.6, bridge.height(s) - 0.4, 0xb3a68b, 0.8)
  }
  for (const d of [-bridge.w + 0.15, bridge.w - 0.15]) {
    const f = wall(g, bridge.at(0.5, d), bridge.at(35, d), 0),
      y = (t: number) => bridge.height(t + 0.5)
    for (const [h, r] of [[0.14, 0.28], [0.98, 0.16]]) f.box(0xc5b797, f.m, y(f.m) + h, 0, f.length, r, 0.3)
    if (!near) {
      f.plate(0xa89a7d, f.m, y(f.m) + 0.55, 0, f.length, 0.7)
      continue
    }
    for (let t = 0; t <= f.length; t += 0.36) f.box(0xbfb090, t, y(t) + 0.58, 0, 0.12, 0.66, 0.12)
    for (let t = 0; t <= f.length + 0.1; t += f.length / 8) f.box(0xc5b797, t, y(t) + 0.54, 0, 0.5, 1.08, 0.36)
    // Boards that tell about the creek.
    if (d > 0) for (const t of [9, 11.4, 17, 19.4, 21.8]) f.box(0x9fc4cf, t, y(t) + 1.2, 0.3, 1.1, 0.03, 0.6, 0.5)
  }
}

function gardens(g: Batch, ground: Ground, near: boolean, l?: Batch) {
  const flat: Ground = (x, z) => ground(x, z)
  lay(g, flat, lawn, 0x546430, 0.04, near, true)
  lay(g, flat, promenade, pale, 0.052, near)
  lay(g, flat, courtFloor, 0xa39d92, 0.055, near)
  lay(g, flat, yard, 0x9a958a, 0.05, near)
  if (near) {
    lay(g, flat, apron, pale, 0.055, near)
    lay(g, flat, crescent, 0x9c9a95, 0.052, near)
    lay(g, flat, commons, 0xa08a69, 0.05, near)
    lay(g, flat, mulch, 0x6b503a, 0.05, near)
    lay(g, flat, playLawn, 0x5d6a33, 0.05, near, true)
    lay(g, flat, rock, rubble, 0.05, near)
    // Granite in long courses that point to the stage.
    lay(g, flat, pavers, 0x858a92, 0.068, near)
    for (let z = 12; z < 37; z += 0.76) {
      const [x, X] = [z > 34 ? 400.6 : 401.3, 404.5],
        [y, Y] = [ground(x, z + 0.4) + 0.085, ground(X, z) + 0.085]
      g.quad([x, y, z + 0.4], [X, Y, z], [X, Y, z + 0.03], [x, y, z + 0.43], 0x4f5358)
    }
    const { x, z, r } = lebermann
    lay(g, flat, Array.from({ length: 20 }, (_, i): Point => [x + r * Math.cos((i * Math.PI) / 10), z + r * Math.sin((i * Math.PI) / 10)]), 0xa99878, 0.05, near)
  }
  for (const [w, line] of walks) if (near || w > 4.2) ribbon(g, flat, line, w, pale, near ? 0.075 : 0.13, near)
  // The stairs: from the Tree Deck to the crescent, off the terrace, into the court.
  ramps.slice(1).forEach(({ p: [a, b, c, d], from, to }, k) => {
    const n = near ? Math.round((from - to) / 0.165) : 1
    for (let i = 0; i < n; i++) {
      const y = from - ((from - to) * i) / n,
        Y = from - ((from - to) * (i + 1)) / n,
        at = (p: Point, q: Point, t: number, h: number): V => [p[0] + (q[0] - p[0]) * t, h, p[1] + (q[1] - p[1]) * t]
      const [t, T] = [i / n, (i + 1) / n]
      if (near) {
        g.quad(at(a, d, t, Y), at(b, c, t, Y), at(b, c, t, y), at(a, d, t, y), 0x88827a)
        g.quad(at(a, d, t, Y), at(b, c, t, Y), at(b, c, T, Y), at(a, d, T, Y), 0xb0a99d)
      } else g.quad(at(a, d, 0, from), at(b, c, 0, from), at(b, c, 1, to), at(a, d, 1, to), 0xa39d92)
    }
    if (!near) return
    const rail = along([[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, from], [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2, to]], 2.4)
    if (k < 2) railing(g, rail, 0, false, 0.95)
  })
  for (const [p, y] of islands) solid(g, p, 18, y, cast, soil)
  if (!near) return
  agaves(g, ground)
  // The long steps up the west side of the hill.
  const hill = along([[378.2, 86], [377.6, 91.5], [378.4, 98], [381.4, 104]], 1.5)
  hill.forEach((p, i) => i && g.box(0xc9c1b1, p.x, ground(p.x, p.z) + 0.02, p.z, 3.6, 0.2, 0.34, Math.atan2(p.nx, p.nz) - Math.PI / 2))
  // The kerb between lawn and plaza.
  for (const [a, b] of [[[401.2, 17.6], [400.2, 30]], [[400.2, 30], [399.2, 39.2]], [[399.2, 39.2], [406.6, 49.2]], [[406.6, 49.2], [400.4, 57.4]]] as [Point, Point][]) {
    const f = wall(g, a, b, ground((a[0] + b[0]) / 2, (a[1] + b[1]) / 2))
    f.box(cast, f.m, 0.08, 0, f.length, 0.3, 0.32)
  }
  // Blocks of limestone to sit on, in rows round the bark and round the plaza.
  const seats = (x: number, z: number, r: number, from: number, to: number, y: number) => {
    const n = Math.round((r * (to - from)) / 1.9)
    for (let i = 0; i < n; i++) {
      const a = from + ((to - from) * (i + 0.5)) / n
      g.box(i % 3 ? stone : 0xbda57f, x + r * Math.cos(a), y, z + r * Math.sin(a), 0.62, 0.48, (r * (to - from)) / n - 0.03, -a)
    }
  }
  const { x, z } = lebermann,
    ly = ground(x, z)
  for (const k of [0, 1, 2, 3]) seats(x, z, 9.4 + k * 1.1, -0.35 + k * 0.05, 2.1 - k * 0.05, ly + 0.26 + k * 0.3)
  const py = ground(350, 116)
  for (const k of [0, 1, 2]) seats(349, 114.6, 9 + k * 1.1, 0.7, 2.3, py + 0.26 + k * 0.36)
  seats(349, 114.4, 8.6, 2.5, 4.1, py + 0.25)
  seats(358.4, 102.6, 4, 2.6, 6.4, ground(358, 102) + 0.24)
  // Climbing logs: posts, and others leaning from one to the next.
  const posts: [number, number, number][] = [[345.4, 117.4, 1.5], [346.6, 114.8, 2.2], [349, 117, 1.9], [349.8, 113.6, 2.6], [352, 115.6, 1.7], [352.6, 111.4, 2.1], [347.4, 119, 1.4], [350.8, 118.6, 2.4]]
  for (const [a, b, h] of posts) g.cyl(0x8a7a66, a, ground(a, b) + h / 2, b, 0.13, h, 0, 0, 7)
  posts.forEach(([a, b, h], i) => {
    const [c, d, H] = posts[(i * 3 + 2) % posts.length],
      [y, Y] = [ground(a, b) + h - 0.25, ground(c, d) + H * 0.55],
      len = Math.hypot(c - a, d - b)
    g.box(0x9b8a72, (a + c) / 2, (y + Y) / 2, (b + d) / 2, Math.hypot(len, Y - y) + 0.5, 0.2, 0.2, -Math.atan2(d - b, c - a), 0, Math.atan2(Y - y, len))
  })
  for (let i = 0; i < 34; i++) {
    const [a, b] = [356.8 + 2.8 * noise(i, 1, 4), 101 + 3 * noise(i, 2, 4)]
    g.cyl(i % 3 ? 0x7fae2e : 0x98c23d, a, ground(a, b) + 0.9, b, 0.035, 1.8 + 0.3 * noise(i, 3, 4), 0.05 * (noise(i, 4, 4) - 0.5), 0, 5)
  }
  // The steel ring that carries the old oak's limbs, tables under it, a food truck beside.
  const [ox, oz, oy] = [345.6, 70.4, top],
    hoop = 24
  for (let i = 0; i < hoop; i++) {
    const a = (i * 2 * Math.PI) / hoop
    g.box(iron, ox + 4.6 * Math.cos(a), oy + 3.7, oz + 4.6 * Math.sin(a), 0.16, 0.26, 1.24, -a)
    if (i % 4 === 0) g.cyl(iron, ox + 4.6 * Math.cos(a), oy + 1.8, oz + 4.6 * Math.sin(a), 0.07, 3.8, 0, 0, 8)
  }
  for (const [a, b] of [[342.6, 68], [349.4, 73.4], [341.4, 73.8]]) {
    const y = waterlooDeck(a, b, -50) ?? ground(a, b)
    g.cyl(0x2b3034, a, y + 0.72, b, 0.5, 0.04, 0, 0, 10)
    g.cyl(0x2b3034, a, y + 0.36, b, 0.04, 0.72, 0, 0, 5)
    for (const t of [0, 2.1, 4.2]) g.box(0x2b3034, a + 0.95 * Math.cos(t), y + 0.45, b + 0.95 * Math.sin(t), 0.4, 0.05, 0.4, -t)
  }
  const [tx, tz, ty] = [331.6, 82.4, ground(331.6, 82.4)]
  g.box(0xd8b13c, tx, ty + 1.5, tz, 2.3, 2.1, 5.6, 0.31)
  g.box(0xe9e6de, tx, ty + 2.7, tz, 2.36, 0.4, 5.66, 0.31)
  g.box(0x2a2d30, tx + 1.12, ty + 1.8, tz + 0.36, 0.1, 0.9, 2.4, 0.31)
  for (const s of [-1.6, 1.6]) g.box(black, tx + s * Math.sin(0.31), ty + 0.36, tz + s * Math.cos(0.31), 2.34, 0.72, 0.72, 0.31)
  // Loose limestone above the pond, and on the bank over the creek.
  const tumble = (p: Point[], n: number, seed: number) => {
    const [X, Z] = [p.map((q) => q[0]), p.map((q) => q[1])]
    for (let i = 0; i < n; i++) {
      const a = Math.min(...X) + (Math.max(...X) - Math.min(...X)) * noise(i, seed, 2),
        b = Math.min(...Z) + (Math.max(...Z) - Math.min(...Z)) * noise(i, seed, 1),
        s = 0.7 + 0.9 * noise(i, seed, 3)
      // Not on the edge of the pond's wall, nor through it.
      if (!inside(a, b, p) || nearest(a, b, westBank.line).far < 1.1) continue
      g.box([0xa49c8c, 0x91897a, 0xb3ac9e][i % 3], a, ground(a, b) + 0.06, b, s * 1.5, 0.42, s, i, 0.36 * (noise(i, seed, 4) - 0.5), 0.5 * (noise(i, seed, 5) - 0.5))
    }
  }
  tumble(rock, 160, 6)
  tumble([[447.4, 137], [460, 136], [456.6, 144.6], [447.4, 152.6]], 34, 7)
  tumble([[450.6, 14], [455.6, 14], [454, 60], [450.6, 60]], 60, 8)
  tumble([[429.6, 30], [432.4, 30], [432, 45.6], [429.4, 45.6]], 22, 9)
  // Low wooden chairs in a row along the kerb.
  for (let i = 0; i < 9; i++) {
    const cx = 402.4 - i * 0.12,
      cz = 19.6 + i * 1.8,
      y = ground(cx, cz) + 0.05,
      c = [0xf0ede4, 0x3f7f86, 0xd08a3a][i % 3]
    g.box(c, cx, y + 0.34, cz, 0.6, 0.05, 0.56, 0, 0, 0.12)
    g.box(c, cx + 0.36, y + 0.66, cz, 0.05, 0.78, 0.56, 0, 0, -0.3)
    for (const s of [-0.33, 0.33]) g.box(c, cx, y + 0.5, cz + s, 0.72, 0.05, 0.12)
  }
  // White tents of the entrance on Red River Street.
  for (const [a, b] of [[452, 12.4], [452.6, 18.6]]) {
    const y = ground(a, b)
    for (const s of [-1.5, 1.5]) for (const t of [-1.5, 1.5]) g.box(0xd5d7d8, a + s, y + 1.15, b + t, 0.06, 2.3, 0.06)
    const corner = [[-1.6, -1.6], [1.6, -1.6], [1.6, 1.6], [-1.6, 1.6]]
    corner.forEach((p, i) => {
      const q = corner[(i + 1) % 4],
        k = g.pos.length / 3
      g.vertex(a + p[0], y + 2.3, b + p[1], 0xf0f0ec)
      g.vertex(a + q[0], y + 2.3, b + q[1], 0xf0f0ec)
      g.vertex(a, y + 3.3, b, 0xf0f0ec)
      g.idx.push(k, k + 1, k + 2)
    })
  }
  // The names on the wall, and the map of the park on its stand.
  const donor = wall(g, northWall[2], northWall[3], 0)
  lettering(donor, 'MOODY AMPHITHEATER', 5.4, 23.85, thick / 2 + 0.03, 0.3, 0x3d4245)
  lettering(donor, 'SHETH STAGE', 5.4, 23.4, thick / 2 + 0.03, 0.16, 0x3d4245)
  const sign = wall(g, [381.6, 11.8], [380.2, 12.6], ground(381, 12))
  sign.box(iron, sign.m, 0.8, 0, 1.6, 1.5, 0.08)
  sign.box(0x2f6b63, sign.m, 0.95, 0.05, 1.4, 0.9, 0.02)
  const gate = wall(g, [418.6, -3.8], [414.6, -1.6], ground(416.6, -2.7))
  gate.box(cast, gate.m, 0.6, 0, gate.length, 1.2, 0.5)
  lettering(gate, 'WATERLOO PARK', gate.m, 0.72, 0.27, 0.32, 0x3c4146)
  const street = wall(g, [340.6, 28.4], [342.4, 22.8], ground(341.4, 25.6))
  street.box(cast, street.m, 0.55, 0, 3.6, 1.1, 0.4)
  lettering(street, 'WATERLOO PARK', street.m, 0.68, 0.22, 0.22, 0x3c4146)
  // Tall lamps along the ways.
  for (const [a, b] of [[383, -50], [394, -44], [402.6, -33], [406, -6], [406.6, 16], [408, 40], [414.6, 60], [398, 73], [384, 81.6], [386, 105], [371, 101], [340.4, 98.4], [330.2, 112], [343, 80], [341.6, 38]]) {
    const y = waterlooDeck(a, b, -50) ?? ground(a, b)
    g.cyl(iron, a, y + 2.6, b, 0.06, 5.2, 0, 0, 8)
    g.box(iron, a, y + 5.2, b, 0.34, 0.1, 0.34)
    l?.box(0xffe0ad, a, y + 5.13, b, 0.28, 0.04, 0.28)
  }
}

export function waterlooExterior(b: Building, g: Batch, ground: Ground, near: boolean, probe = 0.5, l?: Batch) {
  if (!isWaterloo(b.id)) return
  const start = g.uv.length,
    lamps = near ? l : undefined
  water(g, near)
  inlet(g, ground, near)
  gardens(g, ground, near, lamps)
  walls(g, ground, near)
  ivy(g, near)
  amphitheater(g, near, lamps)
  upstairs(g, near, lamps)
  depot(g, near)
  round(g, near, lamps)
  skyway(g, ground, near, lamps)
  arches(g, ground, near)
  probeWindows(g, start, probe)
}
