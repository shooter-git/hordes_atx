import { lamp, side, type Ground } from './brazosFacade'
import type { Face } from './frontage'
import type { Batch, V } from './mesh'
import { darker, festoon, gable, sash } from './raineyRow'
import {
  barbecueId,
  cornerId,
  creamId,
  garageId,
  isVenue,
  patternId,
  pizzaId,
  seventhId,
  shedId,
  shelterId,
  venues,
  yardId,
} from './redRiverPlan'
import { lettering } from './rioLetters'
import { display } from './shopGlass'
import { coping, glazing, mass, noise } from './towerKit'
import type { Building } from './world'
import { probeWindows } from './windowGrid'

const WEST = 0,
  SOUTH = 1,
  EAST = 2,
  NORTH = 3
const cream = 0xdccfae,
  black = 0x25262a,
  red = 0xa5302a,
  white = 0xebe7db,
  timber = 0x8a6242,
  grey = 0x5d5f66,
  tar = 0x77756f
export type Kit = { g: Batch; near: boolean; l?: Batch; ground: Ground; foot: number; p: (typeof venues)[string]['plates'] }

// Highest pavement across a stretch of wall, so that no sill is buried.
function level(k: Kit, f: Face, a = 0, b = f.length) {
  let y = -99
  for (const t of [a, (a + b) / 2, b]) {
    const [x, , z] = f.at(t, 0, 1.2)
    y = Math.max(y, k.ground(x, z))
  }
  return y
}
function hall(k: Kit, i: number, wall: number, brick: boolean, cap = wall, rim = 0.4) {
  mass(k.g, k.p[i], { wall, brick, floor: 300 }, k.near, i, k.foot, tar)
  if (rim) coping(k.g, k.p[i], cap, rim, k.near)
}
// Raised parapet drawn as a run of trapezia between [t, height] points.
export function crown(f: Face, c: number, y: number, pts: [number, number][], d = 0.04, back = -0.35) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, h] = pts[i],
      [b, H] = pts[i + 1]
    if (b - a < 0.01) continue
    f.g.quad(f.at(a, y, d), f.at(b, y, d), f.at(b, y + H, d), f.at(a, y + h, d), c)
    f.g.quad(f.at(b, y, back), f.at(a, y, back), f.at(a, y + h, back), f.at(b, y + H, back), darker(c, 0.85))
    f.g.quad(f.at(a, y + h, d), f.at(b, y + H, d), f.at(b, y + H, back), f.at(a, y + h, back), darker(c, 0.95))
  }
}
function door(k: Kit, f: Face, c: number, trim: number, t: number, y: number, w = 1.05) {
  f.plate(trim, t, y + 1.12, 0.05, w + 0.26, 2.34)
  f.plate(c, t, y + 1.07, 0.07, w, 2.14)
  if (!k.near) return
  f.plate(0x35444b, t, y + 1.58, 0.085, w * 0.62, 0.8)
  f.box(0xb0a27c, t + w * 0.36, y + 1.02, 0.11, 0.05, 0.2, 0.06)
  f.box(0x9a978f, t, y - 0.12, 0.35, w + 0.6, 0.24, 0.7)
}
function sign(k: Kit, f: Face, word: string, t: number, y: number, size: number, back: number | null, ink: number, d = 0.1) {
  if (back !== null) f.box(back, t, y, d, word.length * size * 1.02 + 0.5, size * 1.8, 0.12)
  lettering(f, word, t, y, d + 0.07, size, ink, k.near ? k.l : undefined)
}
// Blade sign with its letters stacked, readable from both directions.
export function blade(k: Kit, f: Face, word: string, t: number, top: number, size: number, back: number, ink: number) {
  const h = word.length * size * 1.18 + 0.4,
    d = 0.95
  f.box(back, t, top - h / 2, d, 0.22, h, 1)
  if (!k.near) return
  for (const y of [top - 0.3, top - h + 0.3]) f.box(0x3a3a3a, t, y, 0.25, 0.07, 0.07, 0.6)
  // Side faces, one per walking direction.
  const { g } = k,
    along: V = [f.at(1, 0, 0)[0] - f.at(0, 0, 0)[0], 0, f.at(1, 0, 0)[2] - f.at(0, 0, 0)[2]],
    out: V = [f.at(0, 0, 1)[0] - f.at(0, 0, 0)[0], 0, f.at(0, 0, 1)[2] - f.at(0, 0, 0)[2]]
  for (const s of [-1, 1]) {
    const o = f.at(t + s * 0.13, 0, d)
    const face = {
      ...f,
      g,
      length: 1,
      m: 0,
      at: (a: number, y: number, e: number): V => [o[0] + out[0] * a * -s + along[0] * e * s, y, o[2] + out[2] * a * -s + along[2] * e * s],
    } as Face
    for (let i = 0; i < word.length; i++) {
      const y = top - 0.2 - size * (0.5 + i * 1.18)
      lettering(face, word[i], 0, y, 0.01, size, ink, k.l)
    }
  }
}
// Show bills, some half torn away.
export function bills(k: Kit, f: Face, a: number, b: number, y: number, seed: number) {
  if (!k.near) return
  const inks = [0xd7b23f, 0xc4493a, 0x3f7f86, 0xe5dfcf, 0x7a4d86, 0x4d8a55]
  for (let t = a, i = 0; t < b; t += 0.52, i++)
    for (const r of [0, 1]) {
      const n = noise(i, r, seed)
      if (n > 0.8) continue
      const c = inks[Math.floor(n * 7.4) % 6]
      f.plate(c, t + n * 0.06, y + 1.15 + r * 0.72, 0.09 + n * 0.01, 0.42, 0.62)
      f.plate(darker(c, 0.45), t + n * 0.06, y + 1.28 + r * 0.72, 0.104, 0.3, 0.1)
      f.plate(darker(c, 0.7), t + n * 0.06, y + 1.05 + r * 0.72, 0.104, 0.26, 0.2)
    }
}
function shopWindow(k: Kit, f: Face, trim: number, t: number, lo: number, w: number, h: number, seed: number, cols = 3, rows = 2) {
  f.plate(trim, t, lo + h / 2, 0.05, w + 0.24, h + 0.24)
  glazing(f, 0x33434c, t, lo, lo + h, 0.07, w, cols, 1, seed)
  if (!k.near) return
  for (let i = 1; i < cols; i++) f.plate(trim, t - w / 2 + (w * i) / cols, lo + h / 2, 0.09, 0.07, h)
  for (let i = 1; i < rows; i++) f.plate(trim, t, lo + (h * i) / rows, 0.09, w, 0.07)
  f.box(trim, t, lo - 0.14, 0.12, w + 0.36, 0.08, 0.2)
}
export function awning(k: Kit, f: Face, c: number, a: number, b: number, y: number, deep: number, posts = false) {
  f.g.quad(f.at(a, y, deep), f.at(b, y, deep), f.at(b, y + 0.55, 0), f.at(a, y + 0.55, 0), c)
  f.g.quad(f.at(a, y - 0.08, deep), f.at(b, y - 0.08, deep), f.at(b, y + 0.47, 0), f.at(a, y + 0.47, 0), darker(c, 0.55))
  f.plate(darker(c, 0.8), (a + b) / 2, y - 0.04, deep + 0.01, b - a, 0.14)
  if (!k.near) return
  for (let t = a + 0.8; t < b; t += 1.6) lamp(f, k.l, t, y - 0.1, deep + 0.03, 0.5)
  for (let t = a; t <= b; t += 0.6)
    f.g.quad(f.at(t - 0.02, y + 0.03, deep), f.at(t + 0.02, y + 0.03, deep), f.at(t + 0.02, y + 0.58, 0), f.at(t - 0.02, y + 0.58, 0), darker(c, 0.82))
  if (!posts) for (let t = a + 0.3; t < b; t += 2.4) f.box(0x34373a, t, y + 0.85, deep / 2, 0.04, 0.04, Math.hypot(deep, 1.1), 0, 0.75)
}
const builders: Record<string, (k: Kit) => void> = {
  // Rubble barbecue hall with a waving parapet behind a timber porch.
  [barbecueId](k) {
    const { g, near, p, foot } = k,
      stone = [0x9a8468, 0x7d6a56, 0xb39f82, 0x6d5f52, 0x8c7a66, 0xa58f77]
    mass(g, p[0], { wall: 0x8a7760, floor: 300 }, near, 1, foot, tar)
    for (const e of [WEST, SOUTH, NORTH]) {
      const f = side(g, p[0], e),
        lo = e === WEST ? 15 : 12,
        w = near ? 0.4 : 1.6,
        h = near ? 0.3 : 1.2
      if (e !== WEST && !near) continue
      // Irregular field stones laid over dark mortar.
      f.plate(0x4d463e, f.m, (lo + 19.6) / 2, 0.02, f.length, 19.6 - lo)
      for (let y = lo, r = 0; y < 19.6; y += h, r++)
        for (let t = -((r * 0.37) % 1) * w; t < f.length; t += w) {
          // Corners wander, so that no two stones share a shape or a course.
          const j = (i: number, k: number) => (near ? 0.17 : 0) * (noise(t * 3 + i, r, k) - 0.5),
            a = Math.max(0, t),
            b = Math.min(f.length, t + w)
          if (b - a < 0.14) continue
          g.quad(
            f.at(Math.max(0, a + j(0, 1)), y + j(0, 2), 0.035),
            f.at(Math.min(f.length, b - 0.05 + j(1, 1)), y + j(1, 2), 0.04),
            f.at(Math.min(f.length, b - 0.05 + j(2, 1)), Math.min(19.6, y + h - 0.04 + j(2, 2)), 0.045),
            f.at(Math.max(0, a + j(3, 1)), Math.min(19.6, y + h - 0.04 + j(3, 2)), 0.04),
            stone[Math.floor(noise(t * 5, r, e) * 6)]
          )
        }
    }
    const f = side(g, p[0], WEST),
      y = level(k, f)
    const wave: [number, number][] = []
    for (let i = 0; i <= 40; i++) {
      const t = (i / 40) * f.length,
        q = (t / f.length) * 3
      wave.push([t, 0.35 + 0.85 * Math.abs(Math.sin(q * Math.PI)) ** 0.7])
    }
    crown(f, 0x897660, 19.6, wave)
    if (near)
      for (let i = 0; i < 190; i++) {
        const t = noise(i, 1, 5) * (f.length - 0.5) + 0.25,
          q = Math.floor((t / f.length) * 40),
          top = wave[q][1] - 0.3
        f.plate(stone[i % 6], t, 19.65 + noise(i, 2, 5) * Math.max(0, top), 0.06, 0.2 + 0.25 * noise(i, 3, 5), 0.2 + 0.1 * noise(i, 4, 5))
      }
    // Porch: peeled cedar posts under corrugated metal.
    const eave = y + 2.75
    g.quad(f.at(-0.4, eave, 3.5), f.at(f.length + 0.4, eave, 3.5), f.at(f.length + 0.4, eave + 0.8, 0.05), f.at(-0.4, eave + 0.8, 0.05), 0xa9aba8)
    g.quad(f.at(-0.4, eave - 0.07, 3.5), f.at(f.length + 0.4, eave - 0.07, 3.5), f.at(f.length + 0.4, eave + 0.73, 0.05), f.at(-0.4, eave + 0.73, 0.05), 0x5b4a3b)
    f.box(0x6d5641, f.m, eave - 0.16, 3.2, f.length + 0.6, 0.24, 0.2)
    for (let t = 0.3, i = 0; t < f.length; t += 2.8, i++) f.box(0x6b5643, t, y + 1.3, 3.2 + 0.06 * noise(i, 1, 1), 0.19, 2.75, 0.19, 0, 0.03 * (noise(i, 2, 2) - 0.5))
    if (near) for (let t = 0; t < f.length; t += 0.3) g.quad(f.at(t, eave + 0.02, 3.5), f.at(t + 0.05, eave + 0.02, 3.5), f.at(t + 0.05, eave + 0.82, 0.05), f.at(t, eave + 0.82, 0.05), 0x858886)
    for (const t of [3, 9.2, 15.6]) shopWindow(k, f, 0x2d2723, t, y + 0.85, 2.1, 1.5, 40 + t, 3, 2)
    for (const t of [6, 12.4]) door(k, f, 0x3b2a20, 0x2d2723, t, y)
    blade(k, f, 'BARBECUE', f.length - 1, 23.2, 0.52, 0x8e2b27, white)
    if (!near) return
    // Painted stock tanks with yuccas.
    for (const t of [1.5, 7.6, 18.4]) {
      const [x, , z] = f.at(t, 0, 2.5),
        q = k.ground(x, z)
      g.cyl(0x8f9a9c, x, q + 0.28, z, 0.6, 0.76)
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4,
          r = 0.5 + 0.25 * noise(i, 3, t)
        const m: V = [x + 0.05 * Math.cos(a), q + 0.6, z + 0.05 * Math.sin(a)],
          e: V = [x + r * Math.cos(a), q + 1.05 + 0.45 * noise(i, 4, t), z + r * Math.sin(a)]
        g.quad([m[0] - 0.05 * Math.sin(a), m[1], m[2] + 0.05 * Math.cos(a)], [m[0] + 0.05 * Math.sin(a), m[1], m[2] - 0.05 * Math.cos(a)], e, e, i % 3 ? 0x6b7d4b : 0x839257)
      }
    }
    festoon(k, f.at(0, eave - 0.1, 3.3), f.at(f.length, eave - 0.1, 3.3), 0.1, 0.7)
    sign(k, f, 'NO SHOW TONIGHT', 9.2, y + 2.05, 0.13, white, 0x8e2b27, 0.16)
  },
  // Two-storey cream-painted brick corner with one tall red word down the side.
  [cornerId](k) {
    const { g, near, p } = k
    hall(k, 0, cream, true, 0xc9bb98, 0.35)
    hall(k, 1, 0x4a3b33, true, black, 0.4)
    hall(k, 2, 0x4a3b33, true, black, 0.4)
    const east = side(g, p[0], EAST),
      north = side(g, p[0], NORTH)
    for (const f of [north, east]) {
      const y = level(k, f)
      for (const h of [23.6, 24]) f.box(0xc9bb98, f.m, h, 0.08, f.length + 0.16, 0.14, 0.2)
      if (near) for (let t = 0.3; t < f.length; t += 0.5) f.plate(0xb7a985, t, 23.8, 0.06, 0.2, 0.22)
      const n = f === north ? 4 : 2
      for (let i = 0; i < n; i++) {
        const t = f === north ? 1.8 + i * 3.1 : 1.6 + i * 3.1
        sash(f, black, t, y + 4.7, 0.95, 2.05, near, 60 + i * 11)
        if (near) f.box(black, t, y + 4.6, 0.12, 1.4, 0.12, 0.26)
        if (f === north) {
          if (i === 1) door(k, f, 0x20242a, black, t, y, 1.3)
          else shopWindow(k, f, black, t, y + 0.8, 1.5, 2, 90 + i, 2, 2)
        }
      }
      if (f === east) door(k, f, 0x28201d, black, 3.2, y, 1.2)
    }
    // One stacked word in place of the real lettering.
    const word = 'LIVE'
    for (let i = 0; i < word.length; i++)
      for (const [q, w] of [[0, 0], [0.09, 0], [0, 0.07], [0.09, 0.07]]) lettering(east, word[i], 8.4 + q, 22.6 + w - i * 1.72, 0.06, 1.35, red)
    const patio = side(g, p[2], EAST),
      y = level(k, patio)
    door(k, patio, red, black, 2.4, y, 1.6)
    bills(k, patio, 4.6, 9.6, y, 4)
    blade(k, north, 'MUSIC', north.length - 0.6, 23.2, 0.5, black, red)
    if (!near) return
    // Upstairs terrace with a rail and lamps.
    for (const [q, s] of [[1, EAST], [2, EAST], [2, SOUTH], [2, WEST]] as const) {
      const f = side(g, p[q], s)
      f.box(0x33363a, f.m, p[q][2] + 1.4, -0.2, f.length, 0.06, 0.06)
      for (let t = 0.2; t < f.length; t += 0.32) f.plate(0x33363a, t, p[q][2] + 0.9, -0.2, 0.03, 1)
    }
    const a = side(g, p[2], EAST),
      b = side(g, p[2], WEST)
    for (const t of [1, 4, 7, 9.6]) festoon(k, a.at(t, 21.8, -0.3), b.at(b.length - t, 21.8, -0.3), 0.5, 0.8)
    for (const f of [a, b]) for (const t of [1, 4, 7, 9.6]) f.box(0x33363a, t, 20.5, -0.3, 0.08, 2.8, 0.08)
  },
  // Four party-wall rooms: white brick, cream brick, teal boards, grey block.
  [pizzaId](k) {
    const { g, near, p } = k
    hall(k, 0, 0xd9d8d2, true, 0xb5b4ae)
    hall(k, 1, cream, true, 0xc9bb98, 0.3)
    hall(k, 2, 0x1f555b, false, 0x18444a, 0.3)
    hall(k, 3, 0x8b8d92, false, 0x75777b, 0.3)
    hall(k, 4, 0x77797c, false)
    const [a, b, c, d] = [0, 1, 2, 3].map((i) => side(g, p[i], EAST))
    let y = level(k, a)
    door(k, a, 0x3d4a4e, 0x35393b, 1.6, y, 1.4)
    shopWindow(k, a, 0x35393b, 5.4, y + 0.6, 4.4, 2.3, 7, 4, 2)
    for (const t of [1.6, 4.3, 7]) sash(a, 0x35393b, t, y + 4, 1.1, 1.8, near, 11 + t)
    // Tall steel windows with louvres; the word rides over the parapet.
    y = level(k, b)
    crown(b, cream, 21.9, [[0, 0.2], [b.length, 0.9]])
    for (const [t, w] of [[2.2, 2.5], [5.6, 2.1]]) {
      shopWindow(k, b, 0xe8e6de, t, y + 0.25, w, 2.7, 23 + t, 3, 3)
      b.plate(0xe8e6de, t, y + 3.45, 0.06, w + 0.2, 0.9)
      if (near) for (let h = 0; h < 6; h++) b.box(0xc8c6bf, t, y + 3.12 + h * 0.14, 0.1, w, 0.03, 0.09, 0, 0.5)
    }
    sign(k, b, 'PIZZA', b.m, 22.2, 1.15, null, red, 0.25)
    if (near) for (const t of [0.7, 4, 7]) b.box(0xe8e6de, t, y + 4.4, 0.4, 0.36, 0.2, 0.6)
    y = level(k, c)
    if (near) for (let t = 0.1; t < c.length; t += 0.24) c.plate(0x174248, t, 19, 0.012, 0.025, 5)
    sign(k, c, 'BAR', c.m, 20.7, 0.75, 0x18444a, 0xbfe3df)
    c.box(0x143c41, c.m, y + 3, 0.2, c.length, 0.34, 0.45)
    shopWindow(k, c, 0x174248, 1.7, y + 0.75, 1.9, 2, 31, 2, 2)
    shopWindow(k, c, 0x174248, 6, y + 0.75, 1.9, 2, 32, 2, 2)
    // Its doors were boarded with fresh plywood.
    c.plate(0xc79f6a, c.m, y + 1.25, 0.09, 1.7, 2.5)
    if (near) c.plate(0x8f6f46, c.m, y + 1.25, 0.1, 0.03, 2.5)
    y = level(k, d)
    d.plate(0x6d2f2c, d.m, y + 1.5, 0.03, d.length, 3)
    for (const t of [2.4, 6.4, 11.2]) shopWindow(k, d, red, t, y + 0.8, 2.2, 1.6, 41 + t, 3, 2)
    door(k, d, red, 0x3a2524, 8.8, y, 1.4)
    sign(k, d, 'COCKTAILS', d.m, 20.6, 0.62, null, 0x44464a, 0.05)
    awning(k, d, 0x8d8f90, 7.4, 10.2, y + 2.7, 1.2)
    bills(k, d, 12.8, 14.8, y, 9)
  },
  // Painted block bar with roll-up doors at the foot of Eighth Street.
  [garageId](k) {
    const { g, near, p } = k
    hall(k, 0, 0x6e5a72, false, 0x4a3c50, 0.6)
    const west = side(g, p[0], WEST),
      south = side(g, p[0], SOUTH),
      north = side(g, p[0], NORTH)
    let y = level(k, west)
    for (const t of [2.6, 7]) shopWindow(k, west, black, t, y + 0.1, 3.3, 2.6, 50 + t, 4, 4)
    door(k, west, 0xd0a044, black, 9.5, y, 1)
    sign(k, west, 'OPEN LATE', west.m, 19.5, 0.62, 0x31263a, 0xe9c46f)
    // Abstract mural: overlapping suns and stripes of our own.
    for (const f of [north, south]) {
      y = level(k, f)
      const inks = [0xd58a3e, 0xc24e4a, 0xe3bd63, 0x3f7f86, 0x2f4a66]
      for (let i = 0; i < 9; i++) {
        const t = 2 + i * 3.6
        if (t > f.length - 2) break
        for (let r = 5; r > 0; r--) {
          const c = inks[(r + i) % 5],
            R = r * 0.42
          for (let q = 0; q < (near ? 10 : 5); q++) {
            const n = near ? 10 : 5,
              a = (q * Math.PI) / n,
              b = ((q + 1) * Math.PI) / n,
              o = f.at(t, 16.9, 0.02 + (5 - r) * 0.006),
              P = (e: number) => f.at(t + R * Math.cos(e), 16.9 + R * Math.sin(e), 0.02 + (5 - r) * 0.006)
            if (16.9 > y) g.quad(o, P(a), P(b), P(b), c)
          }
        }
      }
      f.plate(0x31263a, f.m, 16.7, 0.05, f.length - 0.4, 0.34)
    }
  },
  // Galvanised music hall: two ridges, one side covered in chalked lines.
  [shedId](k) {
    const { g, near, p } = k,
      steel = 0x9b9d9b
    hall(k, 1, steel, false, steel, 0)
    hall(k, 0, 0x33343a, false, black, 0.5)
    const west = side(g, p[1], WEST),
      south = side(g, p[1], SOUTH),
      back = 20.5
    for (const [a, b] of [[0, 19.7], [19.7, west.length]]) {
      gable(west, 0xc7c8c3, 0x7d807e, a, b, 20.6, 2.5, 0.2, -back - 0.2, near, true, 0.1)
      for (const f of [west]) g.quad(f.at(a, 20.6, 0), f.at(b, 20.6, 0), f.at((a + b) / 2, 23.1, 0), f.at((a + b) / 2, 23.1, 0), steel)
      const e = side(g, p[1], EAST)
      g.quad(e.at(e.length - b, 20.6, 0), e.at(e.length - a, 20.6, 0), e.at(e.length - (a + b) / 2, 23.1, 0), e.at(e.length - (a + b) / 2, 23.1, 0), steel)
    }
    if (near) for (let e = 0; e < 4; e++) {
      const f = side(g, p[1], e)
      for (let t = 0.2; t < f.length; t += 0.34) f.plate(0x7f8280, t, 17, 0.015, 0.05, 7.2)
    }
    const f = side(g, p[0], WEST)
    let y = level(k, f)
    door(k, f, 0x3a1f2a, 0x7a2b36, 9, y, 1.8)
    door(k, f, 0x3a1f2a, 0x7a2b36, 27, y, 1.8)
    awning(k, f, 0x3b3d41, 7, 11, y + 2.8, 1.5)
    sign(k, f, 'DANCE', 9, 18.8, 0.75, black, 0xc9bfe0)
    bills(k, f, 13, 24, y, 21)
    // South wall towards Seventh Street, black below with scribbled rows.
    y = level(k, south)
    south.plate(0x2a2b2e, south.m, (y + 18.4) / 2 - 0.3, 0.04, south.length, 18.4 - y + 0.6)
    if (near)
      for (let h = y + 0.7, r = 0; h < 18; h += 0.27, r++)
        for (let t = 1; t < south.length - 1; ) {
          const w = 0.12 + 0.5 * noise(t, r, 8)
          if (noise(t, r, 3) > 0.12) south.plate(0xbdbbb2, t + w / 2, h, 0.055, w, 0.07 + 0.05 * noise(t, r, 5))
          t += w + 0.11
        }
  },
  // Cream stucco bar with a stepped mission parapet.
  [creamId](k) {
    const { g, near, p } = k
    hall(k, 0, 0xd8c7a0, false, 0xb9a780, 0.3)
    const f = side(g, p[0], SOUTH),
      y = level(k, f)
    crown(f, 0xd8c7a0, 18.5, [[0, 0.35], [1.6, 0.35], [1.62, 0.9], [2.9, 0.9], [2.92, 1.4], [6.4, 1.4], [6.42, 0.9], [7.7, 0.9], [7.72, 0.35], [f.length, 0.35]], 0.05)
    f.plate(0xa9b45f, f.m, y + 1.55, 0.03, f.length, 0.34)
    for (const t of [5.1, 7.7]) shopWindow(k, f, 0x5a4a3a, t, y + 0.9, 1.7, 1.5, 70 + t, 1, 1)
    door(k, f, 0x4a3426, 0x5a4a3a, 1.9, y, 1.4)
    awning(k, f, 0x6b5a49, 0.5, f.length - 0.3, y + 2.75, 1.3)
    sign(k, f, 'CORNER BAR', f.m, 18.5, 0.42, 0x77736a, 0xe8e1cd)
    if (near) for (let t = 0.6; t < 3.2; t += 0.14) f.plate(0x44403a, t, y + 0.5, 1.5, 0.03, 0.95)
  },
  // Covered yard stage behind the pattern-painted club.
  [yardId](k) {
    const { g, near, p } = k
    hall(k, 0, 0x2b2c30, false, black, 0.3)
    const f = side(g, p[0], SOUTH),
      y = level(k, f)
    f.plate(0x101114, f.m, y + 1.9, 0.03, 9, 3.6)
    f.box(0x3b3d41, f.m, y + 4, 1.4, 10.4, 0.18, 2.8)
    zigzag(k, f, 0.4, 3.8, y + 0.2, y + 4.4, 5)
    zigzag(k, f, f.length - 3.8, f.length - 0.4, y + 0.2, y + 4.4, 9)
    for (const t of [3.6, 13.7]) {
      f.box(0x17181a, t, y + 1.1, 1.2, 1.1, 2.2, 0.9)
      if (near) for (const h of [0.5, 1.4]) f.plate(0x3a3c3f, t, y + h, 1.66, 0.76, 0.72)
    }
  },
  // Black club front wrapped in white strokes.
  [patternId](k) {
    const { g, near, p } = k
    for (const i of [0, 1, 2]) hall(k, i, black, false, 0x1c1d20, 0.3)
    const f = side(g, p[0], SOUTH),
      e = side(g, p[2], EAST),
      y = level(k, f)
    crown(f, black, 17.8, [[0, 0.3], [f.length, 1.3]])
    zigzag(k, f, 1.2, f.length - 1.2, y + 2.95, y + 3.3, 2)
    for (const t of [1.3, 4.7, 8, 11]) zigzag(k, f, t - 0.18, t + 0.18, y + 0.1, y + 3, t)
    shopWindow(k, f, black, 3, y + 0.8, 2.6, 1.9, 81, 2, 2)
    shopWindow(k, f, black, 9.5, y + 0.8, 2.3, 1.9, 82, 2, 2)
    door(k, f, 0x151619, black, 6.35, y, 2)
    sign(k, f, 'MUSIC HALL', f.m, y + 4.4, 0.86, null, white, 0.06)
    bills(k, side(g, p[1], SOUTH), 0.5, 4.8, y, 14)
    zigzag(k, side(g, p[2], SOUTH), 0.4, 4.4, y + 0.3, y + 4, 31)
    if (near) zigzag(k, e, 0.5, e.length - 0.5, y - 0.4, y + 4, 44)
  },
  [seventhId](k) {
    const { g, near, p } = k
    // Yellow brick corner, red neighbour, grey room with coloured panes.
    hall(k, 0, 0xb39a6d, true, 0x8f7a55, 0.5)
    hall(k, 1, 0x84503f, true, 0x6a4033, 0.4)
    hall(k, 2, 0x4e6f78, false, 0x3e5a62, 0.5)
    hall(k, 3, 0xc9bba0, true, 0xa99a7c, 0.5)
    hall(k, 4, 0x7c5041, true, 0x634033, 0.6)
    hall(k, 5, grey, true, 0x4c4e54, 0.4)
    hall(k, 6, 0xb8aa8c, true, 0x978a6e, 0.3)
    hall(k, 7, 0x6d7b62, false, 0x55614c, 0.3)
    const corner = side(g, p[0], NORTH),
      cw = side(g, p[0], WEST)
    let y = level(k, corner)
    crown(corner, 0xb39a6d, 20.2, [[0, 0.5], [3, 0.5], [3.02, 1.1], [5, 1.1], [5.02, 1.6], [7, 1.6], [7.02, 1.1], [9, 1.1], [9.02, 0.5], [corner.length, 0.5]])
    for (const t of [2.6, 9.3]) shopWindow(k, corner, 0x36443c, t, y + 0.6, 3.4, 2.3, 100 + t, 4, 2)
    door(k, corner, 0x36443c, 0x26302a, 5.95, y, 1.5)
    awning(k, corner, 0x8d8f90, 0.4, corner.length - 0.4, y + 3.05, 2)
    y = level(k, cw)
    shopWindow(k, cw, 0x36443c, 4.6, y + 0.6, 4, 2.2, 108, 4, 2)
    const rust = side(g, p[1], NORTH)
    y = level(k, rust)
    for (const t of [2.4, 6.4, 13.9]) sash(rust, 0x2c2f31, t, y + 0.8, 1.5, 2.1, near, 120 + t)
    door(k, rust, 0x2c2f31, 0x1f2224, 10.2, y, 1.7)
    awning(k, rust, 0x9c9e9d, 8.2, 12.2, y + 2.8, 1.8)
    // Two rooms on Red River.
    const dive = side(g, p[2], WEST)
    y = level(k, dive)
    shopWindow(k, dive, white, 2.6, y + 0.7, 3.4, 2, 130, 3, 2)
    door(k, dive, 0xc9743a, white, 5.6, y, 1.3)
    shopWindow(k, dive, white, 8.4, y + 0.7, 2.4, 2, 132, 3, 2)
    awning(k, dive, 0xd9d4c4, 0.3, dive.length - 0.3, y + 2.95, 1.6)
    sign(k, dive, 'TROPICAL BAR', dive.m, 20, 0.52, null, white, 0.06)
    const club = side(g, p[3], WEST)
    y = level(k, club)
    for (let i = 0; i < 4; i++) sash(club, 0x4c3b30, 2 + i * 3.3, y + 4.3, 1.1, 1.9, near, 140 + i)
    for (const t of [2.4, 11.5]) shopWindow(k, club, 0x4c3b30, t, y + 0.6, 3.2, 2.3, 146 + t, 3, 2)
    door(k, club, 0x7a2b56, 0x4c3b30, 7, y, 2)
    club.box(0x4c3b30, club.m, y + 3.6, 0.15, club.length, 0.35, 0.3)
    sign(k, club, 'DISCO', 7, y + 3.7, 0.7, 0x31202c, 0xf0a4c8, 0.3)
    const end = side(g, p[4], WEST)
    y = level(k, end)
    for (const t of [2, 5.6]) {
      sash(end, white, t, y + 4.2, 1.1, 1.9, near, 150 + t)
      shopWindow(k, end, 0x2f3b42, t, y + 0.7, 2.3, 2, 155 + t, 2, 2)
    }
    panes(k)
    const old = side(g, p[6], NORTH),
      small = side(g, p[7], NORTH)
    y = level(k, old)
    for (const t of [3, 8, 13]) shopWindow(k, old, 0x4a4137, t, y + 0.7, 2.6, 1.9, 160 + t, 3, 2)
    y = level(k, small)
    shopWindow(k, small, 0x4a3a2a, 5.6, y + 0.7, 3.4, 1.7, 170, 3, 2)
    door(k, small, 0x4a3a2a, 0x3a2c20, 1.8, y, 1.1)
    awning(k, small, 0x7c3a2e, 0.3, small.length - 0.3, y + 2.5, 1.4)
    sign(k, small, 'NOODLES', small.m, 15.9, 0.45, null, white, 0.06)
  },
  // Exposed concrete frame of three storeys, open and glassy to Seventh.
  [shelterId](k) {
    const { g, near, p, foot } = k,
      concrete = 0xb4afa4,
      glass = 0x4a5c63
    const frame = (i: number, open: (edge: number) => boolean, bay = 1.5) =>
      mass(g, p[i], (e) => ({ wall: concrete, glass: open(e) ? glass : undefined, floor: 3.2, bay, inset: open(e) ? [4.4, 0.7, 0.5] : undefined, pier: [darker(concrete, 0.93), 0.45, 0.2, 5.8] }), near, 600 + i, foot, 0x9d9a92)
    frame(0, (e) => e === WEST || e === NORTH)
    for (const i of [1, 2, 3]) frame(i, () => false)
    frame(4, (e) => e === SOUTH)
    frame(5, (e) => e === SOUTH)
    frame(6, (e) => e === EAST)
    frame(7, (e) => e === WEST)
    hall(k, 8, darker(concrete, 0.9), false, concrete, 0)
    for (const i of [0, 7]) coping(g, p[i], darker(concrete, 0.85), 0.5, near)
    // Clerestory along the ridge of the hall.
    const ridge = side(g, p[2], NORTH)
    glazing(ridge, glass, ridge.m, 32, 33.1, 0.05, ridge.length - 1, 12, 1, 612)
    // The lobby: storey-high panes on both sides of the doors.
    const lobby = side(g, p[4], SOUTH),
      west = side(g, p[5], SOUTH)
    let y = level(k, lobby)
    for (const t of [2.4, 12.4]) shopWindow(k, lobby, 0x3c4144, t, y + 0.3, 4.2, 3.1, 620 + t, 4, 2)
    door(k, lobby, 0x2f4a50, 0x3c4144, 7.4, y, 2.2)
    lobby.box(0x8f9496, 7.4, y + 3.7, 1.1, 14, 0.18, 2.2)
    if (near) for (const t of [2.4, 7.4, 12.4]) lamp(lobby, k.l, t, y + 3.55, 1.4, 0.9)
    sign(k, lobby, 'DAY SHELTER', 7.4, y + 4.25, 0.5, null, white, 0.16)
    y = level(k, west)
    shopWindow(k, west, 0x3c4144, west.m, y + 0.5, 6.4, 2.9, 630, 5, 2)
    const flank = side(g, p[7], SOUTH)
    y = level(k, flank)
    for (const t of [2.6, 7, 11]) shopWindow(k, flank, 0x3c4144, t, y + 1, 2.4, 1.8, 634 + t, 3, 1)
    // Rain tanks stand over the south-west rooms, fed from the hall roof.
    for (const t of [3, 6.4]) {
      const [x, , z] = flank.at(t, 0, -4.2)
      g.cyl(0x9aa1a3, x, 26.6, z, 1.25, 3.2, 0, 0, near ? 14 : 8)
      if (near) for (const h of [25.5, 26.6, 27.7]) g.cyl(0x7d8587, x, h, z, 1.29, 0.09, 0, 0, 14)
    }
    // Hot-water panels on the flat west wing.
    const wing = side(g, p[0], SOUTH)
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < (near ? 6 : 1); i++) {
        const a = near ? 2 + i * 2.3 : 2,
          b = near ? a + 2.1 : 15.6,
          d = -5 - r * 6
        g.quad(wing.at(a, 27.8, d), wing.at(b, 27.8, d), wing.at(b, 29, d - 1.7), wing.at(a, 29, d - 1.7), 0x26364a)
        if (near) g.quad(wing.at(b, 27.8, d), wing.at(a, 27.8, d), wing.at(a, 29, d - 1.7), wing.at(b, 29, d - 1.7), 0x6b6f72)
      }
  },
}
// Tall timber-framed lights glazed in a patchwork of colours.
function panes(k: Kit) {
  const { g, near, p } = k,
    f = side(g, p[5], NORTH),
    y = level(k, f),
    inks = [0x85423e, 0x4d6b8a, 0x4a7058, 0xa5684a, 0x5f4c78, 0x9aa7ab, 0xc7a9a0, 0x7c8f97]
  for (const [a, b] of [[1.6, 9.2], [14, 21.6]]) {
    f.box(timber, (a + b) / 2, y + 0.55, 0.12, b - a + 0.3, 0.22, 0.24)
    f.box(timber, (a + b) / 2, y + 4.05, 0.12, b - a + 0.3, 0.22, 0.24)
    for (let i = 0; i <= 3; i++) f.box(timber, a + ((b - a) * i) / 3, y + 2.3, 0.12, 0.26, 3.6, 0.24)
    const n = near ? 15 : 5,
      m = near ? 6 : 2
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) f.plate(inks[Math.floor(noise(i, j, a) * 8)], a + ((i + 0.5) * (b - a)) / n, y + 0.66 + ((j + 0.5) * 3.28) / m, 0.05, (b - a) / n - (near ? 0.05 : 0), 3.28 / m - (near ? 0.05 : 0))
  }
  door(k, f, 0x3b2f27, timber, 11.6, y, 2)
  f.box(0x5b4a3c, 11.6, y + 2.9, 0.8, 3.4, 0.14, 1.6)
  sign(k, f, 'ROCK CLUB', 11.6, y + 3.75, 0.52, black, 0x9fe0de, 0.4)
}
// Hatched white strokes on black, laid out afresh rather than copied.
function zigzag(k: Kit, f: Face, a: number, b: number, lo: number, hi: number, seed: number) {
  if (!k.near) {
    f.plate(0x6f6f6e, (a + b) / 2, (lo + hi) / 2, 0.05, (b - a) * 0.9, (hi - lo) * 0.9)
    return
  }
  const s = 0.36
  for (let y = lo, r = 0; y < hi; y += s, r++)
    for (let t = a, i = 0; t < b; t += s, i++) {
      const T = Math.min(b, t + s),
        Y = Math.min(hi, y + s),
        up = noise(i, r, seed) > 0.5
      for (const q of [0.12, 0.42, 0.72]) {
        const e = t + (T - t) * q,
          w = (T - t) * 0.15,
          j = y + (Y - y) * q,
          h = (Y - y) * 0.15
        if (up) f.plate(white, e + w / 2, (y + Y) / 2, 0.1, w, (Y - y) * 0.9)
        else f.plate(white, (t + T) / 2, j + h / 2, 0.1, (T - t) * 0.9, h)
      }
    }
}
export function redRiverDisplays(b: Building, g: Batch, ground: Ground) {
  if (b.id !== pizzaId) return
  // Only the pizza counter shows its stock through the glass.
  const k: Kit = { g, near: true, ground, foot: 0, p: venues[pizzaId].plates },
    f = side(g, k.p[1], EAST),
    y = level(k, f)
  for (const [t, w] of [[2.2, 2.3], [5.6, 1.9]]) {
    f.plate(0x6b8496, t, y + 1.5, 0.083, w, 2.2)
    display(g, 3, w, 5 + t)
  }
}
export function redRiverExterior(b: Building, g: Batch, ground: Ground, near: boolean, probe = 0.5, l?: Batch) {
  if (!isVenue(b.id)) return
  const start = g.uv.length,
    { foot, plates } = venues[b.id]
  builders[b.id]({ g, near, l: near ? l : undefined, ground, foot, p: plates })
  probeWindows(g, start, probe)
}
