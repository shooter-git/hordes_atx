import type { BrazosPlate } from './brazosPairPlan'
import { lamp, ledge, side, storefront, textured, type Ground } from './brazosFacade'
import { wall, type Face } from './frontage'
import type { Batch } from './mesh'
import { lettering } from './rioLetters'
import {
  cambriaId,
  camdenId,
  deckId,
  eastId,
  fairfieldId,
  homewoodId,
  isRaineyTower,
  milagoId,
  modernId,
  natiivoId,
  paseoId,
  quincyId,
  riverId,
  seventyId,
  shopsId,
  shoreId,
  skyhouseId,
  towers,
  vesperId,
  windsorId,
} from './raineyTowersPlan'
import {
  coping,
  deckSkin,
  facade,
  glazing,
  mass,
  noise,
  planter,
  stack,
  upright,
  type Skin,
} from './towerKit'
import type { Building } from './world'
import { probeWindows } from './windowGrid'

const white = 0xece9e0,
  silver = 0xb6bcc0,
  grey = 0x8b8e8d,
  stone = 0xcbbfa8,
  cream = 0xe0d6c2,
  charcoal = 0x33363a,
  black = 0x202226,
  concrete = 0xa9a69c,
  warm = 0x756353,
  taupe = 0x857a6d,
  sky = 0x3d5f7c,
  aqua = 0x5f7f80,
  smoke = 0x39424a,
  leaf = 0x4a6a32,
  water = 0x35a5b0

const WEST = 0,
  SOUTH = 1,
  EAST = 2,
  NORTH = 3

// Part of a wall, measured along it, as its own face.
export function part(f: Face, a: number, b: number, d = 0) {
  const [x, , z] = f.at(a, 0, d),
    [X, , Z] = f.at(b, 0, d)
  return wall(f.g, [x, z], [X, Z], 0)
}
// Street rooms: tower, plate, edge, first and last share of the wall, top of
// the glass, bays, interior kind, trim colour and canopy depth.
export type Shop = [number, number, number, number, number, number, number, number, number]
const shops: Record<string, Shop[]> = {
  [quincyId]: [
    [0, WEST, 0.06, 0.62, 16.9, 9, 1, charcoal, 1.4],
    [0, SOUTH, 0.42, 0.95, 16.9, 5, 3, charcoal, 1.4],
  ],
  [modernId]: [[0, EAST, 0.1, 0.9, 16.7, 7, 0, black, 1.6]],
  [paseoId]: [
    [1, EAST, 0.02, 0.98, 14.1, 11, 5, warm, 0],
    [1, NORTH, 0.02, 0.98, 14.1, 7, 0, warm, 0],
    [1, SOUTH, 0.02, 0.98, 14.1, 7, 1, warm, 0],
  ],
  [vesperId]: [
    [0, EAST, 0.06, 0.7, 16.8, 6, 1, black, 1.6],
    [0, NORTH, 0.5, 0.94, 16.8, 4, 0, black, 1.2],
  ],
  [homewoodId]: [[0, EAST, 0.1, 0.62, 16, 7, 1, white, 2.6]],
  [fairfieldId]: [[1, EAST, 0.06, 0.94, 13.9, 5, 1, black, 0]],
  [cambriaId]: [[1, EAST, 0.04, 0.8, 13, 8, 0, black, 0]],
  [seventyId]: [
    [0, EAST, 0.06, 0.8, 12.4, 11, 0, black, 2],
    [0, SOUTH, 0.1, 0.9, 12, 7, 3, black, 1.4],
  ],
  [riverId]: [
    [0, WEST, 0.05, 0.95, 13.6, 5, 5, charcoal, 0],
    [0, SOUTH, 0.05, 0.9, 13.6, 13, 0, charcoal, 0],
  ],
  [skyhouseId]: [
    [0, WEST, 0.04, 0.96, 10.8, 11, 1, white, 1.8],
    [1, SOUTH, 0.1, 0.9, 10.8, 5, 2, white, 1.8],
  ],
  [deckId]: [[0, WEST, 0.06, 0.5, 9.9, 6, 2, taupe, 1]],
  [windsorId]: [[0, WEST, 0.1, 0.9, 9.8, 6, 3, stone, 1.2]],
  [milagoId]: [[3, EAST, 0.3, 0.92, 12.2, 14, 4, white, 1.2]],
  [natiivoId]: [
    [0, EAST, 0.04, 0.96, 13.6, 8, 1, black, 0],
    [0, SOUTH, 0.1, 0.9, 13.6, 7, 0, black, 0],
  ],
  [eastId]: [
    [0, EAST, 0.4, 0.94, 12.6, 9, 3, silver, 1.6],
    [0, SOUTH, 0.1, 0.8, 12.6, 6, 0, silver, 1.6],
  ],
  [shoreId]: [
    [0, NORTH, 0.04, 0.7, 17.6, 9, 5, black, 2],
    [2, EAST, 0.1, 0.9, 16.8, 6, 0, black, 1.6],
  ],
  [camdenId]: [
    [0, NORTH, 0.7, 0.98, 16.7, 8, 2, taupe, 1.2],
    [1, WEST, 0.42, 0.9, 16.7, 11, 0, taupe, 1.4],
  ],
  [shopsId]: [[0, WEST, 0.04, 0.96, 16.7, 9, 5, charcoal, 1.8]],
}
function rooms(id: string, g: Batch, ground: Ground, near: boolean, inside: boolean, l?: Batch) {
  const row = storefront(near, inside, l)
  for (const [i, edge, a, b, top, n, kind, trim, hood] of shops[id] ?? []) {
    const f = side(g, towers[id].plates[i], edge),
      s = part(f, a * f.length, b * f.length, 0.05)
    let base = -99
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const [x, , z] = s.at(t * s.length, 0, 1)
      base = Math.max(base, ground(x, z))
    }
    // Step the sill down a long slope instead of burying the low bays.
    row(s, Math.min(base + 0.16, top - 2.4), top, n, kind, trim, hood)
  }
}
export function raineyTowerDisplays(b: Building, g: Batch, ground: Ground) {
  if (isRaineyTower(b.id)) rooms(b.id, g, ground, true, true)
}

export type Kit = { g: Batch; near: boolean; l?: Batch; ground: Ground; foot: number; p: BrazosPlate[] }

export function mech(k: Kit, i: number, c = grey) {
  mass(k.g, k.p[i], { wall: c, floor: 1.1, band: [0x6f7372, 0.12, 0.07] }, k.near, 7, k.p[i][1]!)
  if (!k.near) return
  const f = side(k.g, k.p[i], SOUTH)
  for (const t of [0.25, 0.7]) f.box(0x7d8180, f.length * t, k.p[i][2] + 0.7, -3, 3.2, 1.4, 2.4)
}
// A terrace with its pool, loungers and planting, level with a low roof.
function terrace(k: Kit, f: Face, y: number, t: number, d: number, w: number, r: number) {
  f.box(cream, t, y + 0.12, d, w + 1.6, 0.24, r + 1.6)
  f.box(water, t, y + 0.2, d, w, 0.12, r)
  if (!k.near) return
  for (let i = 0; i < Math.floor(w / 1.9); i++) {
    const x = t - w / 2 + 1 + i * 1.9
    f.box(white, x, y + 0.34, d + r / 2 + 2, 0.66, 0.1, 1.7)
    f.box(white, x, y + 0.56, d + r / 2 + 1.3, 0.66, 0.08, 0.7, 0.9)
  }
  for (const x of [t - w * 0.36, t, t + w * 0.36]) {
    f.box(charcoal, x, y + 1.35, d - r / 2 - 2.2, 0.08, 2.5, 0.08)
    f.box(cream, x, y + 2.6, d - r / 2 - 2.2, 2.4, 0.08, 2.4)
  }
}
// Garage ventilation: a solid skin with an irregular scatter of dark slots.
export function slots(f: Face, lo: number, hi: number, w: number, h: number, share: number, s: number, c = black) {
  const across = Math.floor(f.length / (w * 1.9)),
    up = Math.floor((hi - lo) / (h * 1.7))
  for (let j = 0; j < up; j++)
    for (let i = 0; i < across; i++)
      if (noise(i, j, s) < share)
        f.plate(c, ((i + 0.5 + 0.3 * (j % 2)) * f.length) / (across + 0.4), lo + (j + 0.6) * h * 1.7, 0.05, w, h)
}
// Closely spaced uprights over a dark garage, clustered so the pitch varies.
export function slats(f: Face, lo: number, hi: number, c: number, pitch: number, w: number, near: boolean, s: number) {
  const n = Math.floor(f.length / (near ? pitch : pitch * 2))
  for (let i = 0; i < n; i++) {
    const k = noise(i, s, 5)
    if (k < 0.12) continue
    f.plate(c, ((i + 0.5) * f.length) / n, (lo + hi) / 2, 0.22 + 0.14 * k, (near ? 1 : 1.7) * w * (0.7 + k * 0.7), hi - lo)
  }
}
const flat = (c: number, isBrick = false): Skin => ({ wall: c, brick: isBrick, floor: 400 })
// The street door of a lobby: portal, glass and lamps.
export function portal(k: Kit, f: Face, t: number, w: number, h: number, c: number, name?: string) {
  const [x, , z] = f.at(t, 0, 1.4),
    y = k.ground(x, z)
  f.plate(0x2a3a45, t, y + h / 2, 0.16, w, h)
  f.g.uv.splice(-8, 8, -5398, 1, -5396, 1, -5396, 2, -5398, 2)
  for (const s of [-1, 1]) f.box(c, t + s * (w / 2 + 0.3), y + h / 2 + 0.1, 0.35, 0.6, h + 0.2, 0.7)
  f.box(c, t, y + h + 0.32, 0.9, w + 1.2, 0.5, 1.8)
  if (k.near) {
    for (const s of [-0.25, 0, 0.25]) f.plate(black, t + s * w, y + h / 2, 0.19, 0.07, h)
    f.plate(black, t, y + 2.5, 0.2, w, 0.09)
    for (const s of [-0.08, 0.08]) f.plate(0xc9c9c4, t + s * w, y + 1.1, 0.24, 0.04, 0.6)
    if (k.l) lamp(f, k.l, t, y + h + 0.06, 0.6, w * 0.7)
  }
  if (name) lettering(f, name, t, y + h + 0.95, 0.34, 0.62, 0xf0ece0, k.near ? k.l : undefined)
}

const builders: Record<string, (k: Kit) => void> = {
  // White frame drawn over dark glass, on a garage with the same large grid.
  [quincyId](k) {
    const { g, near, p, foot } = k
    mass(g, p[0], { wall: charcoal, glass: smoke, floor: 3.3, bay: 2.4, inset: [6.4, 0.8, 0.6], band: [charcoal, 0.9, 0.1] }, near, 41, foot, 0x9b978c)
    for (let i = 0; i < 4; i++) {
      const f = side(g, p[0], i),
        n = Math.round(f.length / 7.4)
      for (let j = 0; j <= n; j++) upright(f, white, 0.35 + ((f.length - 0.7) * j) / n, 17.4, p[0][2], 0.42, 0.7, near)
      for (const y of [17.6, 24.2, 30.8, 37.4, 44]) ledge(f, white, y, 0.42, 0.6, near)
    }
    const tower = p[1]
    mass(g, tower, { wall: sky, glass: sky, floor: 3.24, bay: 1.5, band: [0xd9dad6, 0.42, 0.16] }, near, 73, foot)
    for (const i of [WEST, EAST]) {
      const f = side(g, tower, i),
        // The banded end is always at Cesar Chavez.
        north = i === WEST ? 0 : f.length * 0.67,
        plain = i === WEST ? f.length * 0.33 : 0
      for (let y = tower[1]! + 1.2; y < tower[2]; y += 3.24) f.plate(white, north + f.length * 0.165, y, 0.24, f.length * 0.33, 1.25)
      for (let j = 0; j <= 7; j++) upright(f, white, plain + 0.4 + (f.length * 0.66 * j) / 7, tower[1]!, tower[2], 0.4, 0.66, near)
      for (const t of [0.2, 0.5, 0.8]) stack(f, tower[1]! + 3.3, tower[2] - 3.2, 3.24, plain + f.length * 0.66 * t, 3.6, 1.5, white, 0x71858e, near)
    }
    for (const i of [SOUTH, NORTH]) {
      const f = side(g, tower, i)
      for (const t of [0.02, 0.35, 0.65, 0.98]) upright(f, white, f.length * t, tower[1]!, tower[2], 0.4, 0.7, near)
    }
    coping(g, tower, white, 1.4, near)
    mech(k, 2)
    terrace(k, side(g, p[0], WEST), p[0][2], 40, -7, 22, 5)
    portal(k, side(g, p[0], SOUTH), 6, 4.4, 3.6, white, '91')
  },
  // Slim, pale green and glassy above ten levels of black fins.
  [modernId](k) {
    const { g, near, p, foot } = k
    mass(g, p[0], { ...flat(0x3a3c3e) }, near, 12, foot, 0x77756f)
    for (let i = 0; i < 4; i++) {
      const f = side(g, p[0], i)
      ledge(f, concrete, 17.6, 0.7, 1.3, near)
      slats(f, 19, 52, black, 0.62, 0.3, near, i + 3)
      for (let y = 22.6; y < 52; y += 6.6) f.plate(0x595d5f, f.m, y, 0.18, f.length, 0.3)
      const at = i % 2 ? f.length * 0.2 : f.length * 0.8
      glazing(f, aqua, at, 19, 53, 0.4, 6.4, 4, 10, 400 + i * 9)
      upright(f, concrete, at - 3.4, 18, 53.6, 0.55, 0.45, near)
      upright(f, concrete, at + 3.4, 18, 53.6, 0.55, 0.45, near)
    }
    const south = side(g, p[0], SOUTH)
    // Board-marked arch over the lobby, tapering towards its crown.
    const [x, , z] = south.at(24, 0, 1),
      y = k.ground(x, z)
    textured(south, 0xb9b4a7, 24, y - 1, 17.4, 0.5, 9.6)
    const arch: [number, number][] = [
      [2.5, 0],
      [2.2, 1.6],
      [1.8, 3],
      [1.2, 4.1],
      [0.6, 4.6],
      [0, 4.75],
    ]
    for (let i = 1; i < arch.length; i++) {
      const [a, lo] = arch[i - 1],
        [b, hi] = arch[i]
      g.quad(south.at(24 - a, y + lo, 0.54), south.at(24 + a, y + lo, 0.54), south.at(24 + b, y + hi, 0.54), south.at(24 - b, y + hi, 0.54), 0x3a2c21)
      if (near)
        for (const s of [-1, 1])
          g.quad(south.at(24 + s * a, y + lo, 0.5), south.at(24 + s * b, y + hi, 0.5), south.at(24 + s * b, y + hi, 0.95), south.at(24 + s * a, y + lo, 0.95), 0xcac5b8)
    }
    if (near) {
      south.plate(0xffc98a, 24, y + 1.5, 0.56, 3.4, 2.6, k.l)
      for (const t of [22.2, 23.4, 24.6, 25.8]) south.plate(black, t, y + 1.6, 0.6, 0.08, 3.2)
      south.plate(black, 24, y + 2.9, 0.6, 3.9, 0.1)
    }
    lettering(south, '610', 24, y + 5.3, 0.6, 0.6, black)
    const tower = p[1]
    mass(g, tower, { wall: aqua, glass: aqua, floor: 3.3, bay: 1.5, band: [0xc9d0ca, 0.34, 0.18], pier: [0xaeb9b4, 0.16, 0.3, 4.2] }, near, 91, foot)
    for (let i = 0; i < 4; i++) {
      const f = side(g, tower, i)
      stack(f, tower[1]! + 3.3, tower[2] - 6, 3.3, 3.2, 5.8, 1.9, 0xd9d8d0, 0x86a09c, near, (j) => j % 14 === 13)
      stack(f, tower[1]! + 3.3, tower[2] - 6, 3.3, f.length - 3.2, 5.8, 1.9, 0xd9d8d0, 0x86a09c, near, (j) => j % 14 === 13)
      upright(f, 0xd9dcd6, f.m, tower[1]!, tower[2], 0.5, 0.8, near)
    }
    coping(g, tower, 0xd5d8d2, 2.2, near)
    mass(g, p[2], { wall: aqua, glass: aqua, floor: 6, bay: 2, band: [white, 0.5, 0.5] }, near, 55, foot)
  },
  // Brick garage hung with planting; the tower steps back above a loggia.
  [paseoId](k) {
    const { g, near, p, foot } = k
    // The garden cottage kept in front of the new building.
    mass(g, p[0], flat(0xd9d3c2), near, 1, foot, 0x7d7a74)
    for (let i = 0; i < 4; i++) {
      const f = side(g, p[0], i)
      if (near) for (let y = 9.6; y < 12.4; y += 0.22) f.plate(0xc2bcab, f.m, y, 0.02, f.length, 0.03)
      f.plate(charcoal, f.m, 11, 0.05, 1.3, 1.3)
    }
    mass(g, p[1], { wall: warm, glass: 0x4b4238, floor: 4.3, bay: 2.1, inset: [2, 0.2, 0.3], band: [warm, 0.4, 0.25] }, near, 311, foot)
    const garage = p[2]
    mass(g, garage, flat(0x7a6a5d, true), near, 5, foot, 0x7c796f)
    for (let i = 0; i < 4; i++) {
      const f = side(g, garage, i)
      slots(f, garage[1]! + 0.8, garage[2] - 1, 0.62, 1.75, 0.5, i + 17, 0x2e2925)
      for (let j = 0; j < 9; j++) {
        // Troughs run in from alternate ends and trail over the brick.
        const y = garage[1]! + 2.3 + j * 3.35,
          w = f.length * (0.26 + 0.3 * noise(j, i, 2)),
          t = j % 2 ? w / 2 : f.length - w / 2
        f.box(0x3c342c, t, y, 0.42, w, 0.5, 0.84)
        const n = Math.ceil(w / (near ? 0.55 : 2.2))
        for (let q = 0; q < n; q++) {
          const d = 0.5 + 1.1 * noise(q, j, i)
          f.plate([leaf, 0x5c7a3a, 0x37532a][q % 3], t - w / 2 + ((q + 0.5) * w) / n, y + 0.25 - d / 2, 0.88, (w / n) * 1.15, d)
          // A leaning sheet of leaves closes the trough from below.
          if (near) {
            const a = t - w / 2 + (q * w) / n,
              b = a + w / n,
              h = y + 0.45 + 0.35 * noise(q, i, j)
            f.g.quad(f.at(a, y + 0.2, 0.86), f.at(b, y + 0.2, 0.86), f.at(b, h, 0.4), f.at(a, h, 0.4), [0x5c7a3a, leaf, 0x4f6d35][q % 3])
          }
        }
        if (j < 8 && near) {
          // A thin sloping rib joins one trough to the next.
          const a = j % 2 ? w : f.length - w,
            b = j % 2 ? f.length * 0.62 : f.length * 0.38
          g.quad(f.at(a, y, 0.16), f.at(b, y + 3.2, 0.16), f.at(b, y + 3.42, 0.16), f.at(a, y + 0.22, 0.16), 0x453a31)
        }
      }
      for (let q = 0; q <= 5; q++) upright(f, 0x6d5d50, 0.5 + ((f.length - 1) * q) / 5, k.foot, garage[1]!, -0.05, 0.9, near)
    }
    mass(g, p[3], { wall: warm, glass: 0x574536, floor: 4.2, bay: 1.8, inset: [0.2, 0.4, 0.4], band: [0xa7683f, 0.6, 0.3] }, near, 81, foot)
    const deck = side(g, garage, EAST)
    for (const t of [6, 18, 30, 42, 52]) planter(deck, t, garage[2], -1.2, 5, 0x5b5048, near, t)
    for (const i of [4, 5]) {
      const tower = p[i]
      mass(g, tower, { wall: 0x5d6469, glass: 0x4a5a66, floor: 3.35, bay: 1.7, band: [0x9c8f80, 0.36, 0.16], scatter: [0x8a7560, 1.1, 0.32, 3] }, near, 210 + i, foot)
      for (let e = 0; e < 4; e++) {
        const f = side(g, tower, e)
        for (const [t, q] of [
          [0.16, 0],
          [0.5, 4],
          [0.84, 2],
        ])
          stack(f, tower[1]! + 0.3, tower[2] - 1, 3.35, f.length * t, 5.2, 1.9, 0xb7a998, 0x6d7a80, near, (j) => (j + q) % 9 > 6)
      }
      if (i === 5) coping(g, tower, 0x9c8f80, 1.6, near)
    }
    mech(k, 6, 0x75695e)
    if (near) lettering(side(g, garage, EAST), '80', 50, 20.4, 0.12, 1.3, 0xe8dcc8, k.l)
  },
  // Dark frame with a tan flank and full-width balconies.
  [vesperId](k) {
    const { g, near, p, foot } = k
    mass(g, p[0], flat(0x4a4b4c), near, 5, foot, 0x8d8a82)
    for (let i = 0; i < 4; i++) {
      const f = side(g, p[0], i)
      facade(f, 18.4, 40.4, { ...deckSkin(0x5a5b5a), pier: [0x4a4b4c, 0.5, 0.2, 5.2] }, near, i)
      slats(f, 18.6, 40.2, 0xa98c6d, 1.15, 0.34, near, i + 40)
      ledge(f, 0xa98c6d, 17.8, 0.6, 0.8, near)
      ledge(f, 0x3a3b3c, 40.9, 0.5, 1, near)
    }
    const tower = p[1]
    mass(g, tower, (i) => (i === WEST ? { wall: 0xb09577, glass: smoke, floor: 3.35, bay: 3.2, inset: [0, 1, 6], band: [0xb09577, 1.1, 0.2] } : { wall: smoke, glass: smoke, floor: 3.35, bay: 1.7, band: [0x6d7072, 0.42, 0.2], pier: [0x4b4e51, 0.5, 0.34, 7.8] }), near, 420, foot)
    for (const i of [EAST, NORTH, SOUTH]) {
      const f = side(g, tower, i)
      for (const t of [0.14, 0.86]) stack(f, tower[1]! + 0.2, tower[2] - 3, 3.35, f.length * t, 7, 2, 0x9b9c9a, 0x5a6670, near)
    }
    const f = side(g, tower, NORTH)
    upright(f, 0xb09577, f.m, tower[1]!, tower[2] + 3.4, 0.9, 5.6, near)
    coping(g, tower, 0x55585a, 1.8, near)
    mass(g, p[2], { wall: 0xb09577, floor: 200 }, near, 9, foot)
    // Broad roof canopy over the pool terrace.
    const s = side(g, tower, SOUTH)
    s.box(0xd9d2c4, s.length * 0.7, tower[2] + 4.4, -12, 15, 0.45, 20)
    for (const t of [0.52, 0.9]) for (const d of [-4, -20]) s.box(0xd9d2c4, s.length * t, tower[2] + 2.2, d, 0.5, 4.4, 0.5)
    terrace(k, s, tower[2], 22, -11, 9, 11)
    portal(k, side(g, p[0], EAST), 33, 4, 3.6, 0xa98c6d, '84')
  },
  [homewoodId](k) {
    const { g, near, p, foot } = k
    mass(g, p[0], { wall: 0xb9aa92, floor: 300, brick: true }, near, 3, foot, 0xa9a69c)
    for (let i = 0; i < 4; i++) facade(side(g, p[0], i), 17, 25.6, deckSkin(0xa99a83, 3), near, i)
    const tower = p[1]
    mass(g, tower, (i) => (i % 2 ? { wall: 0x6f655c, glass: smoke, floor: 3.05, bay: 2.6, inset: [0.6, 1, 5], band: [0x6f655c, 1.2, 0.1] } : { wall: cream, glass: 0x3a4a55, floor: 3.05, bay: 1.35, inset: [0.7, 1.2, 0.5], band: [cream, 1.1, 0.12], pier: [cream, 1.5, 0.18, 4] }), near, 31, foot)
    for (const i of [WEST, EAST]) {
      const f = side(g, tower, i)
      for (const t of [0.12, 0.88]) upright(f, 0x6f655c, f.length * t, tower[1]!, tower[2] + 1.4, 0.7, 5.6, near)
    }
    coping(g, tower, cream, 1.3, near)
    mech(k, 2)
    terrace(k, side(g, p[0], WEST), p[0][2], 28, -5.5, 14, 5)
    portal(k, side(g, p[0], EAST), 46, 4, 3.4, white, '78')
  },
  [fairfieldId](k) {
    const { g, near, p, foot } = k
    mass(g, p[1], flat(0x6b6964), near, 3, foot)
    mass(g, p[0], deckSkin(0x3f3a36, 3.1), near, 4, foot, 0x9b978c)
    for (let i = 0; i < 4; i++) slats(side(g, p[0], i), p[0][1]!, p[0][2] + 0.5, 0x86584a, 0.72, 0.24, near, i + 9)
    hotelBar(k, 2, 19)
    finWall(k, side(g, p[0], NORTH), 6)
    mech(k, 3)
    portal(k, side(g, p[1], NORTH), 9, 3.8, 3, 0x86584a, '76')
    columns(k, 0, 1.2)
  },
  [cambriaId](k) {
    const { g, near, p, foot } = k
    mass(g, p[1], flat(0x6b6964), near, 3, foot)
    mass(g, p[0], deckSkin(0x3f3a36, 3.1), near, 4, foot, 0x9b978c)
    for (let i = 0; i < 4; i++) slats(side(g, p[0], i), p[0][1]!, p[0][2] + 0.5, 0x8a5b3e, 0.72, 0.24, near, i + 29)
    hotelBar(k, 2, 57)
    hotelBar(k, 3, 91)
    finWall(k, side(g, p[0], NORTH), 14)
    mech(k, 4)
    terrace(k, side(g, p[0], WEST), p[0][2], 32, -7, 16, 4.4)
    portal(k, side(g, p[1], EAST), 31, 3.4, 3, 0x8a5b3e, '68')
    columns(k, 0, 1)
  },
  // Blue glass ruled with black uprights, raised clear of a brown garage.
  [seventyId](k) {
    const { g, near, p, foot } = k
    mass(g, p[0], flat(0x5d4a3e), near, 3, foot, 0xa9a69c)
    for (let i = 0; i < 4; i++) {
      const f = side(g, p[0], i)
      facade(f, 13.6, 27.4, deckSkin(0x7a5f4d, 3.1), near, i)
      slats(f, 13.6, 28.4, 0x8b6a54, 1, 0.42, near, i + 61)
      ledge(f, 0x4a3b32, 13.2, 1.1, 0.8, near)
      planter(f, f.m, 28.6, -0.8, f.length - 4, 0x5b5048, near, i)
    }
    mass(g, p[1], { wall: smoke, glass: 0x41525c, floor: 3.9, bay: 2, band: [charcoal, 0.4, 0.14] }, near, 71, foot)
    const tower = p[2]
    mass(g, tower, { wall: sky, glass: 0x41617a, floor: 3.26, bay: 1.45, band: [0x9fb0ba, 0.3, 0.13] }, near, 505, foot)
    // Open columns carry the front of the tower over the garden level.
    for (let i = 0; i < 4; i++) {
      const f = side(g, tower, i),
        n = Math.round(f.length / 8)
      for (let j = 0; j <= n; j++) f.box(0xb9b6ac, 0.9 + ((f.length - 1.8) * j) / n, 32.5, -0.8, 0.9, 7.8, 0.9)
      ledge(f, charcoal, tower[1]! + 0.5, 0.4, 1, near)
      const bars = Math.round(f.length / 2.9)
      for (let j = 0; j < bars; j++) {
        const q = noise(j, i, 8)
        if (q < 0.3) continue
        const a = tower[1]! + (q > 0.8 ? 13 : 0),
          b = tower[2] - (q < 0.5 ? 9.8 : 0)
        upright(f, black, ((j + 0.5) * f.length) / bars, a, b, 0.36, 0.5 + q * 0.7, near)
      }
      for (const t of i % 2 ? [0.12, 0.88] : [0.09, 0.36, 0.64, 0.91]) stack(f, tower[1]! + 3.2, tower[2] - 4, 3.26, f.length * t, 4.6, 1.7, 0xcfd2d0, 0x6b8390, near)
    }
    coping(g, tower, charcoal, 1.3, near)
    mass(g, p[3], { wall: smoke, glass: smoke, floor: 4.6, bay: 2, band: [charcoal, 0.5, 0.2] }, near, 27, foot)
    const f = side(g, p[3], EAST)
    f.box(0x4a4d50, f.m, p[3][2] + 0.5, -5, f.length + 5, 0.5, 18)
    terrace(k, side(g, tower, SOUTH), tower[2], 14, -14, 14, 5)
    portal(k, side(g, p[0], EAST), 55, 4.2, 3.8, 0x8b6a54, '70')
  },
  // Lapped grey metal garage over an open ground floor; serrated corners.
  [riverId](k) {
    const { g, near, p, foot } = k
    mass(g, p[0], { wall: 0x6d6a64, glass: smoke, floor: 5, bay: 2.4, inset: [1, 0.6, 0.6], band: [charcoal, 0.5, 0.2] }, near, 8, foot)
    const garage = p[1]
    mass(g, garage, flat(0x7f8486), near, 2, foot, 0x84807a)
    columns(k, 1, 1.1, 0xd6cfbf)
    for (let i = 0; i < 4; i++) {
      const f = side(g, garage, i)
      const step = near ? 0.62 : 2.5
      for (let y = garage[1]! + 0.3; y < garage[2]; y += step) f.plate(0x969b9d, f.m, y, 0.07 + 0.03 * noise(y, i, 1), f.length, step * 0.6)
      for (let j = 0; j < 16; j++) {
        const w = 2.4 + 4 * noise(j, i, 3),
          t = w / 2 + 0.6 + (f.length - w - 1.2) * noise(j, i, 4),
          y = garage[1]! + 2.4 + (j * (garage[2] - garage[1]! - 4)) / 16
        f.plate(black, t, y, 0.13, w, 0.95)
        f.box(0x5f6466, t, y - 0.52, 0.34, w + 0.3, 0.14, 0.62)
        if (j % 3 === 0) planter(f, t, y - 0.4, 0.4, w * 0.8, 0x5f6466, near, j + i)
      }
      planter(f, f.m, garage[2], -0.7, f.length - 1, 0x74797b, near, i + 9)
    }
    for (const i of [2, 3]) {
      const tower = p[i]
      mass(g, tower, { wall: sky, glass: 0x3f6688, floor: 3.3, bay: 1.5, band: [0x7f9cb0, 0.24, 0.12] }, near, 700 + i, foot)
      for (let e = 0; e < 4; e++) {
        const f = side(g, tower, e)
        if (f.length > 40) {
          for (const t of [0.34, 0.62]) {
            upright(f, white, f.length * t - 3.3, tower[1]!, tower[2] + 1, 0.8, 0.9, near)
            stack(f, tower[1]! + 1, tower[2] - 2, 3.3, f.length * t, 5.4, 1.6, 0xc9c5b8, 0x5a7180, near)
          }
        } else if (e !== EAST || i === 3) {
          // Triangular balconies turn the narrow ends into a saw edge.
          for (let j = 0; j < Math.floor((tower[2] - tower[1]!) / 3.3); j++) {
            const y = tower[1]! + 0.4 + j * 3.3
            for (const s of [0, 1]) {
              const a = s ? f.length : 0,
                b = s ? f.length - 7.4 : 7.4
              g.quad(f.at(a, y, 0), f.at(a, y, 2.3), f.at(b, y, 0.02), f.at(b, y, 0), white)
              g.quad(f.at(a, y, 2.3), f.at(b, y, 0.02), f.at(b, y + 1.15, 0.02), f.at(a, y + 1.15, 2.3), 0x8199a6)
              if (near) g.quad(f.at(a, y - 0.24, 2.32), f.at(b, y - 0.24, 0.04), f.at(b, y + 0.06, 0.04), f.at(a, y + 0.06, 2.32), white)
            }
          }
        }
      }
      coping(g, tower, 0xc8cfd2, 1.6, near)
    }
    mech(k, 4)
    portal(k, side(g, p[0], SOUTH), 60, 4, 4, 0xd6cfbf, '700')
  },
  // White panels and glazed bays below a curved screen.
  [skyhouseId](k) {
    const { g, near, p, foot } = k
    for (const i of [0, 1]) {
      mass(g, p[i], { wall: white, glass: 0x4b6272, floor: 3.02, bay: 1.6, inset: [5.2, 1, 0.8], band: [white, 0.78, 0.12] }, near, 600 + i, foot)
      for (let e = 0; e < 4; e++) {
        if (i === 0 ? e === SOUTH : e === NORTH) continue
        const f = side(g, p[i], e),
          n = Math.max(2, Math.round(f.length / 6.8))
        for (let j = 0; j <= n; j++) upright(f, white, 0.8 + ((f.length - 1.6) * j) / n, 11.4, p[i][2], 0.24, 1.6, near)
        for (let j = 0; j < n; j++) {
          if (j % 2 === 0) {
            glazing(f, 0x4f6f84, ((j + 0.5) * f.length) / n, 14, p[i][2] - 3, 0.62, 3.4, 2, 20, 70 + j * 11)
            for (const s of [-1.7, 1.7]) g.quad(f.at(((j + 0.5) * f.length) / n + s, 14, 0), f.at(((j + 0.5) * f.length) / n + s, 14, 0.62), f.at(((j + 0.5) * f.length) / n + s, p[i][2] - 3, 0.62), f.at(((j + 0.5) * f.length) / n + s, p[i][2] - 3, 0), silver)
          } else stack(f, 14.2, p[i][2] - 2, 3.02, ((j + 0.5) * f.length) / n, 4, 1.5, white, 0x7f939c, near)
        }
        ledge(f, 0x8a8f90, 11.6, 0.3, 0.9, near)
      }
      coping(g, p[i], white, 1.4, near)
    }
    mass(g, p[2], { wall: silver, glass: 0x5b7382, floor: 5, bay: 2, band: [white, 0.7, 0.4] }, near, 77, foot)
    mech(k, 3, silver)
    // The crown reads as a shallow arc along both long sides.
    for (const e of [WEST, EAST]) {
      const f = side(g, p[0], e)
      for (let j = 0; j < 14; j++) {
        const a = (j / 14) * f.length,
          b = ((j + 1) / 14) * f.length,
          h = (t: number) => 79 + 5.6 * Math.sin((Math.PI * t) / f.length)
        g.quad(f.at(a, 78.6, -1.2), f.at(b, 78.6, -1.2), f.at(b, h(b), -1.2), f.at(a, h(a), -1.2), white)
      }
    }
    terrace(k, side(g, p[1], SOUTH), p[1][2], 12, -4.4, 11, 3.4)
    portal(k, side(g, p[1], SOUTH), 12, 4, 3, silver, '51')
  },
  [deckId](k) {
    const { g, near, p, foot } = k
    mass(g, p[0], flat(0xb5a68f, true), near, 3, foot, 0x9a978e)
    for (let i = 0; i < 4; i++) facade(side(g, p[0], i), 10.6, 28.2, { ...deckSkin(0xb5a68f, 3), pier: [0x97705c, 1.1, 0.24, 7] }, near, i)
    mass(g, p[1], flat(0x97705c, true), near, 3, foot)
    coping(g, p[0], 0xb5a68f, 1.1, near)
    roofCars(k, side(g, p[0], WEST), p[0][2], 12)
  },
  // Red-brown and cream masonry with a stepped crown, porches to the lake.
  [windsorId](k) {
    const { g, near, p, foot } = k
    mass(g, p[0], flat(0x97705c, true), near, 3, foot, 0xa9a69c)
    for (let i = 0; i < 4; i++) facade(side(g, p[0], i), 10.4, 30, { ...deckSkin(0x97705c, 3), pier: [cream, 1.3, 0.24, 7.4] }, near, i)
    const tower = p[1]
    mass(g, tower, { wall: cream, glass: 0x3e4c55, floor: 3.17, bay: 1.7, inset: [4, 3, 1.4], band: [cream, 0.95, 0.12] }, near, 900, foot)
    for (let i = 0; i < 4; i++) {
      const f = side(g, tower, i)
      for (const t of [0.03, 0.32, 0.68, 0.97]) {
        upright(f, 0x97705c, f.length * t, foot, 66, 0.4, 2, near)
        upright(f, cream, f.length * t, 66, tower[2] + (t === 0.03 || t === 0.97 ? 0.8 : 3), 0.4, 2, near)
      }
      for (const t of [0.18, 0.82]) stack(f, 10.5, tower[2] - 5, 3.17, f.length * t, 5, 1.7, cream, 0x555e60, near)
      for (const y of [33, 66, 98]) ledge(f, white, y, 0.6, 0.7, near)
    }
    coping(g, tower, white, 1.4, near)
    mech(k, 2, cream)
    for (const i of [3, 4]) mass(g, p[i], { wall: cream, glass: smoke, floor: 4, bay: 2, inset: [2.6, 0.6, 0.7], band: [cream, 0.7, 0.15] }, near, i, foot)
    portal(k, side(g, tower, SOUTH), 17, 5, 3.4, white, '43')
  },
  // Twelve storeys of red brick with paired balconies.
  [milagoId](k) {
    const { g, near, p, foot } = k
    const red = 0x7d5546
    for (const i of [0, 1, 2, 3]) {
      const top = p[i][2],
        tall = top > 40
      mass(g, p[i], { wall: red, brick: true, glass: 0x3a474f, floor: 3.12, bay: 1.7, inset: [i === 2 ? 1 : 5.2, 1, 1.2], band: [red, 1.05, 0.1] }, near, 800 + i, foot, 0xb0ada3)
      for (let e = 0; e < p[i][0].length; e++) {
        const f = side(g, p[i], e)
        if (f.length < 7) continue
        const n = Math.round(f.length / 7.2)
        for (let j = 0; j <= n; j++) upright(f, red, 1 + ((f.length - 2) * j) / n, foot, top, 0.26, 2, near)
        if (tall) {
          for (let j = 0; j < n; j++) if (j % 2 === 0) stack(f, 12.6, top - 3, 3.12, ((j + 0.5) * f.length) / n, 4.2, 1.6, cream, 0x50585b, near)
          ledge(f, cream, 11.6, 0.3, 0.8, near)
          ledge(f, cream, top - 3.4, 0.4, 0.6, near)
        }
      }
      coping(g, p[i], cream, 1, near)
    }
    for (const i of [4, 5]) mass(g, p[i], { wall: cream, glass: smoke, floor: 3.9, bay: 2, inset: [0.4, 0.6, 1], band: [cream, 0.5, 0.5] }, near, i, foot)
    terrace(k, side(g, p[2], WEST), p[2][2], 28, -4.5, 12, 3.6)
    portal(k, side(g, p[3], EAST), 14, 3.6, 3.2, cream, '54')
  },
  // Grey frame, balconied half and a dark glass slot flecked with white.
  [natiivoId](k) {
    const { g, near, p, foot } = k
    mass(g, p[0], { wall: 0x5d5a55, floor: 200 }, near, 3, foot)
    mass(g, p[1], flat(0x4d4640), near, 4, foot, 0x9b978c)
    columns(k, 1, 1, 0x77736b)
    for (let i = 0; i < 4; i++) {
      const f = side(g, p[1], i)
      slats(f, p[1][1]!, p[1][2] + 0.7, 0xa08f7a, 0.8, 0.34, near, i + 81)
      f.plate(0x35302c, f.m, p[1][1]! + 0.4, 0.4, f.length, 0.8)
    }
    const tower = p[2]
    mass(g, tower, { wall: 0x9a9c9c, glass: 0x45606f, floor: 3.25, bay: 1.6, band: [0xb4b6b4, 0.4, 0.18] }, near, 640, foot)
    for (let i = 0; i < 4; i++) {
      const f = side(g, tower, i)
      for (const t of [0.02, 0.56, 0.98]) upright(f, 0x8d8f8f, f.length * t, tower[1]!, tower[2] + 2, 0.7, 1.2, near)
      for (const t of [0.15, 0.4]) stack(f, tower[1]! + 0.3, tower[2] - 3, 3.25, f.length * t, 7.4, 1.8, 0xc3c4c1, 0x7a8c95, near)
      // Pale panels drift from side to side of the open glazing.
      const a = f.length * 0.6,
        b = f.length * 0.95
      for (let j = 0; j < 22; j++) {
        const x = 0.5 + 0.36 * Math.sin(j * 0.9 + i)
        f.plate(white, a + (b - a) * x, tower[1]! + 1.7 + j * 3.25, 0.26, 2.6, 2.7)
        if (j % 2) f.plate(0xb7b1a5, a + (b - a) * (1 - x), tower[1]! + 1.7 + j * 3.25, 0.24, 1.4, 2.7)
      }
    }
    coping(g, tower, 0x9a9c9c, 1.6, near)
    mech(k, 3)
    terrace(k, side(g, tower, SOUTH), tower[2], 26, -9, 10, 5)
    portal(k, side(g, p[0], NORTH), 17, 4, 3.6, 0xa08f7a, '48')
  },
  // The tallest on the street end: silver fins over blue glass.
  [eastId](k) {
    const { g, near, p, foot } = k
    mass(g, p[0], flat(0xa3a7a8), near, 3, foot, 0x9b9d9c)
    for (let i = 0; i < 4; i++) {
      const f = side(g, p[0], i)
      slats(f, 14.4, p[0][2], 0xc0c5c7, 0.9, 0.42, near, i + 5)
      slots(f, 16, p[0][2] - 2, 0.7, 2.2, 0.35, i + 3, 0x3c4246)
      ledge(f, 0x767b7d, 13.8, 1.4, 1, near)
    }
    for (const i of [1, 2]) {
      const tower = p[i]
      mass(g, tower, { wall: sky, glass: 0x35608a, floor: 3.3, bay: 1.5, band: [0x5c81a0, 0.26, 0.1] }, near, 950 + i, foot)
      for (let e = 0; e < 4; e++) {
        const f = side(g, tower, e)
        if (f.length < 10) continue
        const n = Math.round(f.length / 1.9)
        for (let j = 0; j <= n; j++) {
          // Fins thin out where the balconies interrupt them.
          const t = (j / n) * f.length,
            q = Math.abs(t / f.length - 0.5)
          if (q > 0.24 && q < 0.42) continue
          upright(f, 0xd6dde1, t, tower[1]!, tower[2] + (q < 0.24 ? 3.4 : 0.6), 0.55, 0.24, near)
        }
        for (const t of [0.17, 0.83]) stack(f, tower[1]! + 3.3, tower[2] - 8, 3.3, f.length * t, f.length * 0.17, 1.8, 0xe2e5e4, 0x7d97a8, near)
      }
      coping(g, tower, 0xd6dde1, 1.5, near)
    }
    mech(k, 3, 0x9fb0ba)
    terrace(k, side(g, p[0], SOUTH), p[0][2], 17, -6.4, 16, 4.6)
    portal(k, side(g, p[0], NORTH), 16, 4.4, 4, silver, '44')
  },
  [shoreId](k) {
    const { g, near, p, foot } = k
    const ink = 0x47413d
    // Hotel in dark brick with tall paired windows.
    for (const i of [0, 1, 2]) {
      mass(g, p[i], { wall: ink, brick: true, glass: 0x46545d, floor: 3.3, bay: 1.35, inset: [i === 2 ? 6 : 6, 1.6, 1], band: [ink, 0.8, 0.08] }, near, 640 + i * 7, foot)
      for (let e = 0; e < 4; e++) {
        const f = side(g, p[i], e)
        if (f.length < 8) continue
        const n = Math.round(f.length / 4.1)
        for (let j = 0; j <= n; j++) upright(f, ink, 0.6 + ((f.length - 1.2) * j) / n, 17.8, p[i][2], 0.2, 1.2, near)
        ledge(f, 0x6b625a, 18, 0.4, 0.6, near)
      }
      coping(g, p[i], 0x5b534d, 1.4, near)
    }
    mass(g, p[4], { wall: 0x5b534d, floor: 1, band: [ink, 0.1, 0.05] }, near, 3, foot)
    for (const i of [3, 5, 6]) {
      mass(g, p[i], { wall: i === 3 ? ink : cream, glass: smoke, floor: 3.4, bay: 2.2, inset: [4, 1.4, 1], band: [i === 3 ? ink : cream, 1, 0.12] }, near, 30 + i, foot, 0xb3aa9a)
      coping(g, p[i], i === 3 ? ink : cream, 1.1, near)
    }
    terrace(k, side(g, p[3], WEST), p[3][2], 12, -14, 15, 5)
    terrace(k, side(g, p[6], WEST), p[6][2], 14, -4.4, 10, 3.6)
    // The condominium behind is pale stucco with a rounded lake end.
    for (const i of [7, 8]) {
      const tower = p[i]
      mass(g, tower, { wall: 0xd8cdb9, glass: 0x52656d, floor: 3.12, bay: 1.7, inset: [i === 7 ? 6 : 0, 1.4, 0.4], band: [0xd8cdb9, 0.86, 0.14] }, near, 860 + i, foot)
      for (let e = 0; e < tower[0].length; e++) {
        const f = side(g, tower, e)
        upright(f, 0xd8cdb9, 0, foot, tower[2], 0.16, 1.1, near)
        upright(f, 0xd8cdb9, f.length, foot, tower[2], 0.16, 1.1, near)
        if (f.length > 14) for (const t of [0.14, 0.38, 0.62, 0.86]) stack(f, 15, tower[2] - 4, 3.12, f.length * t, 4.2, 1.6, white, 0x6f7d80, near)
        else if (f.length > 5) stack(f, 15, tower[2] - 4, 3.12, f.m, f.length * 0.66, 1.5, white, 0x6f7d80, near)
      }
      coping(g, tower, white, 1.6, near)
    }
    mech(k, 9, 0xd8cdb9)
    portal(k, side(g, p[0], NORTH), 35, 5, 4, 0x7a6a58, '605')
    portal(k, side(g, p[7], 9), 8, 3.4, 3.2, 0xd8cdb9, '603')
  },
  // Eight storeys around an internal garage.
  [camdenId](k) {
    const { g, near, p, foot } = k
    for (const i of [0, 1, 2, 3, 5]) {
      mass(g, p[i], { wall: 0xb3a48d, brick: true, glass: 0x44525a, floor: 3.05, bay: 1.7, inset: [5.2, 1, 0.8], band: [0xb3a48d, 1, 0.1] }, near, 480 + i, foot, 0xb0ada3)
      for (let e = 0; e < 4; e++) {
        const f = side(g, p[i], e)
        if (f.length < 9) continue
        const n = Math.round(f.length / 8.4)
        for (let j = 0; j <= n; j++) upright(f, j % 3 === 1 ? 0x75503f : 0xb3a48d, 1.2 + ((f.length - 2.4) * j) / n, foot, p[i][2] + (j % 3 === 1 ? 0.8 : 0), 0.3, 2.4, near)
        for (let j = 0; j < n; j += 2) stack(f, 17.6, p[i][2] - 2.6, 3.05, ((j + 0.5) * f.length) / n, 4.4, 1.5, cream, 0x5a6062, near)
        ledge(f, 0x8d7f6c, 17, 0.3, 0.7, near)
      }
      coping(g, p[i], cream, 0.9, near)
    }
    g.cap(p[4][0], p[4][2], 0x9a978e)
    roofCars(k, side(g, p[4], WEST), p[4][2], 15)
    portal(k, side(g, p[1], WEST), 20, 4, 3.4, 0x75503f, '91')
  },
  [shopsId](k) {
    const { g, near, p, foot } = k
    for (const i of [0, 1]) {
      mass(g, p[i], { wall: 0x55585a, glass: 0x4a5b64, floor: 3.2, bay: 1.7, inset: [6.6, 0.8, 0.6], band: [0xb7b2a6, 0.6, 0.2] }, near, 370 + i, foot, 0xb0ada3)
      for (let e = 0; e < 4; e++) {
        const f = side(g, p[i], e)
        if (f.length < 9) continue
        for (const t of [0.17, 0.5, 0.83]) stack(f, 18, p[i][2] - 2.6, 3.2, f.length * t, 5, 1.6, 0xb7b2a6, 0x5f6b70, near)
        ledge(f, 0x84695a, 17.3, 0.6, 0.8, near)
      }
      coping(g, p[i], 0xb7b2a6, 0.9, near)
    }
    if (near) lettering(side(g, p[0], WEST), '89', 25, 17.4, 0.7, 0.8, 0xf3e8d2, k.l)
  },
}
// The two hotels share a kit: stucco with punched rooms and a glazed band.
function hotelBar(k: Kit, i: number, s: number) {
  const { g, near, p, foot } = k
  mass(g, p[i], { wall: 0xddd3c0, glass: 0x33404a, floor: 3.15, bay: 1, inset: [4.4, 1.2, 0.8], band: [0xddd3c0, 1.3, 0.12] }, near, s, foot)
  for (let e = 0; e < 4; e++) {
    const f = side(g, p[i], e),
      n = Math.max(2, Math.round(f.length / 3.7))
    for (let j = 0; j <= n; j++) upright(f, 0xddd3c0, 0.9 + ((f.length - 1.8) * j) / n, p[i][1]! + 4.2, p[i][2], 0.16, 1.75, near)
    glazing(f, 0x486173, f.m, p[i][1]! + 0.3, p[i][1]! + 4, 0.1, f.length - 0.8, Math.round(f.length / 1.6), 1, s)
    upright(f, 0x5a5049, f.length * 0.5, p[i][1]! + 4, p[i][2] + 1, 0.4, 2.6, near)
  }
  coping(g, p[i], 0xddd3c0, 1.4, near)
}
function finWall(k: Kit, f: Face, t: number) {
  const [x, , z] = f.at(t, 0, 0.8),
    y = k.ground(x, z)
  f.box(concrete, t, y + 8.6, 0.7, 6.4, 18.6, 0.55)
  if (k.near) for (let h = 1; h < 18; h += 0.62) f.plate(0x98958b, t, y + h, 0.99, 6.4, 0.05)
}
// Columns under an overhanging garage.
export function columns(k: Kit, i: number, inset: number, c = concrete) {
  for (let e = 0; e < 4; e++) {
    const f = side(k.g, k.p[i], e),
      n = Math.max(2, Math.round(f.length / 7.5)),
      top = k.p[i][1]!
    for (let j = e % 2 ? 0 : 1; j <= n - (e % 2 ? 0 : 1); j++)
      f.box(c, inset + ((f.length - 2 * inset) * j) / n, (k.foot + top) / 2, -inset, 0.75, top - k.foot, 0.75)
  }
}
function roofCars(k: Kit, f: Face, y: number, d: number) {
  const paint = [0xb9bdc0, 0x2c3238, 0x6e2a2a, 0x33506e, 0xdad7cf]
  for (let i = 0; i < f.length / 2.8; i++) {
    const t = 1.6 + i * 2.8,
      q = noise(i, d, 6)
    if (k.near) f.plate(white, t - 1.4, y + 0.02, -d, 0.01, 0.01)
    if (q < 0.5 || t > f.length - 1.4) continue
    f.box(paint[Math.floor(q * 50) % 5], t, y + 0.62, -d, 1.8, 0.62, 4.5)
    f.box(0x23282c, t, y + 1.16, -d - 0.2, 1.56, 0.5, 2.3)
  }
}

export function raineyTowerExterior(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  l?: Batch
) {
  if (!isRaineyTower(b.id)) return
  const { foot, plates } = towers[b.id],
    start = g.uv.length
  builders[b.id]({ g, near, l, ground, foot, p: plates })
  rooms(b.id, g, ground, near, false, near ? l : undefined)
  probeWindows(g, start, probe)
}
