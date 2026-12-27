import { drape } from './eastAvenueGround'
import { wall } from './frontage'
import { random, type Batch, type V } from './mesh'
import { basins, block, boulder, circle, grid, guns, level, officersWall, sites, spot, stances, wallLine, wallTop, type Site, type SiteId } from './monumentPlan'
import { lettering } from './rioLetters'
import { mid, tint } from './uptownKit'
import type { Point } from './world'

// The stone of the Capitol's monuments, their brick rings, hedges, guns and
// fountains, measured from photographs (docs/monuments.md). The bronze figures
// on them come later, from src/bronzeFigures.ts. Texts are cut short: each
// stone carries its name and a panel where the rest stands.
type Ground = (x: number, z: number) => number
const pale = 0xcdc6b5,
  grey = 0x9fa09a,
  slate = 0x7f827e,
  pink = 0xc39c86,
  red = 0x96594b,
  dark = 0x262b2e,
  bronze = 0x4c4031,
  white = 0xd9d5ca,
  concrete = 0xbdb3a2,
  brick = 0x965c49,
  leaf = 0x41592c

/** One monument: courses and slabs in metres to its right, up from the ground, and out from its front. */
class Stone {
  readonly y: number
  constructor(
    readonly g: Batch,
    private ground: Ground,
    readonly site: Site
  ) {
    this.y = level(site, ground)
  }
  /** The same place seen from another side. */
  turned(degrees: number) {
    return new Stone(this.g, () => this.y, { ...this.site, face: this.site.face + degrees, floor: this.y })
  }
  at = (u: number, y: number, d: number): V => {
    const [x, z] = spot(this.site, u, d)
    return [x, this.y + y, z]
  }
  /** A solid between two outlines of as many corners. */
  rise(c: number, y: number, Y: number, p: Point[], q = p, lid: number | false = c) {
    p.forEach((a, i) => {
      const j = (i + 1) % p.length
      this.g.quad(this.at(a[0], y, a[1]), this.at(p[j][0], y, p[j][1]), this.at(q[j][0], Y, q[j][1]), this.at(q[i][0], Y, q[i][1]), c)
    })
    if (lid !== false) this.g.cap(q.map(([u, d]) => spot(this.site, u, d)), this.y + Y, lid)
  }
  /** A square course by its half width and half depth, below and above. */
  course(c: number, y: number, Y: number, w: number, d = w, W = w, D = d, u = 0, v = 0) {
    this.rise(c, y, Y, block(w, d, u, v), block(W, D, u, v))
  }
  /** A flat plate on the front: its middle, its size and how far out it lies. */
  plate(c: number, u: number, y: number, w: number, h: number, d: number, back = 0.04) {
    this.rise(tint(c, 0.8), y - h / 2, y + h / 2, block(w / 2, back / 2, u, d - back / 2), undefined, tint(c, 0.9))
    this.g.quad(this.at(u + w / 2, y - h / 2, d + 0.003), this.at(u - w / 2, y - h / 2, d + 0.003), this.at(u - w / 2, y + h / 2, d + 0.003), this.at(u + w / 2, y + h / 2, d + 0.003), c)
  }
  /** Rows of small print, too fine to read. */
  print(c: number, u: number, y: number, w: number, h: number, d: number, rows: number) {
    for (let i = 0; i < rows; i++) {
      const Y = y + h / 2 - (i * h) / Math.max(1, rows - 1),
        k = (w / 2) * (0.72 + 0.28 * Math.abs(Math.sin(i * 2.7 + w * 9)))
      this.g.quad(this.at(u + k, Y - 0.016, d), this.at(u - k, Y - 0.016, d), this.at(u - k, Y + 0.016, d), this.at(u + k, Y + 0.016, d), c)
    }
  }
  letters(word: string, y: number, d: number, size: number, c: number, weight = 0.4) {
    const [a, b] = [spot(this.site, 6, d), spot(this.site, -6, d)]
    lettering(wall(this.g, a, b, this.y), word, 6, y, 0, size, c, undefined, weight)
  }
  /** A flat disc on the front. */
  disc(c: number, u: number, y: number, r: number, d: number, n = 14) {
    const i = this.g.pos.length / 3
    this.g.vertex(...this.at(u, y, d), c)
    for (let k = 0; k <= n; k++) this.g.vertex(...this.at(u + r * Math.sin((k * 2 * Math.PI) / n), y + r * Math.cos((k * 2 * Math.PI) / n), d), c)
    for (let k = 1; k <= n; k++) this.g.triangle(i, i + k, i + k + 1)
  }
  star(c: number, u: number, y: number, r: number, d: number) {
    const i = this.g.pos.length / 3
    this.g.vertex(...this.at(u, y, d), c)
    for (let k = 0; k <= 10; k++) {
      const q = k % 2 ? r * 0.4 : r
      this.g.vertex(...this.at(u + q * Math.sin((k * Math.PI) / 5), y + q * Math.cos((k * Math.PI) / 5), d), c)
    }
    for (let k = 1; k <= 10; k++) this.g.triangle(i, i + k, i + k + 1)
  }
  /** An upright slab cut to an outline of widths and heights. */
  slab(c: number, outline: Point[], back: number, front: number, edge = tint(c, 0.86)) {
    const n = outline.length
    outline.forEach(([u, y], i) => {
      const [U, Y] = outline[(i + 1) % n]
      this.g.quad(this.at(u, y, back), this.at(U, Y, back), this.at(U, Y, front), this.at(u, y, front), edge)
    })
    const [mu, my] = mid(outline)
    for (const d of [back, front]) {
      const k = this.g.pos.length / 3
      this.g.vertex(...this.at(mu, my, d), c)
      for (const [u, y] of outline) this.g.vertex(...this.at(u, y, d), c)
      for (let i = 0; i < n; i++) this.g.triangle(k, k + 1 + i, k + 1 + ((i + 1) % n))
    }
  }
  /** Paving between two radii that follows the ground; k stretches it to the front and back, its two edges alike or each its own way. */
  band(c: number, r: number, R: number, h: number, k: number | [number, number] = 1, n = 36, from = 0, to = 360, alt = c) {
    const [cx, cz] = [this.site.x, this.site.z]
    const p = (q: number, i: number): V => {
      const a = ((from + ((to - from) * i) / n) * Math.PI) / 180,
        [x, z] = spot({ x: cx, z: cz, face: this.site.face }, q * Math.sin(a), q * (typeof k === 'number' ? k : k[q === r ? 0 : 1]) * Math.cos(a))
      return [x, this.ground(x, z) + h, z]
    }
    for (let i = 0; i < n; i++) this.g.quad(p(r, i), p(r, i + 1), p(R, i + 1), p(R, i), i % 2 ? c : alt)
  }
  /** A curved wall or kerb: radii, heights, angles from the front. */
  curve(c: number, r: number, R: number, y: number, Y: number, from: number, to: number, n: number, k: number | [number, number] = 1, lid = tint(c, 1.12)) {
    const p = (q: number, h: number, i: number) => {
      const a = ((from + ((to - from) * i) / n) * Math.PI) / 180
      return this.at(q * Math.sin(a), h, q * (typeof k === 'number' ? k : k[q === r ? 0 : 1]) * Math.cos(a))
    }
    for (let i = 0; i < n; i++) {
      this.g.quad(p(r, y, i), p(r, y, i + 1), p(r, Y, i + 1), p(r, Y, i), c)
      this.g.quad(p(R, y, i), p(R, y, i + 1), p(R, Y, i + 1), p(R, Y, i), c)
      this.g.quad(p(r, Y, i), p(r, Y, i + 1), p(R, Y, i + 1), p(R, Y, i), lid)
      if (y > 0.3) this.g.quad(p(r, y, i), p(r, y, i + 1), p(R, y, i + 1), p(R, y, i), tint(c, 0.7))
    }
    if (to - from < 360) for (const i of [0, n]) this.g.quad(p(r, y, i), p(R, y, i), p(R, Y, i), p(r, Y, i), c)
  }
  /** A clipped hedge. */
  hedge(r: number, R: number, h: number, k = 1, from = 0, to = 360) {
    this.curve(leaf, r, R, -0.4, h * 0.9, from, to, 24, k, tint(leaf, 1.3))
    this.curve(tint(leaf, 1.15), r + 0.06, R - 0.06, h * 0.9, h, from, to, 24, k, tint(leaf, 1.45))
  }
}
/** Lays a floor over the ground. */
function floor(g: Batch, ground: Ground, p: Point[], h: number, c: number) {
  for (const q of drape(p, 2.4)) {
    const k = g.pos.length / 3
    for (const [x, z] of q) g.vertex(x, ground(x, z) + h, z, c)
    for (let i = 2; i < q.length; i++) g.triangle(k, k + i - 1, k + i)
  }
}
/** A brick walk with darker edging, round a hedge. */
function ringWalk(s: Stone, r: number, R: number, k = 1) {
  s.band(tint(brick, 0.82), r, r + 0.2, 0.1, k)
  s.band(brick, r + 0.2, R - 0.2, 0.1, k, 48, 0, 360, tint(brick, 1.07))
  s.band(tint(brick, 0.82), R - 0.2, R, 0.1, k)
}
const greens = [0x4a5f34, 0x586b3b, 0x3f5530, 0x66703f]
/** A low shrub of one or two lumps, no two alike. */
function shrub(s: Stone, rng: () => number, q: number, a: number, w: number, i: number, k = 1) {
  const u = q * Math.sin(a),
    d = q * k * Math.cos(a)
  for (let n = 0; n < 1 + (i % 2); n++) {
    const [x, , z] = s.at(u + n * w * 0.7 * Math.sin(i * 2.4), 0, d + n * w * 0.7 * Math.cos(i * 2.4)),
      size = w * (n ? 0.72 : 1)
    s.g.oval(tint(greens[(i + n) % 4], 0.9 + 0.2 * rng()), x, s.y + 0.1 + size * 0.45, z, size, size * 0.75, size, 0, i * 1.7 + n, 0, true)
  }
}
/** Beds of low planting outside a ring, open where the walks come through. */
function beds(s: Stone, r: number, R: number, gaps: [number, number][]) {
  const rng = random(Math.round(s.y * 1000))
  for (const [from, to] of gaps) {
    s.band(0x57402f, r, R, 0.09, 1, 14, from, to)
    s.curve(0xc6b9a2, R, R + 0.14, -0.3, 0.16, from, to, 14)
    const n = Math.round((to - from) / 6)
    for (let i = 0; i < n; i++) shrub(s, rng, r + (R - r) * (0.3 + 0.36 * (i % 2) + 0.1 * rng()), ((from + ((i + 0.3 + 0.4 * rng()) * (to - from)) / n) * Math.PI) / 180, 0.2 + 0.14 * rng(), i)
  }
}

function firemen(s: Stone) {
  ringWalk(s, 1.2, 4.35)
  // Low polished walls in two halves, open to the walks at the front and back.
  for (const from of [22, 202]) {
    s.curve(0x86685d, 4.35, 5.05, -0.4, 0.62, from, from + 136, 14)
    s.curve(0xb7a08f, 4.28, 5.12, 0.62, 0.74, from, from + 136, 14)
  }
  const rough = tint(pale, 0.9)
  s.course(rough, -0.5, 0.5, 1.65, 1.65, 1.58, 1.58)
  s.course(rough, 0.5, 1, 1.35, 1.35, 1.28, 1.28)
  s.course(pale, 1, 1.3, 1.1)
  s.course(pale, 1.3, 1.8, 0.95, 0.95, 0.9, 0.9)
  s.course(pale, 1.8, 4.65, 0.76, 0.76, 0.69, 0.69)
  s.course(pale, 4.65, 4.85, 0.76, 0.76, 0.88, 0.88)
  s.course(pale, 4.85, 5.42, 0.84)
  s.course(pale, 5.42, 5.52, 0.92)
  s.course(pale, 5.52, 5.74, 0.88, 0.88, 0.62, 0.62)
  s.course(pale, 5.74, 6.55, 0.62, 0.62, 0.48, 0.48)
  s.course(pale, 6.55, 6.68, 0.5)
  s.course(pale, 6.68, 7.24, 0.43)
  for (let k = 0; k < 4; k++) {
    const f = s.turned(k * 90)
    f.slab(tint(pale, 0.82), [[0.6, 1.98], [-0.6, 1.98], [-0.56, 4.42], [0.56, 4.42]], 0.6, 0.765)
    f.print(0x8d8776, 0, 3.2, 0.95, 2.1, 0.78, 12)
    // An engine of the day on the frieze, a star over it.
    if (k % 2 === 0) {
      f.plate(tint(pale, 0.88), 0, 5.14, 1.1, 0.1, 0.87)
      for (const u of [-0.42, 0.42]) f.disc(tint(pale, 0.74), u, 5.1, 0.15, 0.876)
    }
    f.star(tint(pale, 0.78), 0, 6.12, 0.19, 0.575)
  }
  s.letters('VOLUNTEER FIREMEN', 1.55, 0.935, 0.095, 0x6b6657)
}

function confederate(s: Stone) {
  ringWalk(s, 4.3, 5.7, 0.86)
  s.band(leaf, 0.5, 3.6, 0.1, 0.86, 24)
  s.hedge(3.55, 4.15, 0.85, 0.86)
  s.course(tint(grey, 1.08), -0.5, 0.32, 3.1, 2.35)
  s.course(slate, 0.32, 0.98, 2.82, 2.07)
  s.course(grey, 0.98, 1.38, 2.78, 2.03, 2.42, 1.67)
  s.course(grey, 1.38, 1.6, 2.38, 1.63)
  s.course(slate, 1.6, 3.62, 2.2, 1.45)
  for (const u of [-1, 1]) for (const d of [-1, 1]) s.course(grey, 1.6, 3.62, 0.3, 0.3, 0.27, 0.27, u * 1.98, d * 1.23)
  s.course(grey, 3.62, 3.86, 2.3, 1.55, 2.66, 1.91)
  s.course(tint(grey, 1.1), 3.86, 4, 2.72, 1.97)
  for (const [u, , d] of stances.confederate!.slice(1).map((q) => [q[1], 0, q[3]])) {
    s.course(slate, 4, 4.46, 0.56, 0.56, 0.5, 0.5, u, d)
    s.course(grey, 4.46, 4.56, 0.6, 0.6, 0.6, 0.6, u, d)
  }
  s.course(grey, 4, 4.5, 0.92, 0.92, 0.88, 0.88)
  s.course(slate, 4.5, 5.55, 0.82)
  s.course(grey, 5.55, 6.9, 0.76, 0.76, 0.72, 0.72)
  s.course(tint(grey, 1.1), 6.9, 7.16, 0.76, 0.76, 0.88, 0.88)
  for (let k = 0; k < 4; k++) {
    const f = s.turned(k * 90),
      [w, d] = k % 2 ? [1.7, 2.2] : [3.1, 1.45]
    f.plate(0xb4b4aa, 0, 2.6, w, 1.5, d + 0.05)
    f.print(0x7f7f76, 0, 2.55, w * 0.8, 1.1, d + 0.056, 7)
    f.plate(0xb4b4aa, 0, 6.25, 1.12, 1, 0.8)
    f.print(0x7f7f76, 0, 6.25, 0.86, 0.72, 0.806, 5)
  }
  s.letters('CONFEDERATE DEAD', 4.27, 0.935, 0.115, 0x55574f)
}

function alamo(s: Stone) {
  ringWalk(s, 3.75, 5)
  s.band(leaf, 0.5, 3.75, 0.1, 1, 24)
  s.hedge(3.42, 3.72, 0.3, 1, 20, 340)
  beds(s, 5, 6.1, [[18, 162], [198, 342]])
  const rough = tint(pink, 0.92),
    light = 0xc9b9a6
  s.course(rough, -0.5, 0.22, 2.75)
  s.course(tint(pink, 1.05), 0.22, 0.42, 2.4)
  for (const u of [-1.5, 1.5])
    for (const d of [-1.5, 1.5]) {
      s.course(rough, 0.42, 0.95, 0.6, 0.6, 0.58, 0.58, u, d)
      s.course(rough, 0.95, 1.05, 0.58, 0.58, 0.48, 0.48, u, d)
      s.course(tint(pink, 0.84), 1.05, 3.3, 0.48, 0.48, 0.43, 0.43, u, d)
      s.course(rough, 3.3, 3.7, 0.55, 0.55, 0.55, 0.55, u, d)
    }
  s.course(pink, 3.7, 4.05, 2.1)
  s.course(tint(pink, 0.45), 3.69, 3.71, 2.05)
  s.course(pink, 4.05, 5.62, 1.76)
  for (let i = 0; i < 7; i++) {
    const w = (t: number) => 0.62 + 1.02 * Math.sqrt(1 - t ** 1.7)
    s.course(i % 2 ? light : tint(light, 0.94), 5.62 + i * 0.29, 5.62 + (i + 1) * 0.29, w(i / 7), undefined, w((i + 1) / 7))
  }
  s.course(light, 7.65, 7.85, 0.76)
  s.course(light, 7.85, 8.31, 0.56)
  for (let k = 0; k < 4; k++) {
    const f = s.turned(k * 90),
      arch = (r: number, i: number, n = 9): Point => [r * Math.cos((i * Math.PI) / n), 4.12 + r * Math.sin((i * Math.PI) / n)]
    // Two of the arches hold bronze pictures, the others stone ones.
    const panel = Array.from({ length: 10 }, (_, i) => arch(1.13, i))
    f.slab(k % 2 ? tint(pink, 1.08) : bronze, panel, 1.7, 1.78)
    if (k % 2) {
      for (const lean of [-1, 1]) f.slab(tint(pink, 0.84), [[-0.45, 4.3 + 0.12 * (1 - lean)], [0.45, 4.3 + 0.12 * (1 + lean) + 0.2 * lean], [0.43, 4.42 + 0.12 * (1 + lean) + 0.2 * lean], [-0.47, 4.42 + 0.12 * (1 - lean)]], 1.78, 1.82)
    } else {
      f.slab(tint(bronze, 1.35), [[0.8, 4.2], [-0.75, 4.2], [-0.72, 4.62], [-0.25, 4.6], [-0.1, 4.86], [0.15, 4.62], [0.7, 4.6]], 1.78, 1.81)
    }
    for (let i = 0; i < 9; i++) {
      const c = i % 2 ? pink : tint(pink, 1.12),
        out = i % 2 ? 1.88 : 1.96
      f.slab(c, [arch(1.13, i), arch(1.13, i + 1), arch(1.66, i + 1), arch(1.66, i)], 1.6, out)
    }
    f.star(light, 0, 5.52, 0.2, 1.97)
    for (const u of [-1.62, 1.62]) f.course(tint(pink, 1.06), 4.05, 4.7, 0.2, 0.18, 0.19, 0.17, u, 1.74)
  }
  s.letters('HEROES OF THE ALAMO', 3.87, 2.105, 0.17, 0x7a5a4b)
  s.letters('AD 1891', 8.1, 0.565, 0.13, 0x7c7163)
}

function rangers(s: Stone) {
  ringWalk(s, 3.75, 5)
  s.band(leaf, 0.5, 3.75, 0.1, 1, 24)
  s.hedge(3.3, 3.72, 0.42)
  beds(s, 5, 6.1, [[18, 162], [198, 342]])
  s.course(0xb7b5ac, -0.5, 0.22, 1.85, 2.6)
  s.course(0xc4c2b9, 0.22, 1.85, 1.62, 2.36, 1.48, 2.22)
  s.course(0xcfcdc4, 1.85, 2, 1.48, 2.22, 1.2, 1.92)
  s.course(0xc4c2b9, 2, 4.42, 1.2, 1.92, 1.1, 1.8)
  s.course(0xcfcdc4, 4.42, 4.6, 1.14, 1.84, 1.38, 2.08)
  s.course(0xb9b7ae, 4.6, 4.79, 1.4, 2.1)
  for (const k of [90, 270]) {
    const f = s.turned(k)
    f.plate(bronze, 0, 3.35, 1.55, 0.66, 1.19)
    f.print(0x8d7550, 0, 3.35, 1.2, 0.42, 1.196, 4)
  }
  s.plate(dark, 0, 3.15, 0.8, 1.7, 1.9)
  s.star(0x9a8258, 0, 3.55, 0.26, 1.91)
  s.print(0x8d7550, 0, 2.75, 0.5, 0.45, 1.91, 4)
}

function cowboy(s: Stone, ground: Ground) {
  const lay = (w: number, d: number, u: number, v: number, h: number, c: number) => floor(s.g, ground, block(w, d, u, v).map(([a, b]) => spot(s.site, a, b)), h, c)
  // A bed inside the walk, with a square of flagstone before the base.
  const bed = circle(1, 28).map(([u, d]): Point => [0.1 + 2.95 * Math.sign(u) * Math.abs(u) ** 0.55, 3.75 * Math.sign(d) * Math.abs(d) ** 0.55])
  floor(s.g, ground, bed.map(([u, d]) => spot(s.site, u, d)), 0.075, 0x54402f)
  lay(1.75, 1.85, -2.05, 0.4, 0.1, 0xcbbca3)
  lay(1.55, 1.65, -2.05, 0.4, 0.125, 0x9c7f69)
  s.course(0xb3a196, -0.5, 1.14, 0.68, 1.5)
  s.course(0xbfaea2, 1.14, 1.2, 0.66, 1.48)
  const f = s.turned(-90)
  f.plate(bronze, 0, 0.72, 0.85, 0.6, 0.72)
  f.print(0x8d7550, 0, 0.72, 0.66, 0.4, 0.726, 6)
  const rng = random(65139)
  for (const [u, d] of [[1.7, 2.6], [1.9, -2.4], [-1, -2.9], [-0.9, 3.1]] as const) yucca(s, u, d, 0.75 + rng() * 0.3, rng)
}
/** A clump of sword leaves. */
function yucca(s: Stone, u: number, d: number, r: number, rng: () => number) {
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4,
      up = 0.35 + 0.75 * (i / 22),
      l = r * (0.85 + rng() * 0.3),
      [du, dd] = [Math.cos(a), Math.sin(a)],
      k = s.g.pos.length / 3,
      reach = l * Math.cos(up * 1.3)
    s.g.vertex(...s.at(u - dd * 0.035, 0.05, d + du * 0.035), 0x5f7546)
    s.g.vertex(...s.at(u + dd * 0.035, 0.05, d - du * 0.035), 0x5f7546)
    s.g.vertex(...s.at(u + du * reach, 0.05 + l * Math.sin(up * 1.3), d + dd * reach), 0x8a9a63)
    s.g.triangle(k, k + 1, k + 2)
  }
}

function hiker(s: Stone) {
  const stone = 0xa98f85
  s.course(tint(stone, 0.9), -0.5, 0.36, 0.95, 0.95, 0.9, 0.9)
  s.course(stone, 0.36, 2.26, 0.62, 0.62, 0.48, 0.48)
  s.plate(bronze, 0, 1.5, 0.56, 0.2, 0.575)
  s.plate(bronze, 0, 1.5, 0.2, 0.56, 0.58)
  s.disc(tint(bronze, 1.5), 0, 1.5, 0.12, 0.588)
  s.turned(-90).plate(bronze, 0, 1.6, 0.34, 0.5, 0.56)
}

function guard(s: Stone, ground: Ground) {
  floor(s.g, ground, circle(3.1, 14, 0.72).map(([u, d]) => spot(s.site, u, d)), 0.07, 0xb7a48a)
  // The wall bends back a little to either side of the arrowhead.
  for (const k of [-1, 1]) {
    const at = (d: number): Point[] => [[0, d], [k * 2.1, d - 0.28]]
    const [a, b] = at(0.2),
      [c, e] = at(-0.18)
    s.rise(0x7d5147, -0.5, 0.76, [a, b, e, c], undefined, 0x95695d)
    s.print(0xa98a7c, k * 1.35, 0.42, 1, 0.3, 0.09, 3)
  }
  const head: Point[] = [[0, 0.28], [0.42, 1.05], [0.62, 1.62], [0.6, 1.98], [0.42, 2.12], [0.3, 2.12], [0.25, 2.22], [0.36, 2.34], [0.22, 2.46], [-0.22, 2.46], [-0.36, 2.34], [-0.25, 2.22], [-0.3, 2.12], [-0.42, 2.12], [-0.6, 1.98], [-0.62, 1.62], [-0.42, 1.05]]
  s.slab(0xab9086, head, -0.16, 0.34)
  s.slab(0x6d4739, [[0.38, 1.92], [0.38, 1.7], [0.11, 1.7], [0.11, 0.98], [-0.11, 0.98], [-0.11, 1.7], [-0.38, 1.7], [-0.38, 1.92]], 0.3, 0.348)
}

function tablet(s: Stone) {
  s.course(red, -0.5, 0.2, 0.76, 0.4, 0.72, 0.36)
  const top = [-1, 1].flatMap((k) => Array.from({ length: 7 }, (_, i): Point => [k * -0.265 + 0.265 * Math.cos((i * Math.PI) / 6), 1.66 + 0.26 * Math.sin((i * Math.PI) / 6)]))
  s.slab(red, [[-0.53, 0.2], [0.53, 0.2], ...top], -0.15, 0.15)
  s.plate(0xa98479, 0, 0.98, 0.82, 1.12, 0.155)
  s.print(0x6f463c, 0, 0.96, 0.64, 0.9, 0.162, 13)
  for (const u of [-0.265, 0.265]) s.disc(0xa98479, u, 1.69, 0.15, 0.156)
}

function children(s: Stone) {
  for (const [, u, , d] of stances.children!) s.course(0xb8a894, -0.4, 0.16, 0.3, 0.3, 0.27, 0.27, u, d)
}
function pioneer(s: Stone) {
  s.course(tint(red, 1.05), -0.5, 0.18, 0.72, 0.68)
  s.course(red, 0.18, 1.02, 0.55, 0.52, 0.5, 0.47)
  s.plate(bronze, 0, 0.64, 0.62, 0.36, 0.52)
  s.print(0x8d7550, 0, 0.64, 0.46, 0.2, 0.527, 3)
}

function pillar(s: Stone) {
  s.course(tint(pink, 1.05), -0.4, 0.12, 0.68, 1.15)
  const stone = 0xc9cbc4
  const [w, d, v] = [0.5, 0.24, -0.55]
  s.course(stone, 0.12, 2, w, d, w, d, 0, v)
  for (const u of [-1, 1]) s.course(stone, 2, 4.75, 0.2, d, 0.2, d, u * 0.3, v)
  s.course(stone, 4.62, 5.2, w, d, w, d, 0, v)
  s.course(tint(stone, 0.55), 2, 4.62, 0.12, 0.05, 0.12, 0.05, 0, v)
  // A wreath on either side of the slot.
  for (const side of [-1, 1])
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8
      s.g.oval(i % 2 ? 0x4b6a5c : 0x5b7a6a, ...s.at(0.4 * Math.sin(a), 4.1 + 0.4 * Math.cos(a), v + side * (d + 0.06)), 0.11, 0.11, 0.1, 0, 0, 0, true)
    }
  s.letters('TEXAS', 1.7, v + d + 0.006, 0.13, 0x54564f)
  // The lectern before it, its top a sloping bronze page. The seal is left plain.
  s.course(0xb98f82, 0.12, 0.98, 0.5, 0.36, 0.5, 0.36, 0, 0.55)
  const top: V[] = [s.at(0.5, 0.98, 0.91), s.at(-0.5, 0.98, 0.91), s.at(-0.5, 1.3, 0.19), s.at(0.5, 1.3, 0.19)]
  s.g.quad(top[0], top[1], top[2], top[3], bronze)
  for (const u of [-0.5, 0.5]) {
    const k = s.g.pos.length / 3
    for (const q of [s.at(u, 0.98, 0.91), s.at(u, 0.98, 0.19), s.at(u, 1.3, 0.19)]) s.g.vertex(...q, 0xb98f82)
    s.g.triangle(k, k + 1, k + 2)
  }
  s.g.quad(s.at(0.5, 0.98, 0.19), s.at(-0.5, 0.98, 0.19), s.at(-0.5, 1.3, 0.19), s.at(0.5, 1.3, 0.19), 0xb98f82)
  s.disc(bronze, 0, 0.6, 0.23, 0.916, 18)
  s.star(0xa08a5c, 0, 0.6, 0.13, 0.92)
}

function liberty(s: Stone) {
  const lime = 0xd8ceb4
  s.course(tint(concrete, 1), -0.4, 0.07, 1.2)
  s.course(pink, 0.07, 0.38, 0.98)
  s.course(pink, 0.38, 0.86, 0.98, 0.98, 0.58, 0.58)
  s.course(pink, 0.86, 1, 0.58)
  for (let i = 0; i < 9; i++) {
    const w = 0.55 - i * 0.012 - (i % 2) * 0.035
    s.course(i % 2 ? tint(lime, 0.92) : lime, 1 + i * 0.16, 1.16 + i * 0.16, w)
  }
  s.course(lime, 2.44, 2.62, 0.48, 0.48, 0.42, 0.42)
  s.plate(bronze, 0, 0.62, 0.42, 0.3, 0.83)
}

function pearl(s: Stone) {
  s.course(tint(red, 0.95), -0.4, 0.16, 1.15, 0.38)
  const round = (w: number, h: number, u: number): Point[] => [[u - w, 0.16], [u + w, 0.16], ...Array.from({ length: 9 }, (_, i): Point => [u + w * Math.cos((i * Math.PI) / 8), h - w + w * Math.sin((i * Math.PI) / 8)])]
  s.slab(red, round(0.42, 1.55, 0), -0.17, 0.17)
  for (const u of [-0.72, 0.72]) s.slab(white, round(0.28, 1.18, u), -0.12, 0.12)
  s.disc(bronze, 0, 1.14, 0.24, 0.176, 16)
  s.print(0xc9a48f, 0, 0.62, 0.6, 0.42, 0.176, 4)
}

function greatWar(s: Stone, ground: Ground) {
  floor(s.g, ground, block(3.65, 0.62).map(([u, d]) => spot(s.site, u, d)), 0.09, 0xcabda7)
  s.course(pink, -0.4, 0.3, 0.42, 0.42, 0.42, 0.42, 0, 0.42)
  s.course(pink, -0.4, 2.02, 0.5, 0.27, 0.48, 0.25)
  s.slab(pink, [[0.24, 2.02], [0.32, 2.3], [0.33, 2.62], [0.2, 2.6], [0, 2.7], [-0.2, 2.6], [-0.33, 2.62], [-0.32, 2.3], [-0.24, 2.02]], -0.12, 0.12)
  s.disc(tint(white, 0.95), 0, 2.38, 0.19, 0.125)
  s.plate(white, 0, 1.3, 0.62, 0.62, 0.275)
  s.print(0x8a857a, 0, 1.3, 0.46, 0.42, 0.283, 6)
  s.star(tint(white, 0.95), 0, 1.78, 0.13, 0.262)
  for (const u of [-2.05, 2.05]) {
    s.course(tint(pink, 1.05), 0.36, 0.48, 1.5, 0.3, 1.5, 0.3, u, 0)
    s.course(tint(pink, 0.9), -0.4, 0.36, 1.36, 0.2, 1.36, 0.2, u, 0)
  }
}

function korea(s: Stone, ground: Ground) {
  floor(s.g, ground, block(4, 4).map(([u, d]) => spot(s.site, u, d)), 0.1, 0xc2a591)
  floor(s.g, ground, block(3.7, 3.7).map(([u, d]) => spot(s.site, u, d)), 0.112, 0xcab09d)
  for (const u of [-2.6, 2.6]) s.course(0x6b5a53, -0.3, 0.46, 1.1, 0.24, 1.1, 0.24, u, -3.6)
  // Five arms of a star, rising to the ball the eagle stands on.
  for (let k = 0; k < 5; k++) {
    const f = s.turned(k * 72)
    f.rise(k % 2 ? 0x9c6153 : red, -0.4, 1.62, [[0.5, 0.36], [0, 1.6], [-0.5, 0.36], [0, 0]], [[0.2, 0.15], [0, 0.34], [-0.2, 0.15], [0, 0]])
  }
  s.rise(tint(red, 1.12), 1.62, 1.72, circle(0.3, 10), circle(0.26, 10))
}

function disabled(s: Stone) {
  const stone = 0xad8f80
  s.course(tint(concrete, 1.03), -0.4, 0.05, 1.7, 0.55)
  s.course(tint(stone, 1.06), 0.05, 0.34, 1.58, 0.42)
  s.course(stone, 0.34, 1.12, 1.28, 0.22)
  s.slab(stone, [[-0.41, 0.34], [0.41, 0.34], [0.41, 1.72], [0.31, 1.72], [0.31, 1.82], ...Array.from({ length: 9 }, (_, i): Point => [0.29 * Math.cos((i * Math.PI) / 8), 1.84 + 0.27 * Math.sin((i * Math.PI) / 8)]), [-0.31, 1.82], [-0.31, 1.72], [-0.41, 1.72]], -0.26, 0.26)
  s.plate(white, 0, 1.28, 0.68, 0.64, 0.268)
  s.print(0x8a857a, 0, 1.28, 0.54, 0.48, 0.276, 7)
  for (const u of [-0.85, 0.85]) {
    s.plate(white, u, 0.86, 0.66, 0.28, 0.228)
    s.print(0x8a857a, u, 0.86, 0.52, 0.16, 0.236, 3)
  }
  s.disc(tint(stone, 0.72), 0, 1.86, 0.17, 0.265)
  s.disc(white, 0, 0.72, 0.15, 0.266)
  s.star(tint(stone, 0.7), 0, 0.72, 0.12, 0.27)
}

function officers(s: Stone) {
  const { r, thick, from, to, h } = officersWall
  s.band(0xc4b59f, 4.2, r + 0.1, 0.1, 1, 48, 0, 360, 0xbfb09a)
  s.band(0x34383a, 4.2, r + 0.1, 0.118, 1, 6, -16, 16)
  s.band(0xa06a58, 4.2, r + 0.1, 0.125, 1, 1, -1.6, 1.6)
  // The round table: a pale rim, and a star in dark polished stone.
  s.curve(0xb9b6ad, 3.75, 4.7, -0.4, 0.46, 0, 360, 40, 1, 0xcfcdc5)
  s.rise(dark, 0.3, 0.42, circle(3.76, 40), undefined, 0x2c3438)
  for (let k = 0; k < 5; k++) {
    const a = (k * 2 * Math.PI) / 5,
      p = (q: number, w: number) => s.at(q * Math.sin(a + w), 0.428, q * Math.cos(a + w))
    s.g.quad(p(0, 0), p(1.35, Math.PI / 5), p(3.4, 0), p(3.4, 0), 0x46525a)
    s.g.quad(p(0, 0), p(3.4, 0), p(3.4, 0), p(1.35, -Math.PI / 5), 0x39444b)
  }
  // Two tall blades with a slit of light between them, in the back half.
  for (const k of [-1, 1]) {
    const u = k * 0.27
    s.rise(dark, 0.42, 7, block(0.2, 0.2, u, -1.9), undefined, false)
    s.rise(dark, 7, 7.42, block(0.2, 0.2, u, -1.9), [[u - k * 0.18, -1.7], [u - k * 0.2, -1.7], [u - k * 0.2, -2.1], [u - k * 0.18, -2.1]])
  }
  s.course(0x1d2124, 0.42, 0.56, 0.66, 0.4, 0.66, 0.4, 0, -1.9)
  // The walls of names, pierced by two rows of small openings.
  const R = r + thick,
    bays = 10
  for (const side of [0, 1]) {
    const a = side ? 180 - to : 180 + from,
      b = side ? 180 - from : 180 + to
    for (const [y, Y] of [[-0.4, 0.62], [1, 1.18], [1.56, h]] as const) s.curve(dark, r, R, y, Y, a, b, bays, 1, 0x454c50)
    const step = (b - a) / bays
    for (let i = 0; i <= bays; i++) {
      const c = a + i * step,
        w = i === 0 || i === bays ? step * 0.2 : step * 0.31
      for (const [y, Y] of [[0.62, 1], [1.18, 1.56]] as const) s.curve(0x2f3538, r + 0.01, R - 0.01, y, Y, Math.max(a, c - w), Math.min(b, c + w), 1)
    }
    s.curve(0x34393c, r - 0.42, r, -0.4, 0.34, a, b, bays, 1, 0x555c60)
    // The name over the openings, a letter at a time round the curve.
    const word = "TEXAS PEACE OFFICERS' MEMORIAL",
      middle = (a + b) / 2
    ;[...word].forEach((ch, i) => {
      const f = s.turned(middle + (i - (word.length - 1) / 2) * 2.15 + 180)
      if (ch === "'") f.plate(0xd5d7d5, 0, 2.13, 0.03, 0.07, 0.03 - r, 0.01)
      else if (ch !== ' ') f.letters(ch, 2.05, 0.03 - r, 0.21, 0xd5d7d5, 0.42)
    })
  }
  // Planters with black tops on either side of the way in.
  for (const k of [-1, 1]) {
    const p: Point[] = [[k * 2.3, 6], [k * 4.6, 5.2], [k * 5, 6.2], [k * 2.6, 7]]
    s.rise(0xa59d8f, -0.4, 0.42, p, undefined, 0x22272a)
  }
}

function hood(s: Stone) {
  const steps: [number, number, number, number, number][] = [
    [-0.5, 0.3, 2.5, 2.5, 1], [0.3, 0.66, 2.1, 2.1, 0.96], [0.66, 1.06, 1.76, 1.76, 1], [1.06, 1.5, 1.5, 1.42, 0.94], [1.5, 1.72, 1.32, 1.2, 1],
    [1.72, 3.2, 1.17, 1.13, 0.95], [3.2, 3.5, 1.17, 1.36, 1.03], [3.5, 3.62, 1.36, 1, 1], [3.62, 4.3, 0.94, 0.88, 0.97], [4.3, 4.46, 0.92, 1.02, 1.03],
    [4.46, 9.3, 0.72, 0.56, 1], [9.3, 9.42, 0.62, 0.62, 1.03], [9.42, 9.95, 0.55, 0.62, 0.96], [9.95, 10.16, 0.62, 0.8, 1.03], [10.16, 10.74, 0.58, 0.55, 1],
  ]
  for (const [y, Y, w, W, k] of steps) s.course(tint(pale, k), y, Y, w, undefined, W)
  for (let k = 0; k < 4; k++) {
    const f = s.turned(k * 90)
    f.print(0x99927f, 0, 2.45, 1.7, 0.95, 1.165, 8)
    f.star(tint(pale, 0.82), 0, 6.6, 0.3, 0.665)
    // Scrolls under the cap.
    for (const u of [-0.42, 0.42]) f.disc(tint(pale, 0.86), u, 9.74, 0.15, 0.62)
  }
  s.letters('HOODS TEXAS BRIGADE', 1.28, 1.48, 0.13, 0x6b6657)
}

function tejano(s: Stone, ground: Ground) {
  // A single boulder of red granite with a broken edge, and its apron of concrete.
  const apron: Point[] = [[-32.9, 192.9], [-32.2, 191.4], [-32.1, 190], [-33.3, 188], [-32, 187.3], [-31, 189], [-29.6, 188.6], [-28.2, 189.1], [-28.1, 190.4], [-29.5, 192.3], [-31.6, 193.6]]
  const tail = apron.slice(3, 5).concat([[-31, 189], [-32.1, 190]])
  floor(s.g, ground, tail, 0.09, 0xcfbf9f)
  floor(s.g, ground, [apron[0], apron[1], apron[2], apron[5], apron[6], apron[7], apron[8], apron[9], apron[10]], 0.09, 0xcfbf9f)
  const [cx, cz] = mid(boulder),
    rng = random(1935),
    tone = [0xb58a78, 0xc39a86, 0xa87c6b, 0xb9917f]
  const ring = (k: number, h: number, wild: number) =>
    boulder.map(([x, z]): V => [cx + (x - cx) * (k + (rng() - 0.5) * wild), s.y + h + (rng() - 0.5) * wild * 1.6, cz + (z - cz) * (k + (rng() - 0.5) * wild)])
  const rows = [boulder.map(([x, z]): V => [x, ground(x, z) - 0.4, z]), ring(1.02, 0.45, 0.05), ring(0.97, 0.88, 0.05), ring(0.78, 1.02, 0.02), ring(0.38, 1.12, 0.02)]
  const n = boulder.length
  for (let r = 1; r < rows.length; r++) for (let i = 0; i < n; i++) s.g.quad(rows[r - 1][i], rows[r - 1][(i + 1) % n], rows[r][(i + 1) % n], rows[r][i], tint(tone[(i * 3 + r) % 4], r > 2 ? 1.08 : 1))
  const k = s.g.pos.length / 3
  s.g.vertex(cx, s.y + 1.14, cz, tone[1])
  for (const p of rows.at(-1)!) s.g.vertex(...p, tone[1])
  for (let i = 0; i < n; i++) s.g.triangle(k, k + 1 + i, k + 1 + ((i + 1) % n))
  for (const [u, d] of [[-2.6, 1.58], [-1.3, 1.72], [0, 2.3], [1.3, 2.86], [2.6, 2.72]]) s.plate(bronze, u, 0.5, 0.75, 0.42, d, 0.6)
}

function vietnam(s: Stone) {
  s.band(0xcbc1b1, 0, 4.15, 0.1, 1.04, 24)
  s.band(0xb9ad9b, 4.15, 4.4, 0.105, 1.04, 24)
  for (const a of [-150, -115, -60, 60, 115, 150]) s.curve(0x4d4642, 3.75, 4.15, -0.3, 0.46, a - 11, a + 11, 2, 1.04, 0x6a625c)
  const p = (k: number) => circle(1.95 * k, 8, 1.28, Math.PI / 8)
  s.rise(red, -0.4, 0.28, p(1.12), p(1.1))
  s.rise(tint(red, 1.05), 0.28, 1.2, p(1))
  s.rise(red, 1.2, 1.34, p(1.05), p(1.02))
  p(1).forEach((a, i, all) => {
    // A bronze picture on each of the eight sides.
    const b = all[(i + 1) % 8],
      q = (t: number, y: number): V => s.at((a[0] + (b[0] - a[0]) * t) * 1.012, y, (a[1] + (b[1] - a[1]) * t) * 1.012)
    s.g.quad(q(0.14, 0.42), q(0.86, 0.42), q(0.86, 1.06), q(0.14, 1.06), bronze)
    s.g.quad(q(0.2, 0.5), q(0.8, 0.5), q(0.62, 0.92), q(0.3, 0.84), tint(bronze, 1.4))
  })
  s.rise(0x3d342a, 1.34, 1.62, circle(0.95, 9), circle(0.45, 9))
}

function history(s: Stone, ground: Ground) {
  floor(s.g, ground, circle(6.3, 28, 0.55).map(([u, d]) => spot(s.site, u, d + 0.35)), 0.085, 0xc9b492)
  const thick = 0.2,
    foot = 0.46
  const n = wallLine.length
  const strip = (c: number, d: number, D: number, y: (i: number) => number, Y: (i: number) => number, lid = c) => {
    for (let i = 0; i + 1 < n; i++) {
      const [u, v] = wallLine[i],
        [U, W] = wallLine[i + 1]
      s.g.quad(s.at(u, y(i), v + D), s.at(U, y(i + 1), W + D), s.at(U, Y(i + 1), W + D), s.at(u, Y(i), v + D), c)
      s.g.quad(s.at(u, y(i), v + d), s.at(U, y(i + 1), W + d), s.at(U, Y(i + 1), W + d), s.at(u, Y(i), v + d), c)
      s.g.quad(s.at(u, Y(i), v + d), s.at(U, Y(i + 1), W + d), s.at(U, Y(i + 1), W + D), s.at(u, Y(i), v + D), lid)
    }
    for (const i of [0, n - 1]) {
      const [u, v] = wallLine[i]
      s.g.quad(s.at(u, y(i), v + d), s.at(u, y(i), v + D), s.at(u, Y(i), v + D), s.at(u, Y(i), v + d), c)
    }
  }
  strip(0xbfae98, -foot, foot + 0.12, () => -0.4, () => 0.42, 0xcdbda6)
  strip(0x453727, -thick, thick - 0.1, () => 0.42, (i) => wallTop[i], 0x5a4832)
  // The pictures stand out from the wall in steps.
  const rng = random(1528)
  for (let i = 0; i < 26; i++) {
    const t = 0.35 + (i / 25) * (n - 1.7),
      k = Math.floor(t),
      f = t - k,
      u = wallLine[k][0] + (wallLine[k + 1][0] - wallLine[k][0]) * f,
      v = wallLine[k][1] + (wallLine[k + 1][1] - wallLine[k][1]) * f,
      top = wallTop[k] + (wallTop[k + 1] - wallTop[k]) * f,
      y = 0.55 + rng() * (top - 0.95),
      w = 0.12 + rng() * 0.2
    s.g.oval(i % 2 ? 0x5d4a33 : 0x6d583d, ...s.at(u, y + 0.15, v + 0.11), w, 0.16 + rng() * 0.2, 0.07, 0, (-s.site.face * Math.PI) / 180, rng() - 0.5, true)
  }
  s.rise(0x4a3b2a, 0.3, 2.86, circle(0.86, 14).map(([u, d]) => [u, d + 0.35]), circle(0.8, 14).map(([u, d]) => [u, d + 0.35]))
  s.rise(0x5a4832, 2.86, 2.98, circle(0.95, 14).map(([u, d]) => [u, d + 0.35]))
  for (let i = -3; i <= 3; i++) if (i) s.course(0x3a3531, -0.3, 0.32, 0.26, 0.16, 0.26, 0.05, i * 0.72, 1.95)
}

function freedom(s: Stone, ground: Ground) {
  floor(s.g, ground, block(3.1, 2.75, 0, 0.45).map(([u, d]) => spot(s.site, u, d)), 0.1, 0xcfcabd)
  for (const u of [-2.6, 2.6]) floor(s.g, ground, block(0.55, 2.9, u, 5.4).map(([a, d]) => spot(s.site, a, d)), 0.095, 0xcfcabd)
  floor(s.g, ground, block(2.05, 2.1, 0, 5).map(([a, d]) => spot(s.site, a, d)), 0.08, 0x5c4736)
  const rng = random(2018)
  for (let i = 0; i < 24; i++) {
    const u = -1.7 + (i % 6) * 0.68 + 0.2 * rng(),
      d = 3.35 + Math.floor(i / 6) * 1.05 + 0.3 * rng()
    shrub(s, rng, Math.hypot(u, d), Math.atan2(u, d), 0.17 + 0.09 * rng(), i)
  }
  s.course(0x2a2d2f, -0.4, 0.8, 2.35, 1.9)
  s.course(0x1f2224, 0.8, 0.9, 2.4, 1.95)
  s.course(0x3b352c, 0.9, 0.96, 1.5, 1.35)
  s.course(0x3b352c, 0.96, 1.12, 0.6, 0.5, 0.5, 0.4, 0, -0.55)
  s.course(0xcac2b2, -0.4, 0.55, 2.4, 0.16, 2.4, 0.16, -0.9, -2.75)
  s.letters('THE PRICE OF LIBERTY', 0.42, 1.91, 0.19, 0xcfcabd)
}

function library(s: Stone) {
  s.course(0xa9766a, -0.4, 0.86, 0.56, 0.52, 0.52, 0.48)
  s.course(0xb98a7c, 0.86, 1.02, 0.5, 0.46)
  s.print(0x7d5147, 0, 0.45, 0.66, 0.4, 0.53, 4)
}

/** A field gun on its carriage, its muzzle to the front. */
function gun(g: Batch, ground: Ground, { x, z, face, bronze: brass }: (typeof guns)[number]) {
  const s = new Stone(g, ground, { x, z, face })
  const wood = brass ? 0x46544a : 0x3d4644,
    barrel = brass ? 0x9c7a3e : 0x1e2123
  floor(g, ground, block(1.25, 2.1, 0, -0.95).map(([u, d]) => spot(s.site, u, d)), 0.09, 0xc4bba9)
  const tube = (parts: [number, number][], y: number, tilt: number) => {
    const n = 10,
      p = (d: number, r: number, i: number) => s.at(r * Math.sin((i * 2 * Math.PI) / n), y + d * tilt + r * Math.cos((i * 2 * Math.PI) / n), d)
    for (let k = 1; k < parts.length; k++) for (let i = 0; i < n; i++) g.quad(p(...parts[k - 1], i), p(...parts[k - 1], i + 1), p(...parts[k], i + 1), p(...parts[k], i), barrel)
  }
  tube([[-0.92, 0], [-0.9, 0.05], [-0.82, 0.05], [-0.78, 0.17], [-0.6, 0.175], [0.1, 0.15], [0.86, 0.115], [0.95, 0.145], [1.0, 0.135], [1.0, 0.06], [0.7, 0.05]], 1.12, 0.035)
  for (const u of [-1, 1]) {
    // Cheeks, then the wheel: a rim, a hub and fourteen spokes.
    s.rise(wood, 0.62, 1.12, block(0.045, 0.5, u * 0.21, -0.2))
    const n = 14,
      r = 0.72,
      p = (a: number, q: number, w: number) => s.at(u * (0.76 + w), 0.76 + q * Math.cos(a), q * Math.sin(a))
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n,
        b = ((i + 1) * 2 * Math.PI) / n,
        q = 0.022 / r
      g.quad(p(a, r, -0.04), p(b, r, -0.04), p(b, r, 0.04), p(a, r, 0.04), 0x2b2e2c)
      g.quad(p(a, r - 0.09, -0.04), p(b, r - 0.09, -0.04), p(b, r - 0.09, 0.04), p(a, r - 0.09, 0.04), wood)
      for (const w of [-0.04, 0.04]) g.quad(p(a, r - 0.09, w), p(b, r - 0.09, w), p(b, r, w), p(a, r, w), wood)
      const m = (a + b) / 2
      g.quad(p(m - q * 3, 0.1, 0.03), p(m + q * 3, 0.1, 0.03), p(m + q, r - 0.08, 0), p(m - q, r - 0.08, 0), wood)
      g.quad(p(m, 0.1, -0.03), p(m, 0.1, 0.05), p(m, r - 0.08, 0.022), p(m, r - 0.08, -0.022), tint(wood, 0.85))
    }
    const hub = Array.from({ length: 9 }, (_, i): [number, number] => [0.12 * Math.cos((i * Math.PI) / 4), 0.12 * Math.sin((i * Math.PI) / 4)])
    for (let i = 0; i < 8; i++) {
      const [a, b] = [hub[i], hub[i + 1]]
      g.quad(s.at(u * 0.62, 0.76 + a[0], a[1]), s.at(u * 0.62, 0.76 + b[0], b[1]), s.at(u * 0.9, 0.76 + b[0], b[1]), s.at(u * 0.9, 0.76 + a[0], a[1]), 0x343936)
      const k = g.pos.length / 3
      for (const [h, q] of [[0, 0], a, b]) g.vertex(...s.at(u * 0.9, 0.76 + h, q), 0x343936)
      g.triangle(k, k + 1, k + 2)
    }
  }
  // The axle, and the trail down to the ground behind.
  s.rise(wood, 0.68, 0.84, block(0.7, 0.08))
  const trail = (u: number, y: number, d: number): V => s.at(u, y, d)
  for (const y of [0, 0.17]) g.quad(trail(-0.11, 0.72 + y, -0.35), trail(0.11, 0.72 + y, -0.35), trail(0.077, 0.12 + y, -2.55), trail(-0.077, 0.12 + y, -2.55), wood)
  for (const u of [-1, 1]) g.quad(trail(u * 0.11, 0.72, -0.35), trail(u * 0.11, 0.89, -0.35), trail(u * 0.077, 0.29, -2.55), trail(u * 0.077, 0.12, -2.55), wood)
}

/** One of the pair of cast iron fountains in their stone basins. */
function basin(g: Batch, ground: Ground, [x, z]: Point) {
  const s = new Stone(g, ground, { x, z, face: grid.north })
  const rng = random(Math.round(x * -100))
  // From the outside in: brick, a white kerb, a ring of planting, the rim and the water.
  s.band(brick, 2.5, 3.5, 0.105, [1.38, 1.29], 40, 0, 360, tint(brick, 1.07))
  s.curve(0xcfc6b4, 2.4, 2.52, -0.4, 0.2, 0, 360, 32, [1.4, 1.38])
  s.band(0x4a3b2c, 1.95, 2.4, 0.14, [1.51, 1.4], 32)
  for (let i = 0; i < 34; i++) shrub(s, rng, 2.17, ((i + 0.4 * rng()) * Math.PI) / 17, 0.17 + 0.07 * rng(), i, 1.45)
  s.curve(0xcfc0a8, 1.7, 1.97, -0.4, 0.46, 0, 360, 32, [1.59, 1.5], 0xe0d6c4)
  s.rise(0x3f6d73, 0.2, 0.34, circle(1.72, 32, 1.585), undefined, 0x4f8288)
  const iron = 0x23282a,
    turned: [number, number][] = [[0.52, 0.2], [0.5, 0.5], [0.34, 0.58], [0.3, 0.75], [0.17, 0.85], [0.24, 1.1], [0.13, 1.32], [0.16, 1.5], [0.95, 1.72], [1.02, 1.8], [0.9, 1.8], [0.2, 1.72], [0.12, 1.95], [0.1, 3.05], [0, 3.15]]
  for (let k = 1; k < turned.length; k++) s.rise(iron, turned[k - 1][1], turned[k][1], circle(turned[k - 1][0], 14), circle(turned[k][0], 14), false)
  // Tiers of iron leaves round the stem.
  for (let t = 0; t < 4; t++)
    for (let i = 0; i < 7; i++) {
      const a = (i * 2 * Math.PI) / 7 + t * 0.45,
        r = 0.44 - t * 0.075,
        y = 1.98 + t * 0.3,
        [c, d] = [Math.sin(a), Math.cos(a)],
        p = (q: number, w: number, h: number) => s.at(c * q + d * w, y + h, d * q - c * w)
      g.quad(p(0.06, -0.03, 0), p(0.06, 0.03, 0), p(r * 0.75, 0.13, 0.22), p(r * 0.75, -0.13, 0.22), 0x2d3537)
      g.quad(p(r * 0.75, -0.13, 0.22), p(r * 0.75, 0.13, 0.22), p(r * 1.15, 0.05, 0.1), p(r * 1.15, -0.05, 0.1), 0x343d3f)
    }
  // Water over the rim of the upper bowl.
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    g.cyl(0xb9d0d2, ...s.at(1.0 * Math.sin(a), 1.08, 1.0 * Math.cos(a)), 0.02, 1.42, 0, 0, 4)
  }
}

const builders: Record<SiteId, (s: Stone, ground: Ground) => void> = {
  firemen, confederate, alamo, rangers, cowboy, hiker, guard, tablet, children, pioneer, pillar, liberty, pearl, greatWar,
  korea, disabled, officers, hood, tejano, vietnam, history, freedom, jones: library, houston: library,
}
export const monumentIds = Object.keys(builders) as SiteId[]
export const buildMonument = (g: Batch, ground: Ground, id: SiteId) => builders[id](new Stone(g, ground, sites[id]), ground)
export function monuments(g: Batch, ground: Ground) {
  for (const id of monumentIds) buildMonument(g, ground, id)
  for (const q of guns) gun(g, ground, q)
  for (const p of basins) basin(g, ground, p)
}
