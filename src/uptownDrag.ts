import type { Point } from './world'
import type { Model } from './uptownModels'
import { wall, type Face } from './frontage'
import { lettering } from './rioLetters'
import { uptownPlates, within } from './uptownPlan'
import { generic } from './uptown'
import { styleOf } from './uptownLooks'
import { edgeFace, facing, flatRoof, footing, ledge, openings, pane, post, shops, skin, slope, tint, type Clad, type Look, type Stage } from './uptownKit'
import { outline } from './uptownSites'
import { patch } from './eastAvenueGround'

// The Drag: Guadalupe Street opposite the campus. Each city outline holds a
// whole row of shops, so the street wall is cut into its separate fronts here.
// Trades are the real kinds found on each block. Names, logos and the exact
// party lines are not reproduced: widths are inferred.
type Front = {
  w: number
  word?: string
  clad: Clad
  paint: number
  trim: number
  sign?: number
  kind?: 'shops' | 'arch' | 'boarded' | 'garage' | 'stone'
  lit?: boolean
}
const brick = 0x8f5f49,
  dark = 0x5d4a40,
  sand = 0xb79f7e,
  cream = 0xd1c5ab,
  grey = 0x9b978d,
  teal = 0x4d7471
const F = (w: number, clad: Clad, paint: number, trim: number, word?: string, rest: Partial<Front> = {}): Front => ({ w, clad, paint, trim, word, ...rest })
const rows: Record<string, Front[]> = {
  // 1900 block, south to north.
  '505467': [F(14, 'brick', sand, cream, 'VINTAGE', { sign: 0xb0482f }), F(9, 'plain', teal, cream, 'TATTOO', { lit: true }), F(12, 'brick', brick, cream, 'NOODLES'), F(16, 'stone', cream, dark, 'CAFE', { kind: 'arch' })],
  '734384': [F(8, 'brick', brick, cream, 'TEA', { sign: 0x2f5a49 }), F(9, 'plain', cream, dark, 'KITCHEN', { lit: true })],
  // 22nd to 24th: the student bookstore fills the middle of the block.
  '733792': [
    F(12, 'brick', brick, cream, 'BANK', { kind: 'stone' }), F(9, 'plain', sand, dark, 'TACOS', { lit: true }), F(13, 'brick', dark, sand, 'OPTICAL'),
    F(38, 'stone', cream, 0x8c5a46, 'CAMPUS BOOKS', { kind: 'arch' }), F(10, 'brick', sand, cream, 'COFFEE', { sign: 0x4a3323 }), F(8, 'plain', teal, cream, 'BIKES'),
    F(12, 'brick', brick, cream, 'GAMES'), F(9, 'plain', cream, dark, undefined, { kind: 'boarded' }), F(12, 'brick', grey, cream, 'SANDWICHES'), F(13, 'stone', cream, dark, 'NEWS'),
  ],
  // 24th to Dean Keeton.
  '617500': [F(16, 'brick', brick, cream, 'GROCERY', { sign: 0x2f5a49 }), F(12, 'plain', cream, dark, 'SMOOTHIES'), F(20, 'brick', sand, dark, 'HAMBURGERS', { lit: true }), F(12, 'brick', dark, cream, undefined, { kind: 'boarded' }), F(16, 'stone', cream, brick, 'CLOTHING'), F(14, 'brick', brick, cream, 'WINGS')],
  '591550': [F(22, 'brick', sand, cream, 'PHARMACY', { sign: 0xa5402f, lit: true }), F(12, 'plain', cream, dark, 'BAGELS'), F(14, 'brick', brick, cream, 'LAUNDRY'), F(16, 'stone', cream, dark, 'CAFE')],
  '502047': [F(18, 'brick', brick, cream, 'MARKET'), F(14, 'plain', cream, dark, 'TACOS'), F(18, 'brick', sand, cream, 'VIDEO')],
}
/** The street line from the south-east to the north-east corner. */
function street(p: Point[]): [Point, Point] {
  const best = (k: number) => p.reduce((a, b) => (b[0] + b[1] * k > a[0] + a[1] * k ? b : a))
  const [a, b] = [best(1), best(-1)],
    l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    nx = (a[1] - b[1]) / l,
    nz = (b[0] - a[0]) / l
  // Stand the fronts on the bay that reaches farthest towards the kerb.
  const out = Math.max(...p.map((q) => off(q, a, b)))
  return [
    [a[0] + nx * out, a[1] + nz * out],
    [b[0] + nx * out, b[1] + nz * out],
  ]
}
/** Distance in front of the street line, positive towards the kerb. */
const off = ([x, z]: Point, [a, b]: Point, [c, d]: Point) => ((x - a) * (b - d) + (z - b) * (c - a)) / Math.hypot(c - a, d - b)

function lots(s: Stage, id: string) {
  const [a, b] = street(s.b.p),
    L = Math.hypot(b[0] - a[0], b[1] - a[1]),
    list = rows[id],
    total = list.reduce((n, l) => n + l.w, 0),
    plates = uptownPlates(s.b)
  let t = 0
  return list.map((lot, i) => {
    const w = (lot.w / total) * L,
      p = (k: number): Point => [a[0] + ((b[0] - a[0]) * k) / L, a[1] + ((b[1] - a[1]) * k) / L]
    const f = wall(s.g, p(t), p(t + w), 0),
      [x, , z] = f.at(w / 2, 0, -4),
      roof = Math.max(plates[0][2], ...plates.filter(([q]) => within(x, z, q)).map((v) => v[2])),
      [, hi] = slope(s, f)
    t += w
    // Neighbouring parapets step a little, as separate owners built them.
    return { lot, f, top: Math.max(roof + 0.7 + ((i * 7) % 4) * 0.35, hi + 5.2), key: s.seed + i * 97, hi }
  })
}
type Lot = ReturnType<typeof lots>[number]
const head = ({ top, hi }: Lot) => Math.min(hi + 3.95, top - 1.2)

function front(s: Stage, item: Lot) {
  const { lot, f, top, key, hi } = item,
    L = f.length,
    { g, near } = s,
    [lo] = slope(s, f),
    Y = head(item)
  const { clad, paint, trim } = lot
  // Side returns where a front stands above its neighbour.
  for (const t of [0, L]) g.quad(f.at(t, hi + 3, -7), f.at(t, hi + 3, 0.12), f.at(t, top, 0.12), f.at(t, top, -7), tint(paint, 0.82))
  g.quad(f.at(0, top, 0.12), f.at(L, top, 0.12), f.at(L, top, -0.35), f.at(0, top, -0.35), trim)
  g.quad(f.at(0, top, -0.35), f.at(L, top, -0.35), f.at(L, Y, -0.35), f.at(0, Y, -0.35), tint(paint, 0.75))
  const d = 0.12
  const wide = lot.w > 26
  skin(f, clad, paint, 0, L, lo - 0.6, hi - 0.1, d - 0.14)
  if (lot.kind === 'boarded') {
    skin(f, clad, tint(paint, 0.9), 0, L, hi - 0.1, Y, d - 0.1)
    const n = Math.max(2, Math.round(L / 2.45)),
      w = (L - 0.8) / n
    for (let k = 0; k < n; k++) {
      const c = 0.4 + (k + 0.5) * w,
        y = footing(s, f, c) + 0.1
      f.plate(tint(0xa98a5e, 0.88 + ((k * 5) % 4) * 0.06), c, (y + Y) / 2 - 0.15, d + 0.02 + (k % 2) * 0.02, w * 0.99, Y - y - 0.3)
      if (near) for (const h of [0.3, 1.5, 2.7]) f.plate(0x6f6a62, c, y + h, d + 0.05, w * 0.9, 0.03)
    }
    if (near) lettering(f, key % 2 ? 'CLOSED' : 'KEEP OUT', L / 2, (hi + Y) / 2, d + 0.075, 0.62, 0x26211f)
  } else {
    for (const [i, q] of glazed(item).entries()) shops(s, q, Y, key + i * 5)
    for (const t of [0, L]) post(f, clad, tint(paint, 1.04), Math.max(0, Math.min(L - 0.42, t - 0.21)), Math.max(0.42, Math.min(L, t + 0.21)), lo - 0.6, Y, 0.3, 0)
  }
  // Sign band, then the upper wall and its cornice.
  const band = Math.min(1.25, top - Y - 0.4)
  skin(f, 'plain', lot.sign ?? tint(paint, 0.72), 0, L, Y, Y + band, d + 0.03)
  if (near) {
    ledge(f, trim, 0, L, Y - 0.06, Y + 0.07, d + 0.16, d)
    ledge(f, trim, 0, L, Y + band - 0.06, Y + band + 0.08, d + 0.16, d)
  }
  if (lot.word && near && !wide) {
    const size = Math.min(0.66, (L - 1.6) / lot.word.length)
    lettering(f, lot.word, L / 2, Y + band / 2, d + 0.06, size, 0xece4d0, lot.lit ? s.light : undefined)
    // A blade sign at right angles to the pavement.
    if (key % 2) {
      const c = L * 0.18,
        v = f.at(c, 0, 0.35),
        q = f.at(c, 0, 1.55),
        e = wall(g, [v[0], v[2]], [q[0], q[2]], 0)
      const y = Y + band + 0.2
      if (y + 1 < top + 1.4) {
        f.box(0x2c2e30, c, y + 0.55, 0.95, 0.12, 1, 1.25)
        lettering(e, lot.word.slice(0, 1), 0.6, y + 0.55, 0.08, 0.7, 0xf0e2b8)
        const back = wall(g, [q[0], q[2]], [v[0], v[2]], 0)
        lettering(back, lot.word.slice(0, 1), 0.6, y + 0.55, 0.08, 0.7, 0xf0e2b8)
      }
    }
  }
  const y = Y + band
  const look: Look = { clad, paint, trim, pitch: wide ? 4.6 : 2.9, floor: 3.7, w: wide ? 0.62 : 0.4, h: 0.54, sill: 0.24, deep: 0.2, panes: 2, transom: true, arched: lot.kind === 'arch', frame: tint(trim, 0.5) }
  const shell = wall(g, corner(f, 0, d), corner(f, L, d), 0)
  if (top - y > 3.1) {
    openings(s, shell, look, y, top - 0.75, (key * 13) % 4000, 0.5)
    skin(shell, clad, paint, 0, L, top - 0.75, top)
  } else skin(shell, clad, paint, 0, L, y, top)
  if (near) {
    ledge(shell, trim, 0, L, top - 0.24, top + 0.03, 0.2)
    if (clad === 'brick' && top - y > 1.6) {
      // Corbelled dentils under the coping.
      for (let c = 0.35; c < L - 0.2; c += 0.52) g.quad(shell.at(c, top - 0.46, 0.09), shell.at(c + 0.24, top - 0.46, 0.09), shell.at(c + 0.24, top - 0.24, 0.09), shell.at(c, top - 0.24, 0.09), tint(paint, 1.12))
    }
  }
  if (wide) portal(s, shell, L / 2, Y + band, hi, trim, lot.word ?? '')
}
/** Shop windows of a front: one run, or one on each side of a tall doorway. */
function glazed({ f, lot }: Lot) {
  const L = f.length,
    runs = lot.w > 26 ? [[0.3, L / 2 - 5.5], [L / 2 + 5.5, L - 0.3]] : [[0.3, L - 0.3]]
  return runs.map(([a, b]) => wall(f.g, corner(f, a), corner(f, b), 0))
}
const corner = (f: Face, t: number, d = 0): Point => {
  const [x, , z] = f.at(t, 0, d)
  return [x, z]
}
/** The bookstore's tall middle bay: stone piers, a glazed screen and a gable. */
function portal(s: Stage, f: Face, m: number, y: number, lo: number, tile: number, word: string) {
  const { g } = s,
    w = 4.4,
    top = y + 4.6
  pane(f, 0x3e525b, m - w, m + w, lo + 0.1, top - 0.9, 0.34, 6, 0, 4600)
  for (const t of [m - w - 0.9, m + w]) post(f, 'stone', 0xd8ccb2, t, t + 0.9, lo - 0.4, top, 0.62, 0)
  for (let k = 0; k <= 6; k++) f.box(0x35393b, m - w + (k * w) / 3, (lo + top) / 2, 0.38, 0.1, top - lo - 0.9, 0.1)
  f.box(0x35393b, m, lo + 3.3, 0.4, w * 2, 0.16, 0.14)
  const i = g.pos.length / 3
  for (const v of [f.at(m - w - 1.3, top, 0.7), f.at(m + w + 1.3, top, 0.7), f.at(m, top + 2.2, 0.7)]) g.vertex(...v, 0xd8ccb2)
  g.idx.push(i, i + 1, i + 2)
  for (const p of [-1, 1]) g.quad(f.at(m + p * (w + 1.3), top, 0.9), f.at(m, top + 2.2, 0.9), f.at(m, top + 2.2, -3), f.at(m + p * (w + 1.3), top, -3), tile)
  ledge(f, 0xd8ccb2, m - w - 1.2, m + w + 1.2, top - 0.9, top, 0.7)
  if (s.near) lettering(f, word, m, top - 0.44, 0.73, 0.62, 0x5a2f22)
}
/** Side walls painted by hand: our own shapes, not any mural in town. */
function mural(s: Stage, f: Face, y: number, Y: number) {
  const { g } = s,
    L = f.length,
    d = 0.03
  if (L < 5 || Y - y < 2.6) return
  const H = Y - y,
    paint = [0x2f6f7a, 0xd98e3a, 0xb8452f, 0xe6cf94, 0x40596b, 0x7f9a55]
  f.plate(0xe7dcc2, L / 2, y + H / 2, d, L * 0.96, H)
  // Rolling hills, a low sun with long rays, and grackles as strokes.
  const n = s.near ? 30 : 12
  for (let r = 0; r < 4; r++) {
    const c = paint[r === 3 ? 5 : r + (r > 1 ? 2 : 0)]
    const h = (t: number) => H * (0.58 - r * 0.14) + H * 0.1 * Math.sin(t * (2.2 + r * 0.9) + r * 1.7)
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 0.96 + 0.02,
        b = ((k + 1) / n) * 0.96 + 0.02
      g.quad(f.at(a * L, y, d + 0.01 + r * 0.008), f.at(b * L, y, d + 0.01 + r * 0.008), f.at(b * L, y + h(b * 3), d + 0.01 + r * 0.008), f.at(a * L, y + h(a * 3), d + 0.01 + r * 0.008), c)
    }
  }
  const sx = L * 0.68,
    sy = y + H * 0.66,
    R = Math.min(H * 0.26, 1.7)
  for (let k = 0; k < 14; k++) {
    const a = (k * Math.PI) / 14 + 0.05,
      b = a + 0.12,
      o = Math.min(H * 0.33, 2.2) / Math.max(0.35, Math.sin(a + 0.06)),
      q = Math.min(o, R * 2.1)
    g.quad(f.at(sx + R * 1.15 * Math.cos(b), sy + R * 1.15 * Math.sin(b), d + 0.006), f.at(sx + R * 1.15 * Math.cos(a), sy + R * 1.15 * Math.sin(a), d + 0.006), f.at(sx + q * Math.cos(a), Math.min(Y, sy + q * Math.sin(a)), d + 0.006), f.at(sx + q * Math.cos(b), Math.min(Y, sy + q * Math.sin(b)), d + 0.006), paint[1])
  }
  const i = g.pos.length / 3
  g.vertex(...f.at(sx, sy, d + 0.008), paint[2])
  for (let k = 0; k <= 20; k++) g.vertex(...f.at(sx + R * Math.cos((k * Math.PI) / 10), sy + R * Math.sin((k * Math.PI) / 10), d + 0.008), paint[2])
  for (let k = 1; k <= 20; k++) g.idx.push(i, i + k, i + k + 1)
  for (let k = 0; k < 4; k++) {
    const x = L * (0.1 + 0.11 * k),
      h = y + H * (0.78 + 0.09 * Math.sin(k * 2.1))
    for (const p of [-1, 1]) g.quad(f.at(x, h, d + 0.05), f.at(x + p * 0.22, h + 0.13, d + 0.05), f.at(x + p * 0.25, h + 0.1, d + 0.05), f.at(x, h - 0.05, d + 0.05), 0x23282b)
  }
}
export const drag: Record<string, Model> = Object.fromEntries(
  Object.keys(rows).map((id): [string, Model] => [
    id,
    {
      exterior(s) {
        const [a, b] = street(s.b.p),
          ring = outline(s.b),
          along = (i: number) => off(ring[i], a, b) > -5 && off(ring[(i + 1) % ring.length], a, b) > -5
        generic(s, styleOf(s.b), along)
        for (const item of lots(s, id)) front(s, item)
      },
      displays(s) {
        for (const item of lots(s, id)) {
          if (item.lot.kind === 'boarded') continue
          for (const [i, q] of glazed(item).entries()) shops(s, q, head(item), item.key + i * 5, true)
        }
      },
    },
  ])
)

// Of the shops at 21st Street only their floors and one painted wall are left
// (the City's aerial photograph of early 2025).
const floors: Point[][] = [
  [[-236.4, -1024.4], [-201.6, -1021.7], [-203.6, -1037.2], [-235.4, -1037.4]],
  [[-217, -1038.4], [-203.6, -1037.4], [-198.3, -1064.6], [-211.6, -1065.6]],
  [[-229.8, -1067.8], [-198.3, -1065.4], [-196.8, -1085.2], [-228.4, -1087.6]],
]
const checks: Point[][] = [
  [[-225.4, -1024.6], [-220.6, -1024.2], [-221.2, -1028.6], [-225.6, -1029]],
  [[-218.2, -1023.9], [-212.8, -1023.5], [-213.2, -1027.6], [-217.4, -1027.9]],
  [[-232.2, -1031.9], [-230, -1031.7], [-230.4, -1035.6], [-232.6, -1035.8]],
]
drag['now-21'] = {
  exterior(s) {
    const { g, ground } = s,
      { look } = styleOf(s.b),
      ring = facing(s.b.p),
      Y = uptownPlates(s.b)[0][2],
      walls = ring.map((_, i) => edgeFace(g, ring, i))
    for (const f of walls) skin(f, look.clad, look.paint, 0, f.length, slope(s, f)[0] - 0.6, Y)
    flatRoof(s, ring, Y, look, false)
    for (const q of floors) patch(g, ground, q, (i, j) => tint(0xa29b8f, 0.94 + ((i * 7 + j * 5) % 4) * 0.03), 0.06)
    if (s.near) for (const q of checks) patch(g, ground, q, (i, j) => ((i + j) % 2 ? 0x34332f : 0xcfcabd), 0.08, 0.6)
    // The painted side faces 21st Street, to the south.
    const f = walls.find((f) => f.length > 3 && f.at(0, 0, 1)[2] > f.at(0, 0, 0)[2])!
    mural(s, f, slope(s, f)[1] + 0.25, Y)
  },
}
