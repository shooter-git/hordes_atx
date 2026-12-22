import { avenue } from './avenuePlan'
import { side, storefront, textured, type Ground } from './brazosFacade'
import type { Face } from './frontage'
import type { Batch, V } from './mesh'
import { columns, mech, part, portal, slats, type Kit, type Shop } from './raineyTowers'
import { lettering } from './rioLetters'
import { coping, deckSkin, facade, glazing, mass, noise, planter, stack, upright } from './towerKit'
import {
  alexanId,
  arenaId,
  blocks,
  healthId,
  hospitalId,
  hotelId,
  innovationId,
  isWaterlooBlock,
  learningId,
  symphonyId,
  wallerId,
} from './waterlooBlocksPlan'
import type { Building } from './world'
import { probeWindows } from './windowGrid'

const white = 0xe9e7e0,
  limestone = 0xd2c7b2,
  charcoal = 0x45494d,
  teal = 0x4c7b80,
  sky = 0x456b88,
  black = 0x232528,
  clay = 0x9a5a3c,
  brick = 0x5a5450
const WEST = 0,
  SOUTH = 1,
  EAST = 2,
  NORTH = 3
const shops: Record<string, Shop[]> = {
  [wallerId]: [[0, 4, 0.04, 0.56, 24, 4, 0, black, 1.6]],
  [alexanId]: [
    [0, SOUTH, 0.1, 0.9, 26.4, 11, 1, black, 1.6],
    [0, WEST, 0.1, 0.9, 27, 8, 0, black, 1.6],
  ],
  [symphonyId]: [[0, WEST, 0.08, 0.92, 23, 6, 1, charcoal, 1.6]],
  [hotelId]: [[4, NORTH, 0.1, 0.9, 25.6, 6, 3, limestone, 1.6]],
}
function rooms(id: string, g: Batch, ground: Ground, near: boolean, inside: boolean, l?: Batch) {
  const row = storefront(near, inside, l)
  for (const [i, edge, a, b, top, n, kind, trim, hood] of shops[id] ?? []) {
    const f = side(g, blocks[id].plates[i], edge),
      s = part(f, a * f.length, b * f.length, 0.05)
    let base = -99
    for (const t of [0, 0.5, 1]) {
      const [x, , z] = s.at(t * s.length, 0, 1)
      base = Math.max(base, ground(x, z))
    }
    row(s, Math.min(base + 0.16, top - 2.4), top, n, kind, trim, hood)
  }
}
export function waterlooBlockDisplays(b: Building, g: Batch, ground: Ground) {
  if (isWaterlooBlock(b.id)) rooms(b.id, g, ground, true, true)
}
// Coursed panels in several shades, the hospital's most recognisable skin.
function patchwork(f: Face, lo: number, hi: number, a: number, b: number, cs: number[], w: number, h: number, near: boolean, seed: number, d = 0.03) {
  const across = Math.max(1, Math.round((b - a) / (near ? w : w * 2.5))),
    up = Math.max(1, Math.round((hi - lo) / (near ? h : h * 2)))
  for (let j = 0; j < up; j++)
    for (let i = 0; i < across; i++) {
      const c = cs[Math.floor(noise(i, j, seed) * cs.length)]
      f.plate(c, a + ((i + 0.5) * (b - a)) / across, lo + ((j + 0.5) * (hi - lo)) / up, d, (b - a) / across, (hi - lo) / up)
    }
}
function pairs(f: Face, lo: number, floors: number, rise: number, a: number, b: number, pitch: number, near: boolean, seed: number) {
  const n = Math.floor((b - a) / pitch)
  for (let j = 0; j < floors; j++)
    for (let i = 0; i < n; i++)
      for (const s of [-0.85, 0.85]) {
        const t = a + ((i + 0.5) * (b - a)) / n + s,
          y = lo + (j + 0.52) * rise
        if (near) f.plate(charcoal, t, y, 0.06, 1.42, 2.4)
        glazing(f, teal, t, y - 1.1, y + 1.1, 0.09, 1.25, 1, 1, seed + i * 7 + j * 131 + (s > 0 ? 3 : 0))
      }
}
const builders: Record<string, (k: Kit) => void> = {
  [hospitalId](k) {
    const { g, near, p, foot } = k,
      grey = [0xe4e2dc, 0xcfcdc8, 0xb9b8b4, 0xdad8d2],
      blues = [0x2f4a86, 0x23315a, 0x4d6fa8, 0x1f2438, 0xa89a86]
    // Entrance wing in glass and dark panels over a deep porch.
    mass(g, p[0], { wall: 0x6e7479, glass: teal, floor: 4.4, bay: 1.8, inset: [1, 1.6, 0.4], band: [0xb4b4ae, 0.7, 0.18] }, near, 311, foot, 0xbab8b0)
    const south = side(g, p[0], SOUTH)
    textured(south, limestone, 8, foot, p[0][2] + 1.6, 0.5, 5)
    textured(south, limestone, south.length - 4, foot, p[0][2], 0.4, 5)
    const [x, , z] = south.at(46, 0, 6),
      y = k.ground(x, z)
    south.box(0x565b5f, 46, y + 6.2, 5, 46, 0.6, 10)
    if (near) for (let t = 25; t < 69; t += 1.1) south.plate(0x8a5f3f, t, y + 5.88, 9.9, 0.9, 0.05)
    for (const t of [26, 36, 46, 56, 66]) south.box(limestone, t, y + 3, 9, 1.1, 6, 1.1)
    portal(k, south, 46, 7, 3.4, 0x6e7479)
    // Beds: coursed panels, a glazed top storey and glazed south end.
    const beds = p[2]
    for (const e of [WEST, EAST, NORTH, SOUTH]) {
      const f = side(g, beds, e),
        lo = e === EAST ? 39.1 : foot
      f.plate(grey[1], f.m, (lo + beds[2]) / 2, 0, f.length, beds[2] - lo)
      if (e % 2) {
        glazing(f, teal, f.m, 40.4, 59.6, 0.06, f.length - 0.6, Math.round(f.length / 1.8), 5, 30 + e * 90)
        for (let j = 0; j <= 5; j++) f.plate(0xb4b4ae, f.m, 40.4 + j * 3.84, 0.12, f.length, 0.5)
        continue
      }
      const glassAt = e === EAST ? [0, 21] : [f.length - 21, f.length]
      const [a, b] = e === EAST ? [21, f.length - 1] : [1, f.length - 21]
      patchwork(f, lo + (e === EAST ? 1.4 : 3), 55.6, a, b, grey, 2.6, 0.72, near, e + 5)
      pairs(f, 40.8, 4, 3.75, a + 2, b - 2, 7, near, 400 + e * 60)
      if (e === WEST) pairs(f, 25.8, 4, 3.75, a + 2, b - 2, 7, near, 800)
      glazing(f, teal, (glassAt[0] + glassAt[1]) / 2, 40.4, 59.8, 0.1, 21, 12, 5, 640 + e)
      for (let j = 0; j <= 5; j++) f.plate(0xb4b4ae, (glassAt[0] + glassAt[1]) / 2, 40.4 + j * 3.88, 0.14, 21, 0.5)
      glazing(f, teal, (a + b) / 2, 56.1, 59.8, 0.1, b - a, Math.round((b - a) / 1.8), 1, 690 + e)
      f.plate(0x565b5f, f.m, 60.2, 0.2, f.length, 1)
    }
    g.cap(beds[0], beds[2], 0xbab8b0)
    // Louvred screen carrying the name towards Red River.
    for (let e = 0; e < 4; e++) {
      const f = side(g, p[6], e)
      f.plate(0x4f555a, f.m, 62.9, 0, f.length, 4.6)
      if (near) for (let h = 61; h < 65; h += 0.42) f.plate(0x33383c, f.m, h, 0.03, f.length, 0.14)
      if (e % 2 === 0) lettering(f, 'MEDICAL CENTER', f.length * (e ? 0.36 : 0.6), 63.1, 0.16, 1.5, white, k.l)
    }
    g.cap(p[6][0], 65.2, 0x8d8f8e)
    // Stair and lift towers in limestone with a glazed slot.
    for (const i of [3, 8]) {
      mass(g, p[i], { wall: limestone, floor: 300 }, near, i, foot)
      for (let e = 0; e < 4; e++) {
        const f = side(g, p[i], e)
        glazing(f, teal, f.m, 26, p[i][2] - 1.4, 0.12, Math.min(3, f.length * 0.3), 2, 5, 60 + e * 20)
        if (near) for (let h = 22; h < p[i][2]; h += 1.2) f.plate(0xb3a994, f.m, h, 0.02, f.length, 0.03)
      }
    }
    for (const i of [4, 5]) {
      const f = side(g, p[i], EAST)
      mass(g, p[i], { wall: 0x7a7e80, floor: 300 }, near, i, foot, 0xbab8b0)
      // Blue panels between concrete columns above the ambulance level.
      patchwork(f, 32.6, 37.2, 0.4, f.length - 0.4, blues, 2.4, 0.55, near, i)
      glazing(f, teal, f.m, 28.6, 32.2, 0.05, f.length - 1, Math.round(f.length / 1.6), 1, 200 + i * 10)
      for (let t = 0.6; t < f.length; t += 8.6) upright(f, limestone, t, foot, 37.4, 0.7, 1, near)
      f.box(0x5f6569, f.m, 38.3, 0.6, f.length + 0.4, 1.7, 1.4)
    }
    mech(k, 1, 0x73797c)
    // Glazed bridge over the street.
    const link = p[7]
    mass(g, link, { wall: teal, glass: teal, floor: 5.4, bay: 2.1, band: [0x565b5f, 0.6, 0.12] }, near, 77, foot)
    const f = side(g, link, WEST)
    for (const t of [5, f.length - 5]) f.box(limestone, t, (foot + 29.2) / 2, -2.2, 1.2, 29.2 - foot, 1.2)
    coping(g, p[0], 0x6e7479, 1.2, near)
    coping(g, beds, 0x565b5f, 1, near)
  },
  // Dark masonry laboratories with orange shutters, and a glass prow.
  [healthId](k) {
    const { g, near, p, foot } = k
    for (const i of [0, 1, 2, 3, 5]) {
      const top = p[i][2]
      mass(g, p[i], { wall: brick, brick: true, floor: 300 }, near, i, foot, 0xaaa8a0)
      for (let e = 0; e < 4; e++) {
        const f = side(g, p[i], e)
        if (f.length < 8 || (i === 0 && e === WEST) || (i === 2 && e === SOUTH)) continue
        const floors = Math.floor((top - 25) / 4.7)
        for (let j = 0; j < floors; j++) {
          const y = top - 2.4 - (j + 0.5) * 4.7
          glazing(f, 0x3d4f59, f.m, y - 1.4, y + 1.4, 0.05, f.length - 3, Math.round((f.length - 3) / 1.6), 1, 100 * i + 20 * e + j)
          // Folding shutters stand at different angles along the row.
          const n = Math.round((f.length - 3) / (near ? 1.15 : 3))
          for (let q = 0; q < n; q++) {
            const s = noise(q, j, i + e)
            if (s < 0.34) continue
            const t = 1.5 + ((q + 0.5) * (f.length - 3)) / n,
              c = [0xb4532a, 0x9c4526, 0xc6652f][q % 3]
            f.plate(e === EAST || e === SOUTH ? c : brick, t, y, 0.32, near ? 0.62 : 1.7, 3)
          }
        }
      }
      coping(g, p[i], 0x4a4643, 0.9, near)
    }
    for (const i of [4, 6]) {
      mass(g, p[i], { wall: limestone, glass: 0x3d4f59, floor: 4.6, bay: 1.8, inset: [5, 1.4, 1], band: [limestone, 1.6, 0.12] }, near, 50 + i, foot, 0xaaa8a0)
      coping(g, p[i], limestone, 1, near)
    }
    // Garage behind pale perforated panels.
    mass(g, p[7], { ...deckSkin(0xc9c0ad, 3.3) }, near, 9, foot, 0xa9a69c)
    for (let e = 0; e < 4; e++) {
      const f = side(g, p[7], e)
      slats(f, 22, p[7][2] + 0.7, e % 2 ? 0xc9c0ad : 0xb7a68c, 1.3, 0.55, near, e + 3)
    }
    for (const i of [8, 9]) {
      mass(g, p[i], { wall: sky, glass: 0x517a94, floor: 4.6, bay: 1.7, band: [0x8ea5b1, 0.3, 0.12], scatter: i === 8 ? [clay, 0.7, 0.4, 1] : undefined }, near, 520 + i, foot, 0xbab8b0)
      coping(g, p[i], 0x6e7a80, 0.9, near)
    }
    mass(g, p[10], { wall: 0x9a7a62, glass: 0x415965, floor: 4.6, bay: 1.7, inset: [0.4, 0.6, 0.4], band: [0x6e7a80, 0.4, 0.1], pier: [limestone, 0.9, 0.3, 7] }, near, 590, foot)
    const prow = p[9]
    for (const [i] of prow[0].entries()) {
      const f = side(g, prow, i)
      if (f.length < 12) continue
      for (let t = 5; t < f.length - 2; t += 9) f.box(limestone, t, (foot + 29.4) / 2, -1.4, 0.9, 29.4 - foot, 0.9)
    }
    portal(k, side(g, p[8], EAST), 16, 4, 3.4, limestone, '1601')
  },
  [learningId](k) {
    const { g, near, p, foot } = k
    for (const i of [0, 1, 2]) {
      mass(g, p[i], { wall: limestone, glass: 0x49636e, floor: 4.5, bay: 1.7, inset: [4.8, 1.3, 1.6], band: [limestone, 1.5, 0.12] }, near, 700 + i, foot, 0xbab8b0)
      for (let e = 0; e < 4; e++) {
        const f = side(g, p[i], e)
        if (f.length < 9) continue
        const n = Math.round(f.length / 6)
        for (let j = 0; j <= n; j++) upright(f, j % 4 === 2 ? clay : limestone, 1 + ((f.length - 2) * j) / n, foot, p[i][2], 0.3, 1.7, near)
      }
      coping(g, p[i], 0x8b8d8a, 1, near)
    }
    const f = side(g, p[2], SOUTH)
    glazing(f, sky, f.length - 11, 32, 52, 0.7, 17, 10, 5, 80)
    for (let y = 32; y <= 52; y += 4) f.plate(white, f.length - 11, y, 0.76, 17.4, 0.3)
    portal(k, side(g, p[2], WEST), 5, 3.6, 3.2, charcoal, '1501')
  },
  // Office tower that leans out over the park, ringed with white sunshades.
  [innovationId](k) {
    const { g, near, p, foot } = k
    mass(g, p[0], deckSkin(0xb9bdbd, 3.2), near, 5, foot, 0x9aa08c)
    for (let e = 0; e < p[0][0].length; e++) {
      const f = side(g, p[0], e)
      slats(f, 26.4, 45.8, 0xc9cccb, 0.85, 0.3, near, e + 7)
      f.plate(white, f.m, 25.9, 0.4, f.length, 0.9)
      glazing(f, 0x4d6d7f, f.m, foot + 2, 25.4, 0.22, f.length - 0.8, Math.round(f.length / 2), 2, 60 + e * 30)
      if (near && f.length > 14) planter(f, f.m, 45.6, -0.9, f.length - 3, 0xb9bdbd, near, e)
    }
    mass(g, p[1], { wall: sky, glass: 0x5b7f97, floor: 3.93, bay: 1.7 }, near, 830, foot, 0xbab8b0)
    for (let e = 0; e < p[1][0].length; e++) {
      const f = side(g, p[1], e)
      for (let j = 0; j <= 14; j++) {
        const y = p[1][1]! + j * 3.93
        // Shades deepen towards the middle floors, giving the curved outline.
        const d = 0.35 + 1.5 * Math.sin((Math.PI * j) / 14)
        if (near) f.box(white, f.m, y, d / 2, f.length + d, 0.22, d)
        else f.plate(white, f.m, y, d, f.length + d, 0.45)
        if (near) f.plate(0x9fb0b8, f.m, y + 1.05, 0.12, f.length, 0.07)
      }
    }
    coping(g, p[1], white, 2, near)
    mech(k, 2, 0xc9cccb)
    portal(k, side(g, p[0], 5), 34, 6, 3.6, white, '1300')
  },
  // Deep blue glass tower on a pale garage, stepped at the top.
  [wallerId](k) {
    const { g, near, p, foot } = k,
      deep = 0x2f5074
    mass(g, p[0], deckSkin(0x9ba0a2, 3.1), near, 5, foot, 0x9aa08c)
    for (let e = 0; e < p[0][0].length; e++) slats(side(g, p[0], e), 26.6, 38.8, 0x7f888d, 1, 0.42, near, e + 71)
    mass(g, p[1], { wall: deep, glass: deep, floor: 3.22, bay: 1.5, band: [0x46688a, 0.24, 0.1] }, near, 1010, foot)
    for (let e = 0; e < p[1][0].length; e++) {
      const f = side(g, p[1], e)
      if (f.length < 12) {
        upright(f, 0x1f3044, f.m, p[1][1]!, p[1][2] + 3, 0.3, 1.4, near)
        continue
      }
      for (const t of [0.12, 0.88]) stack(f, p[1][1]! + 0.3, p[1][2] - 3, 3.22, f.length * t, Math.min(6, f.length * 0.18), 1.6, 0x6e7f8d, 0x40607f, near)
      const n = Math.round(f.length / 5.6)
      for (let j = 1; j < n; j++) upright(f, 0x1f3044, (j * f.length) / n, p[1][1]!, p[1][2] + (j % 3 ? 0 : 4), 0.28, 0.34, near)
    }
    coping(g, p[1], 0x40607f, 2.4, near)
    mass(g, p[2], { wall: deep, glass: deep, floor: 5, bay: 2, band: [0x46688a, 0.4, 0.2] }, near, 40, foot)
    portal(k, side(g, p[0], 4), 27, 4, 3.6, charcoal, '1100')
  },
  [alexanId](k) {
    const { g, near, p, foot } = k,
      tan = 0xb39a83
    mass(g, p[0], { wall: 0x8b8278, floor: 300, brick: true }, near, 4, foot, 0x9aa08c)
    for (let e = 0; e < 4; e++) facade(side(g, p[0], e), 27.6, 40.6, deckSkin(0x8b8278, 3.2), near, e)
    for (const i of [1, 2]) {
      const t = p[i]
      mass(g, t, { wall: tan, glass: 0x43586a, floor: 3.2, bay: 1.6, inset: [0, 1.4, 0.6], band: [tan, 0.8, 0.14] }, near, 1200 + i, foot)
      for (let e = 0; e < 4; e++) {
        const f = side(g, t, e)
        // Masonry frame with a blue glazed slot rising past the parapet.
        for (const q of [0.02, 0.24, 0.76, 0.98]) upright(f, tan, f.length * q, t[1]!, t[2], 0.4, 1.5, near)
        glazing(f, 0x3c6288, f.length * 0.62, t[1]! + 0.5, t[2] + 1.6, 0.5, f.length * 0.2, 5, 26, 1300 + e * 30)
        stack(f, t[1]! + 0.3, t[2] - 3, 3.2, f.length * 0.36, f.length * 0.17, 1.6, 0xd2c9bb, 0x6f7f88, near)
      }
      coping(g, t, 0x8d7a68, 1.5, near)
    }
    mech(k, 3, 0x8d7a68)
    portal(k, side(g, p[0], SOUTH), 60, 4, 3.4, tan, '700')
  },
  [symphonyId](k) {
    const { g, near, p, foot } = k
    mass(g, p[0], { wall: 0x7f8284, glass: 0x3c5262, floor: 5, bay: 2, inset: [1, 0.8, 0.6], band: [0x7f8284, 0.6, 0.2] }, near, 5, foot, 0xa9a69c)
    columns(k, 1, 1, 0xb9b6ac)
    mass(g, p[1], { wall: sky, glass: 0x40698f, floor: 4.4, bay: 1.6, band: [0x87a3b8, 0.32, 0.14], pier: [0x2c4a66, 0.2, 0.3, 3.2] }, near, 1400, foot, 0xbab8b0)
    for (let e = 0; e < 4; e++) {
      const f = side(g, p[1], e)
      // Two-storey loggia cut into the upper corner.
      f.plate(0x1c2b38, f.length * 0.82, 46.6, 0.36, f.length * 0.26, 8)
      f.box(white, f.length * 0.82, 42.6, 0.6, f.length * 0.27, 0.3, 1.2)
      for (const q of [0.7, 0.78, 0.86, 0.94]) upright(f, white, f.length * q, 42.6, 51, 0.5, 0.3, near)
      if (near) planter(f, f.length * 0.82, 43, 0.5, f.length * 0.24, 0x6f7f88, near, e)
    }
    coping(g, p[1], 0x87a3b8, 1.6, near)
    mech(k, 2)
  },
  // Pale pink concrete hotel stepping down towards the creek.
  [hotelId](k) {
    const { g, near, p, foot } = k,
      rose = 0xcfb7a3
    for (const i of [0, 1, 2, 3]) {
      mass(g, p[i], { wall: rose, glass: 0x3f4b52, floor: 3.2, bay: 1.3, inset: [5, 1.6, 0.8], band: [rose, 1.5, 0.12] }, near, 1500 + i, foot, 0xb8b3a7)
      for (let e = 0; e < 4; e++) {
        const f = side(g, p[i], e),
          n = Math.max(1, Math.round(f.length / 4))
        for (let j = 0; j <= n; j++) upright(f, rose, 0.7 + ((f.length - 1.4) * j) / n, foot, p[i][2], 0.26, 1.3, near)
      }
      coping(g, p[i], 0xb79c88, 1.3, near)
    }
    for (const i of [4, 5, 6, 7]) {
      mass(g, p[i], i === 7 ? deckSkin(0xc4ae9b, 3.2) : { wall: rose, glass: 0x3f4b52, floor: 4, bay: 2, inset: [3, 1.2, 1], band: [rose, 1.1, 0.1] }, near, 30 + i, foot, 0xb0aa9d)
      coping(g, p[i], 0xb79c88, 1, near)
    }
    mech(k, 8, rose)
    const f = side(g, p[4], NORTH)
    portal(k, f, 22, 5, 3.4, rose, '701')
  },
}
// The arena's oval is now stripped ground behind construction fencing.
function cleared(g: Batch, ground: Ground, near: boolean) {
  const at = (a: number, r: number, lift: number): V => {
    const [x, z] = avenue(640 + r * 62 * Math.cos(a), -464.5 + r * 62 * Math.sin(a))
    return [x, ground(x, z) + lift, z]
  }
  const n = near ? 48 : 20,
    rings = near ? 10 : 3
  for (let j = 0; j < rings; j++)
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n,
        b = ((i + 1) * 2 * Math.PI) / n,
        r = j / rings,
        R = (j + 1) / rings
      const q = [at(a, r, 0.08), at(a, R, 0.08), at(b, R, 0.08), at(b, r, 0.08)] as [V, V, V, V]
      g.quad(...q, noise(i, j, 4) > 0.72 ? 0x95866b : 0x9a896e)
      g.uv.splice(-8, 8, ...q.flatMap(([x, , z]) => [22300 + (x % 400), z]))
    }
  if (!near) return
  for (let i = 0; i < 128; i++) {
    const a = at((i * 2 * Math.PI) / 128, 1.03, 0),
      b = at(((i + 1) * 2 * Math.PI) / 128, 1.03, 0)
    // Leave the old Red River gate open.
    if (i > 60 && i < 65) continue
    g.box(0x868b8c, a[0], a[1] + 1, a[2], 0.05, 2.1, 0.05)
    g.quad([a[0], a[1] + 0.1, a[2]], [b[0], b[1] + 0.1, b[2]], [b[0], b[1] + 1.95, b[2]], [a[0], a[1] + 1.95, a[2]], 0x4e5f4f)
    g.quad([a[0], a[1] + 1.95, a[2]], [b[0], b[1] + 1.95, b[2]], [b[0], b[1] + 2, b[2]], [a[0], a[1] + 2, a[2]], 0x9da1a1)
  }
  for (let i = 0; i < 26; i++) {
    const [x, y, z] = at(noise(i, 1, 1) * 6.28, 0.3 + 0.6 * noise(i, 2, 1), 0),
      s = 0.5 + 1.6 * noise(i, 3, 1)
    g.oval(i % 3 ? 0x8a8375 : 0x776851, x, y, z, s, s * 0.45, s * 0.8, 0, i, 0, true)
  }
}
export function waterlooBlockExterior(b: Building, g: Batch, ground: Ground, near: boolean, probe = 0.5, l?: Batch) {
  if (!isWaterlooBlock(b.id)) return
  if (b.id === arenaId) return cleared(g, ground, near)
  const start = g.uv.length,
    { foot, plates } = blocks[b.id]
  builders[b.id]({ g, near, l: near ? l : undefined, ground, foot, p: plates })
  rooms(b.id, g, ground, near, false, near ? l : undefined)
  probeWindows(g, start, probe)
}
