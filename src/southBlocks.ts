import { pane, pier, textured, type Ground } from './brazosFacade'
import { wall, type Face } from './frontage'
import { random, type Batch } from './mesh'
import { setbacks } from './roofPlan'
import { black, char, kit, sash, shell, shopBay, sign, canopy, type Kit } from './southKit'
import type { Sign } from './southSigns'
import { middle, southOf, southPlates, type South } from './southPlan'
import type { Building, Point } from './world'
import { within } from './city'

// Offices, hotels, apartments and halls south of the lake. Outlines are the
// City's and roof levels the lidar's. The look of each named entry follows
// photographs listed in docs/soco.md; bay widths and storeys are inferred.
type Look = 'ribbon' | 'punched' | 'glass' | 'slab' | 'balcony' | 'deck' | 'fins' | 'hall'
type Spec = {
  look: Look
  c: number
  brick?: boolean
  trim?: number
  tone?: number
  frame?: number
  bay?: number
  floor?: number
  base?: { h: number; c: number; brick?: boolean; shops?: boolean; kind?: number }
  // Every nth bay in another colour.
  accent?: [number, number]
  sign?: Sign
}
const glass = 0x33454f,
  bronze = 0x3b332c,
  sky = 0x4a6f86
const specs: Record<string, Spec> = {
  // Newspaper plant on the lake: precast panels between dark window bands.
  '504145': { look: 'ribbon', c: 0xc9bfae, trim: 0xb3a896, tone: bronze, bay: 5.6, floor: 4.6 },
  // Hotel on the south shore, stepped, in buff concrete with recessed rooms.
  '610779': { look: 'balcony', c: 0xbfa78a, trim: 0xd2bea2, tone: bronze, frame: 0x54483c, bay: 4.1, floor: 3.05 },
  // Suites hotel at Barton Springs Road: white ribbed bands.
  '529620': { look: 'slab', c: 0xd8d4ca, trim: 0xefece4, tone: glass, bay: 3.7, floor: 3.05, sign: 'suites' },
  '617564': { look: 'balcony', c: 0xe6e3dc, trim: 0xf1efe9, tone: sky, bay: 3.8, floor: 3.2, base: { h: 9, c: 0xb8a283, brick: false } },
  '626486': { look: 'balcony', c: 0xd9d4c8, trim: 0xf0ece2, tone: glass, bay: 4, floor: 3.2, accent: [4, 0x9b6a48], base: { h: 4.6, c: 0xa79a86 } },
  '588686': { look: 'glass', c: 0x9fb1b8, trim: 0xe9ecec, tone: sky, frame: 0xdfe4e5, bay: 1.55, floor: 4.1, base: { h: 5.2, c: 0x4b5156, shops: true, kind: 3 } },
  '699463': { look: 'punched', c: 0xaf9c81, brick: true, trim: 0xd6c4a4, frame: black, bay: 3.6, floor: 4.3, base: { h: 4.4, c: 0xaf9c81, brick: true, shops: true, kind: 5 }, sign: 'coolers' },
  '653987': { look: 'balcony', c: 0xcabfae, trim: 0xe9e3d6, tone: glass, bay: 4, floor: 3.2, accent: [3, 0x6d7a80], base: { h: 4.4, c: 0x8f8778, shops: true, kind: 1 } },
  '613980': { look: 'ribbon', c: 0xc7b79d, trim: 0xb09f85, tone: bronze, bay: 3, floor: 3.9 },
  '418329': { look: 'ribbon', c: 0x857162, brick: true, trim: 0x765b47, tone: bronze, bay: 3, floor: 3.7 },
  '356751': { look: 'glass', c: 0x6f8d9d, trim: 0xc8ced0, tone: 0x3f6b86, frame: 0x93a4ac, bay: 1.5, floor: 3.95, base: { h: 5, c: 0xb8ac98, shops: true, kind: 3 } },
  '58569': { look: 'glass', c: 0x5d676c, trim: 0x34393c, tone: 0x48616e, frame: 0x24282a, bay: 1.7, floor: 4, base: { h: 5, c: 0x927d69, brick: true, shops: true, kind: 3 } },
  // The transportation department's yards and offices.
  '623701': { look: 'ribbon', c: 0xad9b85, brick: true, trim: 0xd0c2a8, tone: bronze, bay: 3.2, floor: 3.7 },
  '683623': { look: 'hall', c: 0xbfae93, brick: true, trim: 0x7d6e5a, bay: 5 },
  '569069': { look: 'ribbon', c: 0xd0c6b2, trim: 0xbdb29c, tone: bronze, bay: 3.2, floor: 3.9 },
  '567808': { look: 'deck', c: 0xc2b6a2, trim: 0xa99d8a, floor: 3.1, bay: 8 },
  '675341': { look: 'ribbon', c: 0xb9a48c, trim: 0xa38f78, tone: bronze, bay: 1.7, floor: 3.9 },
  // Bank tower of the 1960s, fins over an open base, and its drive-in.
  '466230': { look: 'fins', c: 0xe9e6dc, trim: 0xf4f2ea, tone: 0x2b3a40, bay: 1.5, floor: 3.7, base: { h: 4.2, c: 0x6a5a4c, brick: true }, sign: 'bank' },
  '718249': { look: 'fins', c: 0xe4dfd2, trim: 0xf1eee4, tone: 0x2b3a40, bay: 2.4, floor: 5.4 },
  '697972': { look: 'ribbon', c: 0x926555, brick: true, trim: 0x8f4f3a, tone: bronze, bay: 3, floor: 3.9 },
  '463080': { look: 'ribbon', c: 0xae9279, brick: true, trim: 0xd8c8ab, tone: bronze, bay: 3.2, floor: 4 },
  '571146': { look: 'hall', c: 0xe2dacb, trim: 0x7c4a35, bay: 5, base: { h: 3.8, c: 0xe2dacb, shops: true, kind: 0 } },
  '587506': { look: 'balcony', c: 0x73908f, trim: 0xefeade, tone: glass, bay: 3.9, floor: 3.1, accent: [3, 0xc9b274], base: { h: 3.6, c: 0xc3b291 } },
  '588262': { look: 'balcony', c: 0xeae6dc, trim: 0xf5f3ec, tone: glass, bay: 4, floor: 3.15, accent: [5, 0xc8b48f], base: { h: 4.4, c: 0xcbb893 } },
  '533897': { look: 'glass', c: 0x8c6a4c, trim: 0x3b3f41, tone: glass, frame: 0x2e3234, bay: 2.4, floor: 3.7, base: { h: 3.6, c: 0xb9b2a4 } },
  '570123': { look: 'balcony', c: 0xb9a488, trim: 0xe5dcc8, bay: 4, floor: 2.9 },
  '614516': { look: 'hall', c: 0xa18f79, brick: true, trim: 0x6a5642, bay: 7 },
  '697088': { look: 'balcony', c: 0xc9b395, trim: 0xece4d3, bay: 4, floor: 2.95, accent: [4, 0x9a6c4d], base: { h: 3.4, c: 0xa38c76, brick: true } },
  // Shops, offices and hotel along Music Lane.
  '697826': { look: 'punched', c: 0x966e5c, brick: true, trim: 0x2b2d2f, frame: black, bay: 4.4, floor: 4.6, base: { h: 5, c: 0x2b2d2f, shops: true, kind: 0 } },
  '501727': { look: 'punched', c: 0xd2c5ad, brick: true, trim: 0x5b4632, frame: black, bay: 4, floor: 4.6, base: { h: 4.8, c: 0xd2c5ad, brick: true, shops: true, kind: 1 } },
  '485476': { look: 'punched', c: 0x9c6851, brick: true, trim: 0x8d4a30, frame: black, bay: 4.2, floor: 4.4, base: { h: 4.8, c: 0x9c6851, brick: true, shops: true, kind: 5 } },
  '505243': { look: 'punched', c: 0x9c6851, brick: true, trim: 0x8d4a30, frame: black, bay: 4.2, floor: 4.4, base: { h: 4.8, c: 0x9c6851, brick: true, shops: true, kind: 3 } },
  '548333': { look: 'punched', c: 0xe3dccd, trim: 0x6f5a45, frame: black, bay: 3.8, floor: 4.2, base: { h: 4.6, c: 0xe3dccd, shops: true, kind: 0 } },
  '652537': { look: 'balcony', c: 0x8b6f57, trim: 0xb4977a, tone: glass, bay: 4, floor: 3.2, base: { h: 3.8, c: 0xb8ab97 } },
  '571305': { look: 'balcony', c: 0x74583f, trim: 0xa98864, tone: glass, bay: 4, floor: 3.2 },
  '622473': { look: 'punched', c: 0x6f6257, brick: true, trim: 0x2b2d2f, frame: black, bay: 3.8, floor: 4.2, base: { h: 4.6, c: 0x2b2d2f, shops: true, kind: 1 } },
  '653170': { look: 'hall', c: 0x6f7f83, trim: 0x2c3335, bay: 6, sign: 'arcade' },
  '614243': { look: 'punched', c: 0xd8c7a6, trim: 0xb08a5e, bay: 3.4, floor: 2.8 },
  '613301': { look: 'hall', c: 0xb7552f, trim: 0xf0e2c0, bay: 5, base: { h: 3.6, c: 0xd9b67a, shops: true, kind: 4 } },
  '59317': { look: 'hall', c: 0xcdbb97, brick: false, trim: 0x7b5638, bay: 5, sign: 'barbecue' },
  '466059': { look: 'hall', c: 0xa58a77, brick: true, trim: 0xe9e2d2, bay: 5 },
}
// The school for the deaf: brick and red tile around lawns.
for (const id of ['594129', '1329038', '87818', '87452', '1329394', '327096', '185409', '551870', '548855', '1328993', '118029', '526807', '624236', '529123', '623855'])
  specs[id] = { look: 'punched', c: 0xac8d76, brick: true, trim: 0xe0d3b8, bay: 3.4, floor: 3.7 }
const flats: Spec[] = [
  { look: 'balcony', c: 0xcbb99b, trim: 0xeee7d8, bay: 4, floor: 2.95 },
  { look: 'balcony', c: 0x8e9a94, trim: 0xe9e6dc, bay: 4, floor: 2.95, accent: [3, 0xc9b392] },
  { look: 'balcony', c: 0x977360, brick: true, trim: 0xe4dac4, bay: 4, floor: 2.95 },
  { look: 'balcony', c: 0xe4ddcd, trim: 0x6d5a48, bay: 4.2, floor: 3, accent: [4, 0x77604c] },
]
const offices: Spec[] = [
  { look: 'ribbon', c: 0xc7b89f, trim: 0xae9f86, tone: bronze, bay: 3, floor: 3.8 },
  { look: 'punched', c: 0x9a7864, brick: true, trim: 0xded2b9, bay: 3.4, floor: 3.7 },
  { look: 'glass', c: 0x7d8d94, trim: 0xc5ccce, tone: glass, frame: 0xa7b1b5, bay: 1.7, floor: 3.9 },
]
export function specOf(id: string, plan: South | undefined, h: number): Spec {
  const seed = (plan?.seed ?? 0) >>> 3
  return specs[id] ?? (h < 16 ? flats[seed % flats.length] : offices[seed % offices.length])
}

// A balcony guard in flat strips: hundreds of these share one facade.
function guard(f: Face, t: number, y: number, w: number, d: number, c: number) {
  f.plate(c, t, y + 1.02, d, w, 0.07)
  for (let j = 0; j < 4; j++) f.plate(c, t, y + 0.16 + j * 0.22, d, w, 0.03)
  for (const s of [-1, 1]) {
    const e = t + (s * w) / 2
    f.plate(c, e, y + 0.5, d + 0.005, 0.06, 1.04)
    for (const h of [0.27, 0.65, 1.02]) f.g.quad(f.at(e, y + h - 0.025, 0), f.at(e, y + h - 0.025, d), f.at(e, y + h + 0.025, d), f.at(e, y + h + 0.025, 0), c)
  }
}

// The stretch of wall that shows between two levels.
type Wall = { f: Face; lo: number; hi: number; seed: number; main: boolean; ground: number }
function openings(k: Kit, w: Wall, s: Spec, y0: number) {
  const { f, lo, hi, seed } = w,
    bay = s.bay ?? 3.4,
    m = Math.max(1, Math.round((f.length - 0.6) / bay)),
    pitch = f.length / m,
    storey = s.floor ?? 3.6,
    trim = s.trim ?? 0xd9d2c2,
    tone = s.tone ?? glass
  const n = Math.max(1, Math.round((hi - y0) / storey)),
    fh = (hi - y0) / n
  const first = Math.max(0, Math.ceil((lo - y0 - 0.3) / fh))
  const rnd = random(seed)
  if (!k.near) {
    for (let j = first; j < n; j++) pane(f, tone, f.m, y0 + fh * (j + 0.52), 0.03, f.length - 0.5, fh * 0.52, m, j)
    return
  }
  if (s.accent)
    for (let i = seed % s.accent[0]; i < m; i += s.accent[0])
      f.plate(s.accent[1], pitch * (i + 0.5), (lo + hi - 0.3) / 2, 0.02, pitch * 0.96, hi - 0.3 - lo)
  if (s.look === 'glass') {
    f.plate(s.c, f.m, (lo + hi) / 2, 0.02, f.length, hi - lo)
    for (let j = first; j < n; j++) {
      pane(f, tone, f.m, y0 + fh * (j + 0.56), 0.05, f.length - 0.1, fh * 0.8, m, j * 3)
      f.plate(trim, f.m, y0 + fh * j + 0.08, 0.1, f.length, 0.16)
    }
    const frame = s.frame ?? trim
    for (let i = 0; i <= m; i++) f.plate(frame, Math.min(f.length - 0.04, Math.max(0.04, pitch * i)), (lo + hi) / 2, 0.12, 0.07, hi - lo)
    return
  }
  if (s.look === 'fins') {
    pane(f, tone, f.m, (lo + hi) / 2 - 0.2, 0.03, f.length - 0.3, hi - lo - 0.6, m, 1)
    for (let j = first + 1; j < n; j++) f.plate(0x55605f, f.m, y0 + fh * j, 0.05, f.length - 0.3, 0.7)
    for (let i = 0; i <= m; i++) f.box(trim, Math.min(f.length - 0.1, Math.max(0.1, pitch * i)), (lo + hi) / 2, 0.26, 0.16, hi - lo, 0.5)
    f.box(trim, f.m, hi - 0.35, 0.3, f.length + 0.6, 0.7, 0.6)
    return
  }
  if (s.look === 'deck') {
    for (let j = 0; j < n; j++) {
      const y = y0 + fh * j
      if (y + fh * 0.5 < lo) continue
      f.plate(0x55554f, f.m, y + fh * 0.7, 0.04, f.length - 0.5, fh * 0.56)
      f.plate(0x34373a, f.m, y + fh * 0.6, 0.05, f.length - 0.5, fh * 0.34)
      f.plate(trim, f.m, y + fh * 0.4, 0.06, f.length, 0.07)
    }
    for (let i = 0; i <= m; i++) pier(f, s.c, Math.min(f.length - 0.35, Math.max(0.35, pitch * i)), lo, hi, 0.16, 0.6)
    return
  }
  if (s.look === 'hall') {
    if (f.length < 4) return
    // Long plain walls: piers, high windows and the odd roller door.
    for (let i = 0; i < m; i++) {
      const t = pitch * (i + 0.5),
        kind = rnd()
      if (kind < 0.16 && w.main) {
        f.plate(trim, t, lo + 1.6, 0.05, 3.1, 3.3)
        for (let y = 0.4; y < 3; y += 0.36) f.plate(char, t, lo + y, 0.07, 2.9, 0.04)
      } else if (kind < 0.7) sash(k, f, t, hi - Math.min(3, (hi - lo) * 0.55), Math.min(2.4, pitch * 0.5), 1.1, { frame: trim, cols: 3, tone })
      if (i) f.plate(trim, pitch * i, (lo + hi) / 2, 0.05, 0.3, hi - lo)
    }
    f.plate(trim, f.m, hi - 0.35, 0.06, f.length, 0.5)
    return
  }
  for (let j = first; j < n; j++) {
    const y = y0 + fh * j
    if (s.look === 'ribbon') {
      pane(f, tone, f.m, y + fh * 0.57, 0.03, f.length - 0.7, fh * 0.46, m, j * 5)
      f.plate(trim, f.m, y + fh * 0.32, 0.12, f.length, 0.12)
      f.plate(trim, f.m, y + fh * 0.82, 0.12, f.length, 0.1)
      continue
    }
    if (s.look === 'slab') {
      pane(f, tone, f.m, y + fh * 0.62, 0.03, f.length - 0.4, fh * 0.6, m, j * 5)
      // A projecting ribbed band under every row of windows.
      f.plate(trim, f.m, y + fh * 0.16, 0.42, f.length, fh * 0.46)
      for (const [h, up] of [[0.39, 1], [-0.07, 0]] as const) {
        const a = f.at(0, y + fh * h, 0.42),
          b = f.at(f.length, y + fh * h, 0.42),
          c = f.at(f.length, y + fh * h, 0),
          d = f.at(0, y + fh * h, 0)
        if (up) k.g.quad(a, b, c, d, trim)
        else k.g.quad(d, c, b, a, trim, 1, 1, 0.55)
      }
      for (let i = 0; i <= m; i++) f.plate(s.c, Math.min(f.length - 0.2, Math.max(0.2, pitch * i)), y + fh * 0.66, 0.1, 0.4, fh * 0.56)
      continue
    }
    const loggia = s.look === 'balcony'
    for (let i = 0; i < m; i++) {
      const t = pitch * (i + 0.5),
        deep = loggia && (i + (seed & 1)) % 2 === 0 && pitch > 3 && j > 0 && f.length > 7,
        wide = deep ? Math.min(2.7, pitch - 0.8) : Math.min(loggia ? 1.6 : 2.5, pitch * 0.58),
        high = deep ? fh - 0.75 : fh * (loggia ? 0.5 : 0.58)
      sash(k, f, t, deep ? y + 0.14 : y + fh * 0.27, wide, high, { frame: s.frame ?? (loggia ? 0x4a4c4b : trim), tone, cols: wide > 2 ? 3 : 2, rows: loggia ? 1 : 2, d: 0.03, sill: s.brick && !loggia ? trim : undefined })
      if (!deep) continue
      f.box(trim, t, y + 0.02, 0.72, pitch * 0.86, 0.18, 1.44)
      guard(f, t, y + 0.1, pitch * 0.84, 1.4, s.frame ?? char)
    }
    if (loggia && j > first) f.plate(trim, f.m, y, 0.05, f.length, 0.14)
  }
}

type Plate = [Point[], number | null, number]
function levels(b: Building): Plate[] {
  const layers = setbacks[b.id]
  if (!layers) return southPlates(b) as Plate[]
  return layers.map(({ parent, top, p = b.p }) => [p, parent < 0 ? null : layers[parent].top, top])
}
// Draw one layer of a building: walls, shop interiors or signs.
function block(k: Kit, b: Building, plan: South | undefined) {
  const plates = levels(b),
    y0 = k.ground(...middle(b.p)),
    s = specOf(b.id, plan, (plan?.top ?? y0 + b.h) - y0),
    seed = plan?.seed ?? 77
  const base = s.base,
    a = b.p[plan?.front ?? 0],
    c = b.p[((plan?.front ?? 0) + 1) % b.p.length],
    l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1,
    face: Point = [-(c[1] - a[1]) / l, (c[0] - a[0]) / l]
  let signed = false
  for (const [p, low, top] of plates) {
    if (!k.shops && !k.signs) {
      if (s.look === 'deck') shell(k, [p, low, top], { c: s.c, cope: s.trim, curb: 1.05, roof: 0x8d8a83 })
      else shell(k, [p, low, top], { c: s.c, brick: s.brick, cope: s.trim, curb: 0.9 })
    }
    for (let i = 0; i < p.length; i++) {
      const f = wall(k.g, p[i], p[(i + 1) % p.length], 0)
      if (f.length < 1.6) continue
      const [mx, , mz] = f.at(f.m, 0, 0.6),
        grade = Math.max(k.ground(...p[i]), k.ground(...p[(i + 1) % p.length]))
      // Only what stands above the neighbouring roofs is seen.
      let lo = low ?? grade
      for (const [q, , h] of plates) if (q !== p && h < top && h > lo && within(mx, mz, q)) lo = h
      if (plates.some(([q, , h]) => q !== p && h >= top - 0.1 && within(mx, mz, q)) || top - lo < 1.8) continue
      const outer = low === null && lo === grade,
        [ux, uz] = [(mx - f.at(f.m, 0, 0)[0]) / 0.6, (mz - f.at(f.m, 0, 0)[2]) / 0.6],
        main = ux * face[0] + uz * face[1] > -0.25
      const start = Math.min(y0, grade + 0.3)
      let from = lo + 0.15
      if (base && outer) {
        const head = y0 + base.h
        if (!k.shops && !k.signs) {
          const foot = Math.min(k.ground(...p[i]), k.ground(...p[(i + 1) % p.length])) - 0.5
          if (base.c !== s.c) {
            if (base.brick) textured(f, base.c, f.m, foot, head, 0.04, f.length + 0.08, true)
            else textured(f, base.c, f.m, foot, head, 0.04, f.length + 0.08)
          }
          f.plate(s.trim ?? 0xd9d2c2, f.m, head, 0.1, f.length + 0.1, 0.3)
        }
        const bays = Math.max(1, Math.round(f.length / 4.2)),
          w = f.length / bays
        for (let j = 0; j < bays; j++) {
          const t = w * j
          if (base.shops && main && f.length > 5)
            shopBay(k, f, t + 0.3, t + w - 0.3, head - 0.55, { kind: ((base.kind ?? 0) + (j >> 2)) % 6, door: j % 3 === 1, frame: s.frame ?? black, transom: 0.8 })
          else if (head - grade > 2.6) sash(k, f, t + w / 2, Math.max(grade + 0.9, head - base.h * 0.72), Math.min(2, w * 0.5), base.h * 0.42, { frame: s.frame ?? char, tone: s.tone, d: 0.07 })
        }
        if (base.shops && main && f.length > 8 && s.trim !== undefined && (seed + i) % 2) canopy(k, f, 0.4, f.length - 0.4, head - 0.15, 1.6, black)
        from = head + 0.1
      }
      if (k.signs && s.sign && main && !signed && f.length > 7 && (i === plan?.front || plates.length > 1)) {
        sign(k, f, s.sign, f.m, base?.shops ? y0 + base.h + 0.75 : top - 1.4, 0.5, Math.min(7, f.length * 0.5), 1.2, true)
        signed = true
      }
      if (!k.shops && !k.signs) openings(k, { f, lo: from, hi: top - 0.35, seed: seed + i * 7, main, ground: grade }, s, base && outer ? y0 + base.h : start)
    }
    // Plant on the main roof.
    if (k.near && !k.shops && !k.signs && s.look !== 'deck') {
      const rnd = random(seed + Math.round(top * 10)),
        [cx, cz] = middle(p)
      for (let j = 0; j < 4; j++) {
        const x = cx + (rnd() - 0.5) * 22,
          z = cz + (rnd() - 0.5) * 22,
          w = 2 + 3 * rnd()
        if ([-1, 1].some((a) => [-1, 1].some((c) => !within(x + a * w, z + c * w, p)))) continue
        if (plates.some(([q, , h]) => h > top + 0.5 && within(x, z, q))) continue
        k.g.box(0x9b9c98, x, top - 0.2, z, w, 1.5 + rnd(), 2 + 2 * rnd(), 0.306)
      }
    }
  }

}
export const isSouthBlock = (id: string) => (southOf(id)?.kind === 'block' || id in specs)
export const southBlock = (b: Building, g: Batch, ground: Ground, near: boolean, lamps?: Batch) =>
  block(kit({ g, ground, near, lamps }), b, southOf(b.id))
export const southBlockLayer = (b: Building, ground: Ground, layer: { shops?: Batch; signs?: Batch }) =>
  block(kit({ ...layer, ground }), b, southOf(b.id))
