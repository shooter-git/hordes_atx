import { wall } from './frontage'
import type { Batch, V } from './mesh'
import { block, dice, face, legend, level, polish, stow, tube, tubes } from './springsKit'
import { awningPosts, courtPosts, drum, drumBack, drumRoof, floorLevel, glass, heads, house, houseTurn, lows, porchPosts, roofs, terraceLevel, tops, wallThick, type Low } from './springsPlan'
import { landHere } from './springsGround'
import { wallBlocks } from './springsWalls'
import type { Planting } from './trees'
import type { Point } from './world'

// Draws the Joan Means Khabele Bathhouse. The rubble walls, the porch's ring
// and the glazed drum are the lidar's and the photographs'; what stands inside
// is ours (docs/barton-springs.md).

const lime = 0xaa9f8a,
  coping = 0xa89c87,
  fascia = 0x94836f,
  white = 0xd3d1c9,
  plaster = 0xcfcabb,
  steel = 0x566a75,
  wood = 0x74512f,
  soffit = 0x7b5a3c,
  dark = 0x1e2426
const f = floorLevel
const world = (p: readonly (readonly [number, number])[]) => p.map(([a, b]) => house(a, b))
const spot = (a: number, b: number, y: number): V => {
  const [x, z] = house(a, b)
  return [x, y, z]
}
const front = (a: number, b: number, c: number, d: number, g: Batch) => wall(g, house(a, b), house(c, d), 0)
/** Upright in the house's directions: the turn that the batch's boxes want. */
const turn = houseTurn
const box = (g: Batch, c: number, a: number, b: number, y: number, u: number, h: number, v: number, more = 0) => g.box(c, ...spot(a, b, y), u, h, v, turn + more)
const ring = (deg: number, r: number): Point => {
  const t = (deg * Math.PI) / 180,
    b = Math.min(14, drum.b + Math.sin(t) * r)
  return [Math.max(46.8, drum.a + Math.cos(t) * r), b]
}

/** Walls and roofs, as they are seen from anywhere. */
export function shell(g: Batch) {
  for (const { w, thick, look } of wallBlocks) {
    const [a, b, c, d, hi] = w,
      l = Math.hypot(c - a, d - b),
      [u, v] = [((c - a) / l) * (thick / 2), ((d - b) / l) * (thick / 2)],
      p = world([[a - u - v, b - v + u], [c + u - v, d + v + u], [c + u + v, d + v - u], [a - u + v, b - v - u]]),
      stone = look === 'stone'
    p.forEach((q, i) => face(g, q, p[(i + 1) % 4], stone ? f - 1.3 : f, hi, stone ? lime : plaster, stone ? 'stone' : 'tile'))
    level(g, p, hi, stone ? coping : plaster, false)
  }
  for (const [a, b, c, d, hi, lo] of heads) {
    const l = Math.hypot(c - a, d - b),
      [u, v] = [((c - a) / l) * (wallThick / 2), ((d - b) / l) * (wallThick / 2)]
    block(g, world([[a - v, b + u], [c - v, d + u], [c + v, d - u], [a + v, b - u]]), lo, hi, lime, 'stone', coping, true)
  }
  for (const r of roofs) {
    const high = r.hi > 10.7 && r.hi !== tops.awning
    // White roofs stay clean, where the paint on a street would wear through.
    polish(g, () => block(g, world(r.p as [number, number][]), r.lo, r.hi, high || r.hi === tops.awning ? fascia : coping, 'plain', white))
    level(g, world(r.p as [number, number][]), r.lo - 0.01, high ? 0x8b867b : soffit, false)
  }
  // The porch: a ring round the drum, white above, boarded below.
  for (let i = 0; i < 25; i++) {
    const [p, q] = [-215 + i * 10, -205 + i * 10],
      [a, b, c, d] = [ring(p, drum.r - 0.05), ring(q, drum.r - 0.05), ring(q, drum.porch), ring(p, drum.porch)].map(([m, n]) => house(m, n))
    if (Math.hypot(c[0] - d[0], c[1] - d[1]) < 0.05) continue
    polish(g, () => level(g, [a, b, c, d], 11.3, white, false))
    level(g, [a, b, c, d], 10.94, soffit, false)
    face(g, d, c, 10.92, 11.32, fascia)
  }
  // The drum's bays and its overhanging lid.
  for (let i = 0; i < 24; i++) {
    const [a, b] = [i * 15, i * 15 + 15].map((t) => house(drum.a + Math.cos((t * Math.PI) / 180) * drum.r, drum.b + Math.sin((t * Math.PI) / 180) * drum.r))
    if (i * 15 >= drumBack[0] && i * 15 < drumBack[1]) {
      // Before the faces of the walls that it stands on.
      const [p, q] = [i * 15, i * 15 + 15].map((t) => {
        const [m, n] = ring(t, drum.r)
        return house(Math.max(47.06, m), Math.min(13.74, n))
      })
      face(g, p, q, 10.94, 13.6, lime, 'stone')
      continue
    }
    tube(g, [a[0], 11.25, a[1]], [a[0], 13.6, a[1]], 0.11, 0xb7bcba)
    // A narrower bar in the middle of each bay.
    tube(g, [(a[0] + b[0]) / 2, 11.4, (a[1] + b[1]) / 2], [(a[0] + b[0]) / 2, 13.4, (a[1] + b[1]) / 2], 0.05, 0xb7bcba)
    face(g, a, b, 11.25, 11.45, 0x8d9694)
    face(g, a, b, 13.38, 13.6, 0x8d9694)
  }
  const lid = world(drumRoof.p as [number, number][])
  polish(g, () => block(g, lid, drumRoof.lo, drumRoof.hi, fascia, 'plain', white))
  level(g, lid, drumRoof.lo - 0.01, soffit, false)
  // Machines on the flat roofs.
  for (const [a, b, u, v, h] of [[31, 6.4, 2.2, 1.6, 1.1], [36.4, 9.4, 1.4, 1.2, 0.8], [52.6, 21.4, 2.4, 1.8, 1.1]]) box(g, 0xa9adab, a, b, (a > 46 ? tops.wing : tops.block) + h / 2, u, h, v)
  for (const [a, b] of [...porchPosts, ...awningPosts]) tube(g, spot(a, b, terraceLevel), spot(a, b, b > 30 ? 10.8 : 10.94), 0.13, steel)
}

/** Small high windows in a row: along a wall from the first place to the second, seen from its left. */
function lights(g: Batch, from: Point, to: Point, y: number, groups: number[], each = 3) {
  const w = front(...from, ...to, g)
  for (const t of groups)
    for (let i = 0; i < each; i++) {
      const at = t + (i - (each - 1) / 2) * 0.72
      w.plate(0x5d5a52, at, y, wallThick / 2 + 0.02, 0.64, 0.56)
      w.plate(dark, at, y, wallThick / 2 + 0.035, 0.52, 0.44)
      w.box(0x8a8374, at, y - 0.31, wallThick / 2 + 0.03, 0.7, 0.06, 0.12)
    }
}

/** What is only seen from near by, and the rooms. */
export function rooms(g: Batch, film: Batch, l: Batch) {
  lights(g, [46.8, -1], [26.4, -1], 10.05, [2.4, 14.6, 18.2])
  lights(g, [46.8, 1.8], [26.4, 1.8], 11.9, [3, 10.2, 17.4])
  lights(g, [26.4, 0], [0, 0], 9.4, [4, 12, 21])
  lights(g, [81, 13], [58.5, 13], 9.4, [4, 11.4, 18])
  lights(g, [26.4, 14], [33.8, 14], 11.6, [3.6])
  lights(g, [36.2, 14], [46.8, 14], 11.6, [3, 7.4])
  lights(g, [46.8, 31], [51.4, 31], 9.8, [2.3])
  lights(g, [58.5, 27.8], [58.5, 20.9], 11.8, [2.4, 5])
  // Its new name beside the way in, and the exhibition's banner.
  const strip = front(46.8, -1, 26.4, -1, g),
    d = wallThick / 2 + 0.02
  legend(strip, 'JOAN MEANS KHABELE', 11, 9.47, d, 0.385, 0x262521)
  legend(strip, 'BATHHOUSE', 11, 8.8, d, 0.385, 0x262521)
  strip.plate(0x2f6f73, 6.3, 9.15, d, 1.1, 1.9)
  strip.plate(0x86b8a0, 6.3, 8.6, d + 0.005, 1.1, 0.62)
  legend(strip, 'SPLASH', 6.3, 9.72, d + 0.01, 0.2, 0xf0f3ea, 0.98, 1.25)
  // The hall's glass: thin bars, and panes that the light falls through.
  for (const line of glass)
    line.forEach((a, i) => {
      const p = spot(...a, f)
      tube(g, p, [p[0], 10.95, p[2]], 0.075, steel)
      if (!i) return
      const o = spot(...line[i - 1], f)
      for (const y of [f + 0.05, f + 0.92, 10.1]) tube(g, [o[0], y, o[2]], [p[0], y, p[2]], 0.06, steel)
      film.quad(o, p, [p[0], 10.95, p[2]], [o[0], 10.95, o[2]], 0x8fa3a5)
    })
  for (let i = 0; i < 24; i++) {
    if (i * 15 >= drumBack[0] && i * 15 < drumBack[1]) continue
    const [a, b] = [i * 15, i * 15 + 15].map((t) => spot(drum.a + Math.cos((t * Math.PI) / 180) * drum.r, drum.b + Math.sin((t * Math.PI) / 180) * drum.r, 11.4))
    film.quad(a, b, [b[0], 13.5, b[2]], [a[0], 13.5, a[2]], 0x9fb0b0)
  }
  // The two doors of the hall, folded back, with the bar over them.
  for (const [s, e] of [[-102, -78], [-44, -20]]) {
    const [a, b] = [s, e].map((t) => spot(...ring(t, drum.r), f))
    tube(g, [a[0], 10.1, a[2]], [b[0], 10.1, b[2]], 0.09, steel)
    film.quad([a[0], 10.1, a[2]], [b[0], 10.1, b[2]], [b[0], 10.95, b[2]], [a[0], 10.95, a[2]], 0x8fa3a5)
    for (const t of [s, e]) {
      const [p, q] = [spot(...ring(t, drum.r), f), spot(...ring(t, drum.r + 1.05), f)]
      for (const y of [f + 0.1, f + 1.02, f + 2.3]) tube(g, [p[0], y, p[2]], [q[0], y, q[2]], 0.07, steel)
      tube(g, q, [q[0], f + 2.33, q[2]], 0.07, steel)
      film.quad([p[0], f + 0.1, p[2]], [q[0], f + 0.1, q[2]], [q[0], f + 2.3, q[2]], [p[0], f + 2.3, p[2]], 0x8fa3a5)
    }
  }
  // Lamps under the porch, in the lid and in the rooms.
  for (const deg of [-155, -130, -105, -75, -50, -25, 0]) l.cyl(0xffdca6, ...spot(...ring(deg, 6.2), 10.915), 0.13, 0.03, 0, 0, 10)
  for (const [a, b, y] of [[30, 4.6, 12.46], [36.6, 4.6, 12.46], [43, 4.6, 12.46], [30, 10.6, 12.46], [36.6, 10.6, 12.46], [43, 10.6, 12.46], [50, 18.5, 12.4], [55, 18.5, 12.4], [50, 24.5, 12.4], [55, 24.5, 12.4]]) l.box(0xffe6bd, ...spot(a, b, y), 1.3, 0.04, 0.2, turn)
  g.oval(0xd9c9a4, ...spot(...ring(-90, 7.7), 10.72), 0.17, 0.17, 0.17)
  // A pattern in the hall's floor: a ring and the points of the wind.
  const middle: Point = [drum.a, drum.b]
  for (const [r, w, c] of [[3.7, 0.28, 0x5b6f70], [1.5, 0.14, 0x8c6b45]])
    for (let i = 0; i < 24; i++) {
      const p = (t: number, q: number) => house(middle[0] + Math.cos((t * Math.PI) / 12) * q, middle[1] + Math.sin((t * Math.PI) / 12) * q)
      level(g, [p(i, r), p(i + 1, r), p(i + 1, r + w), p(i, r + w)], f + 0.012, c, false)
    }
  // The ways to each side, by name.
  for (const [a, b, c, e, word] of [[58.3, 21, 58.3, 18.6, 'MEN'], [47, 16.1, 47, 18.5, 'WOMEN'], [26.6, 10.2, 26.6, 7.8, 'WOMEN'], [51.8, 14.2, 49.4, 14.2, 'POOL'], [54, 30.8, 51.4, 30.8, 'POOL']] as [number, number, number, number, string][]) {
    const w = front(a, b, c, e, g)
    for (const s of [1, -1]) {
      const o = s > 0 ? w : wall(g, house(c, e), house(a, b), 0)
      o.plate(0x2a5259, o.m, 10.15, wallThick / 2 + 0.03, 1.8, 0.44)
      legend(o, word, o.m, 10.15, wallThick / 2 + 0.05, 0.27, 0xf1eee2)
    }
  }
  exhibition(g)
  for (const o of lows) piece(g, film, o)
  dressing(g)
  terrace(g)
}

/** Boards of the exhibition: the springs, the aquifer, the salamander, and the one who swam here. */
function exhibition(g: Batch) {
  const boards: [number, number, number, number, string, string][] = [
    [30, 6.4, 36, 6.4, 'THE SPRINGS', '68 F ALL YEAR'], [36, 6.4, 30, 6.4, 'EDWARDS AQUIFER', 'RAIN TO SPRING'],
    [40, 3.4, 40, 9, 'JOAN MEANS KHABELE', 'SWIM-IN 1960'], [40, 9, 40, 3.4, 'SALAMANDER', 'ONLY HERE'],
  ]
  boards.forEach(([a, b, c, d, word, line], k) => {
    const w = front(a, b, c, d, g),
      ink = 0xe8e4d4
    w.plate([0x23555c, 0x4a4f3a, 0x6b4436, 0x2c4a3c][k], w.m, f + 1.42, 0.09, w.length - 0.3, 1.75)
    legend(w, word, w.m, f + 2.03, 0.1, 0.32, ink, w.length - 0.9)
    legend(w, line, w.m, f + 1.63, 0.1, 0.22, 0xc9d6c2, w.length - 0.9)
    // Bands of water, of rock, or of bank below the words.
    for (let i = 0; i < 26; i++) {
      const t = 0.4 + ((w.length - 0.8) * (i + 0.5)) / 26,
        h = 0.18 + 0.12 * Math.sin(i * 0.55 + k * 2)
      w.plate([0x4d9a93, 0x9a8a63, 0x3f8f8e, 0x5b7a4a][k], t, f + 0.68 + h / 2, 0.1, (w.length - 0.8) / 26 + 0.004, h)
      w.plate([0x2f7d84, 0x76684c, 0x2d6f78, 0x3f5c3b][k], t, f + 0.68 + h * 0.3, 0.105, (w.length - 0.8) / 26 + 0.004, h * 0.6)
    }
    if (k === 3) {
      const at = (t: number, h: number) => w.at(w.m + t, f + 1.12 + h, 0.12),
        skin = 0xb98a5a
      tubes(g, 0.05, skin, at(-0.95, 0.1), at(-0.75, 0), at(-0.4, 0.02))
      tube(g, at(-0.45, 0.02), at(0.4, 0.05), 0.14, skin)
      tube(g, at(0.38, 0.05), at(0.66, 0.08), 0.2, skin)
      for (const t of [-0.32, 0.3]) for (const s of [-1, 1]) tubes(g, 0.035, skin, at(t, 0.04), at(t + 0.12 * s, 0.04 + 0.15 * s), at(t + 0.24, 0.04 + 0.19 * s))
      for (const s of [-1, 1]) tubes(g, 0.03, 0xa8473a, at(0.42, 0.06), at(0.34, 0.06 + 0.13 * s))
    }
  })
}

/** Counters, benches, cases, beds and lockers. */
function piece(g: Batch, film: Batch, { a, b, u, v, h, look }: Low) {
  stow(g)
  const long = u > v,
    size = long ? u : v,
    p = (s: number, t: number): Point => (long ? [a + s, b + t] : [a + t, b + s]),
    w = long ? v : u,
    put = (c: number, s: number, t: number, y: number, l: number, r: number, d: number, more = 0) => box(g, c, ...p(s, t), y, long ? l : d, r, long ? d : l, more)
  if (look === 'bench') {
    for (const t of [-0.17, 0, 0.17]) put(wood, 0, t, f + h - 0.03, size * 2, 0.05, 0.14)
    for (const s of [-size + 0.3, size - 0.3]) put(0x7d7869, s, 0, f + h / 2 - 0.04, 0.12, h - 0.08, 0.4)
  } else if (look === 'counter') {
    block(g, world([p(-size, -w), p(size, -w), p(size, w), p(-size, w)] as [number, number][]), f, f + h - 0.07, 0xa99d86, 'stone')
    put(wood, 0, 0, f + h - 0.03, size * 2 + 0.2, 0.07, w * 2 + 0.16)
    put(0x2b3032, -1.4, 0, f + h + 0.14, 0.42, 0.3, 0.38, 0.2)
    put(0xb9b4a6, 0.9, 0.05, f + h + 0.05, 0.5, 0.1, 0.36, -0.15)
    const w2 = front(a + 1.6, b - w - 0.24, a - 1.6, b - w - 0.24, g)
    legend(w2, 'ADMISSION', w2.m, f + 0.58, 0.06, 0.3, 0x262521)
  } else if (look === 'lockers') {
    const n = Math.round((size * 2) / 0.4)
    for (let i = 0; i < n; i++) {
      const s = -size + ((i + 0.5) * size * 2) / n
      put(i % 3 ? 0x4d6e78 : 0x5c7d86, s, 0, f + h / 2, 0.39, h, w * 2)
      for (const side of [-1, 1]) for (const y of [0.5, 1.45]) put(0x20292c, s + 0.12, side * (w + 0.005), f + y, 0.03, 0.12, 0.02)
    }
  } else if (look === 'case') {
    put(0x5a4a38, 0, 0, f + 0.38, size * 2, 0.76, w * 2)
    const c = world([p(-size, -w), p(size, -w), p(size, w), p(-size, w)] as [number, number][])
    c.forEach((q, i) => {
      const r = c[(i + 1) % 4]
      film.quad([q[0], f + 0.76, q[1]], [r[0], f + 0.76, r[1]], [r[0], f + h, r[1]], [q[0], f + h, q[1]], 0xa9babb)
    })
    level(film, c, f + h, 0xa9babb, false)
    // Fossils of the limestone.
    for (let i = 0; i < Math.round(size * 3); i++) g.oval([0x9c8a6a, 0x7d6b50, 0xb7a684][i % 3], ...spot(...p(-size + 0.25 + i * 0.6, 0.08 * (i % 2 ? 1 : -1)), f + 0.8), 0.13, 0.06, 0.11, 0, i, 0)
  } else if (look === 'pier') {
    block(g, world([[a - u, b - v], [a + u, b - v], [a + u, b + v], [a - u, b + v]]), terraceLevel - 1.2, 10.3, lime, 'stone', coping)
  } else {
    const inner = look === 'bed',
      foot = inner ? Math.min(...[-size, 0, size].map((s) => landHere(...house(...p(s, 0))))) - 0.2 : f,
      y = (inner ? Math.max(...[-size, 0, size].map((s) => landHere(...house(...p(s, 0))))) : f) + h,
      edge = (k: number) => world([p(-size + k, -w + k), p(size - k, -w + k), p(size - k, w - k), p(-size + k, w - k)] as [number, number][])
    const [o, i] = [edge(0), edge(0.32)]
    o.forEach((q, k) => {
      const r = o[(k + 1) % 4],
        [m, n] = [i[k], i[(k + 1) % 4]]
      face(g, q, r, foot, y, lime, 'stone')
      g.quad([q[0], y, q[1]], [r[0], y, r[1]], [n[0], y, n[1]], [m[0], y, m[1]], coping)
    })
    level(g, i, y - 0.08, 0x4a3b2b)
  }
}

/** The open courts: showers, basins, stalls, and the palm in the west one. */
function dressing(g: Batch) {
  const chrome = 0xb6bcbd
  // Showers along the walls, each with its pipe, its rose and its tap.
  const shower = (a: number, b: number, s: number) => {
    tubes(g, 0.035, chrome, spot(a, b, f + 1.05), spot(a, b, f + 2.05), spot(a, b + 0.24 * s, f + 2.12))
    g.cyl(chrome, ...spot(a, b + 0.27 * s, f + 2.07), 0.08, 0.05, 0, 0, 8)
    box(g, chrome, a, b, f + 1.05, 0.13, 0.13, 0.06)
  }
  for (const a of [4.4, 6, 7.4, 9.8, 11.4, 12.7, 15, 16.4, 17.8, 20, 21.6, 23]) shower(a, 3.05, 1)
  for (const a of [68.4, 69.8, 71.8, 73.2, 75.4, 76.8]) shower(a, 16.05, 1)
  // Stalls with their doors ajar.
  for (const [n, from, step, b, s] of [[12, 4.7, 1.66, 12.9, -1], [4, 59.4, 1, 17.1, 0]])
    for (let i = 0; i < n; i++) {
      const a = from + i * step
      if (s) box(g, i % 4 === 2 ? 0x6b8a8c : 0x7f9a98, a, b - 0.32, f + 1.05, 0.72, 1.7, 0.04, 1.1 + 0.4 * dice(i, b))
      box(g, 0xe2e1da, a, b + 1.9 * (s ? 1 : -1.6), f + 0.22, 0.38, 0.42, 0.5)
    }
  // Basins and mirrors by the ways in.
  for (const a of [21, 22.3, 23.6]) {
    box(g, 0xe2e1da, a, 17.5, f + 0.8, 0.6, 0.16, 0.46)
    box(g, 0x93a6aa, a, 17.76, f + 1.5, 0.5, 0.7, 0.03)
  }
  for (const [a, b] of courtPosts) tube(g, spot(a, b, f), spot(a, b, tops.court - 0.3), 0.11, steel)
  // Hoses, a bucket, a towel left behind.
  g.cyl(0x5d6a55, ...spot(1.2, 3, f + 0.16), 0.2, 0.32, 0, 0, 9)
  box(g, 0xa7483c, 7, 9, f + 0.48, 0.5, 0.03, 0.9)
  box(g, 0x3f7b93, 71.2, 20.9, f + 0.48, 0.9, 0.03, 0.42)
  // The palm.
  const at = spot(23.6, 10.6, f + 0.4)
  for (let i = 0; i < 7; i++) g.cyl(i % 2 ? 0x6d5a41 : 0x7b674b, at[0], at[1] + 0.22 + i * 0.44, at[2], 0.17 - i * 0.008, 0.46, 0, 0, 7)
  for (let i = 0; i < 17; i++) {
    const t = i * 2.4,
      up = 0.75 - (i % 5) * 0.42,
      [u, v] = [Math.cos(t), Math.sin(t)],
      y = at[1] + 3.2,
      end: V = [at[0] + u * 0.75, y + 0.45 * up, at[2] + v * 0.75]
    tube(g, [at[0], y, at[2]], end, 0.03, 0x5e6b35)
    for (let k = -3; k <= 3; k++) {
      const r = t + k * 0.3,
        n = g.pos.length / 3,
        c = i % 6 === 4 ? 0x8a7a4c : 0x4f6b33
      g.vertex(end[0] - v * 0.03, end[1], end[2] + u * 0.03, c)
      g.vertex(end[0] + v * 0.03, end[1], end[2] - u * 0.03, c)
      g.vertex(end[0] + Math.cos(r) * 0.85, end[1] + up * 0.5 - 0.22 - Math.abs(k) * 0.05, end[2] + Math.sin(r) * 0.85, c, 0, 0, 1.2)
      g.triangle(n, n + 1, n + 2)
    }
  }
}

/** Behind the house: tables under the awning, and the gate where one pays. */
function terrace(g: Batch) {
  for (const [a, b, r] of [[63, 32.7, 0], [68.6, 32.9, 0.06], [86, 32.6, -0.05]]) table(g, ...house(a, b), terraceLevel, turn + r)
  // The gate's board, a flat roof over it, and the leaves folded back.
  const w = front(87.9, 26.42, 83, 26.12, g)
  w.box(fascia, w.m, 10.45, 0, w.length + 1.4, 0.24, 2.6)
  w.box(0x9fb3b3, w.m, 9.95, 0, w.length, 0.66, 0.06)
  // Lettered beside the pier, which stands before the board's one end on either side.
  for (const [o, m] of [[w, 2.22], [wall(g, house(83, 26.12), house(87.9, 26.42), 0), w.length - 2.22]] as const) legend(o, 'BARTON SPRINGS', m, 9.95, 0.05, 0.36, 0x143a43, 4.05)
  tube(g, spot(87.9, 26.42, terraceLevel - 0.6), spot(87.9, 26.42, 10.35), 0.12, steel)
  for (const [a, b, s] of [[84, 26.2, -0.35], [87.6, 26.4, 0.35]]) for (let i = 0; i <= 11; i++) tube(g, spot(a + s * (i / 11), b + 0.14 * i, terraceLevel - 0.15), spot(a + s * (i / 11), b + 0.14 * i, terraceLevel + 1.85), 0.028, 0x23282a)
  // What it costs and what is forbidden, on the wall beside it.
  const e = front(81, 30.4, 81, 13, g)
  for (const [t, c, word] of [[2.4, 0xe4e2d6, 'RULES'], [3.6, 0xe4e2d6, 'FEES'], [4.8, 0x2f5a60, 'HOURS']] as const) {
    e.plate(0x4b4f4d, t, 9.1, wallThick / 2 + 0.02, 0.9, 1.15)
    e.plate(c, t, 9.1, wallThick / 2 + 0.03, 0.82, 1.07)
    for (let i = 0; i < 5; i++) e.plate(c === 0x2f5a60 ? 0xd9d6c6 : 0x55605f, t, 9.27 - i * 0.14, wallThick / 2 + 0.035, 0.6 - 0.2 * dice(i, t), 0.045)
    legend(e, word, t, 9.5, wallThick / 2 + 0.04, 0.16, c === 0x2f5a60 ? 0xf1eee2 : 0x232b2b, 0.72)
  }
}
/** A picnic table with its two benches. */
export function table(g: Batch, x: number, z: number, y: number, r: number, c = 0x6d6353) {
  const at = (s: number, t: number, h: number): V => [x + s * Math.cos(r) + t * Math.sin(r), y + h, z - s * Math.sin(r) + t * Math.cos(r)]
  g.box(c, ...at(0, 0, 0.75), 1.9, 0.06, 0.78, r)
  for (const s of [-1, 1]) {
    g.box(c, ...at(0, 0.72 * s, 0.44), 1.9, 0.05, 0.28, r)
    tube(g, at(0.62 * s, -0.75, 0.4), at(0.62 * s, 0.75, 0.4), 0.06, 0x3c4040)
    for (const t of [-1, 1]) tube(g, at(0.62 * s, 0.6 * t, 0), at(0.62 * s, 0.24 * t, 0.74), 0.06, 0x3c4040)
  }
}
/** Shrubs and grasses in the beds of the front. */
export function houseBeds(planting: Planting) {
  for (const o of lows)
    if (o.look === 'bed' || o.look === 'planter')
      for (let i = 0; i < o.u * o.v * 2.2; i++) {
        const [a, b] = [o.a + (dice(i, o.a, 1) * 2 - 1) * (o.u - 0.4), o.b + (dice(i, o.a, 2) * 2 - 1) * Math.max(0.05, o.v - 0.42)],
          [x, z] = house(a, b),
          // Kept low below the name.
          low = o.b < -2 && a > 31.4 && a < 40.4,
          r = (0.3 + 0.24 * dice(i, o.a, 3)) * (low ? 0.5 : 1)
        planting.shrub([x, (o.look === 'bed' ? landHere(x, z) : f) + o.h - 0.15, z], r, r * (0.8 + 0.6 * dice(i, o.a, 4)))
      }
}
