import { wall } from './frontage'
import type { Batch, V } from './mesh'
import { lettering } from './rioLetters'
import {
  deckHeight,
  driveCuts,
  garagePoint,
  halfLength as D,
  halfWidth as W,
  stairDoor,
  stairSides,
  stairWell,
} from './garagePlan'

const cream = 0xcbbfa9,
  joint = 0x7f7768,
  green = 0x2c6a49,
  highlight = 0x4d8d6b,
  yellow = 0xd9ac32,
  white = 0xe9e6da,
  red = 0xb23a35
const at = (u: number, v: number, y: number): V => {
  const [x, z] = garagePoint(u, v)
  return [x, y, z]
}
const box = (g: Batch, c: number, u: number, v: number, y: number, w: number, d: number, h: number) =>
  g.box(c, ...at(u, v, y), w, h, d, -0.312)

// The bands and openings on San Antonio, from the ground up. The bands are
// class 6 returns from 2017. Street views the owner supplied show no pier
// between the drive and the stair, and set the order of what hangs here.
export const faceBands = [
  [32.55, 34.13],
  [35.7, 37.2],
  [38.74, 40.29],
  [41.79, 43.82],
] as const
const piers = [-D + 0.42, 1.64, 11.46, D - 0.38]
export const faceBays = piers.slice(1).map((v, i) => [piers[i] + 0.39, v - 0.39] as const)
const lowWalls = [
  [-D, stairDoor.a],
  [stairDoor.b, driveCuts[2].a],
  [driveCuts[2].b, driveCuts[3].a],
  [driveCuts[3].b, D],
] as const
const lowTop = 31.21
// The top opening south of the drives is a shallow slot over a raised sill.
const shallow = (floor: number, bay: number) => floor === 3 && bay === 1
export const railTop = (floor: number) => faceBands[floor - 1][1] + 0.52

// Two green tubes a pair, strapped across each opening at even spacing.
function fins(a: number, b: number) {
  const n = Math.round((b - a) / 2.15)
  return Array.from({ length: n + 1 }, (_, i) => a + 0.16 + ((b - a - 0.32) * i) / n)
}

export function garageFace(g: Batch, lights: Batch, near: boolean) {
  for (const v of piers) box(g, cream, W - 0.221, v, 36.41, 0.421, v === piers[0] ? 0.84 : 0.741, 14.72)
  for (const [i, [y, h]] of faceBands.entries()) {
    box(g, cream, W - 0.123, 0, (y + h) * 0.5, 0.246, D * 2, h - y)
    if (!near) continue
    box(g, 0xbca789, W + 0.004, 0, y + 0.035, 0.022, D * 2, 0.055)
    box(g, 0xe2d4b8, W + 0.009, 0, h - 0.048, 0.028, D * 2, 0.057)
    // Joints between the cast panels, at the piers and the corner block.
    for (const v of [-D + 0.86, 1.18, 2.1, 11.46])
      box(g, joint, W + 0.002, v, (y + h) / 2, 0.012, 0.028, h - y - 0.02)
    weather(g, y, h, i)
    if (i === 3) {
      box(g, 0x827d73, W + 0.018, 0, h - 0.416, 0.048, D * 2, 0.028)
      box(g, 0x705f53, W - 0.117, 0, h - 0.035, 0.36, D * 2 + 0.12, 0.078)
    }
    if (i === 0) continue
    const lo = faceBands[i - 1][1],
      mid = (lo + y) / 2
    for (const [j, [a, b]] of faceBays.entries()) {
      if (shallow(i, j)) {
        box(g, cream, W - 0.17, (a + b) / 2, lo + 0.27, 0.22, b - a, 0.54)
        box(g, 0x9d917e, W - 0.055, (a + b) / 2, lo + 0.535, 0.02, b - a, 0.03)
        continue
      }
      box(g, green, W - 0.02, (a + b) / 2, railTop(i), 0.055, b - a, 0.055)
      for (const v of fins(a, b))
        for (const side of [-0.085, 0.085]) {
          box(g, green, W + 0.055, v + side, mid, 0.075, 0.07, y - lo + 0.66)
          box(g, highlight, W + 0.094, v + side, mid, 0.006, 0.02, y - lo + 0.64)
        }
      for (let v = a + 2; v < b; v += 4.3) box(lights, 0xfff6d8, W - 2.9, v, y - 0.24, 0.165, 1.32, 0.064)
    }
  }
  // Low walls close the ground floor between the drives and the stair door.
  for (const [l, r] of lowWalls) {
    box(g, cream, W - 0.145, (l + r) / 2, 29.155, 0.283, r - l, 4.114)
    if (!near) continue
    box(g, 0xddd0b6, W - 0.145, (l + r) / 2, lowTop - 0.02, 0.3, r - l + 0.01, 0.045)
    // Splash and soil darken the foot of the wall.
    for (let v = l; v < r - 0.01; v += 1.6) {
      const e = Math.min(r, v + 1.6),
        k = 0.2 + 0.13 * Math.abs(Math.sin(v * 5.1))
      g.quad(
        at(W + 0.001, e, 29.4),
        at(W + 0.001, v, 29.4),
        at(W + 0.001, v, 30.62 + k),
        at(W + 0.001, e, 30.66 + k * 0.7),
        0x9a8d78
      )
    }
  }
  if (near) {
    for (const { u, v, V, y, h, link } of wireRuns()) {
      if (!link) continue
      const n = Math.max(1, Math.round((V - v) / 2.4))
      for (let i = 0; i <= n; i++)
        box(g, 0x393a36, u, v + 0.03 + ((V - v - 0.06) * i) / n, y + h / 2, 0.05, 0.05, h)
      for (const t of [0.04, h - 0.04]) box(g, 0x393a36, u, (v + V) / 2, y + t, 0.035, V - v, 0.035)
    }
    entrance(g)
    notices(g)
    tenthScreens(g)
    for (const v of [2.25, -8.55]) {
      // Small floodlights below the first band, on surface conduit.
      box(g, 0x33322f, W + 0.11, v, 33.42, 0.17, 0.24, 0.17)
      box(g, 0x8d8779, W + 0.015, v, 32.95, 0.025, 0.028, 0.8)
      box(lights, 0xffe3ae, W + 0.12, v, 33.325, 0.12, 0.17, 0.02)
    }
  }
}

// Rain carries dust off the ledges between the fins. The streaks thin out
// downward, and a pale tide line follows the foot of each band.
function weather(g: Batch, y: number, h: number, floor: number) {
  for (let i = 0; i < 26; i++) {
    const v = -D + 0.7 + i * 1.5 + 0.6 * Math.sin(i * 2.7 + floor * 1.9)
    const drop = (h - y) * (0.3 + 0.5 * Math.abs(Math.sin(i * 1.71 + floor * 4.3)))
    const wide = 0.05 + 0.13 * Math.abs(Math.sin(i * 3.3 + floor))
    const d = W + 0.008
    g.quad(
      at(d, v + wide, h - 0.08),
      at(d, v - wide, h - 0.08),
      at(d, v - wide * 0.2, h - 0.08 - drop),
      at(d, v + wide * 0.35, h - 0.08 - drop),
      i % 3 ? 0xb9ab94 : 0xa89b85
    )
    if (i % 4) continue
    g.quad(
      at(d, v + 0.75, y + 0.07),
      at(d, v - 0.6, y + 0.07),
      at(d, v - 0.42, y + 0.2),
      at(d, v + 0.4, y + 0.3),
      0xd6cbb6
    )
  }
}

// A yellow clearance bar crosses the north drive and ends on a slim post.
function entrance(g: Batch) {
  const { a, b } = driveCuts[2]
  box(g, yellow, W + 0.02, (a + b) / 2, 32.665, 0.05, b - a + 0.34, 0.23)
  box(g, 0x8f8b7d, W + 0.33, a - 0.12, 31.75, 0.06, 0.06, 2.46)
  box(g, yellow, W + 0.17, a - 0.12, 32.9, 0.36, 0.07, 0.07)
  const f = wall(g, garagePoint(W, b), garagePoint(W, a), 0)
  lettering(f, 'CLEARANCE 6 FT 2 IN', (b - a) / 2, 32.665, 0.048, 0.115, 0x2b2923)
  // Wheel-scuffed guards on the jambs.
  for (const v of [a + 0.02, b - 0.02]) {
    box(g, 0x3f3d38, W - 0.13, v, 30.95, 0.29, 0.05, 0.62)
    box(g, yellow, W - 0.13, v, 31.12, 0.3, 0.054, 0.11)
  }
}

// Our own wording. Each plate keeps the size and place of the kind of notice
// seen here: two parking warnings, a strip on the wire, a caution at the pier.
function notices(g: Batch) {
  const face = (v: number) => wall(g, garagePoint(W, v + 0.5), garagePoint(W, v - 0.5), 0)
  for (const v of [7.6, -1.95]) {
    const f = face(v)
    f.box(0x8d9089, 0.5, 33.38, 0.018, 0.6, 0.84, 0.02)
    f.plate(white, 0.5, 33.38, 0.03, 0.57, 0.81)
    f.plate(red, 0.5, 33.67, 0.032, 0.53, 0.18)
    lettering(f, 'PARKING', 0.5, 33.67, 0.034, 0.062, white)
    lettering(f, 'STAFF', 0.5, 33.5, 0.034, 0.075, red)
    lettering(f, 'PERMIT', 0.5, 33.4, 0.034, 0.075, red)
    lettering(f, 'ONLY', 0.5, 33.3, 0.034, 0.075, red)
    f.plate(red, 0.5, 33.09, 0.032, 0.53, 0.15)
    lettering(f, 'ALL HOURS', 0.5, 33.09, 0.034, 0.05, white)
  }
  for (const [v, y] of [
    [4.1, 32.12],
    [13.4, 32.12],
  ]) {
    const f = face(v)
    f.plate(white, 0.5, y, -0.1, 1.12, 0.2)
    lettering(f, 'NO PUBLIC PARKING', 0.5, y, -0.098, 0.062, red)
  }
  const f = face(1.64)
  f.box(0x8d9089, 0.5, 31.7, 0.018, 0.42, 0.58, 0.02)
  f.plate(yellow, 0.5, 31.7, 0.03, 0.4, 0.56)
  f.plate(0x2b2923, 0.5, 31.9, 0.032, 0.37, 0.1)
  lettering(f, 'CAUTION', 0.5, 31.9, 0.034, 0.045, yellow)
  for (const [i, word] of ['WALKERS', 'CROSS', 'HERE'].entries())
    lettering(f, word, 0.5, 31.77 - i * 0.1, 0.034, 0.05, 0x2b2923)
  f.plate(white, 0.5, 33.05, 0.03, 0.26, 0.36)
  lettering(f, 'SLOW', 0.5, 33.05, 0.034, 0.052, 0x2b2923)
}

// Round the corner on Tenth the stair's bay is screened by louvres and the
// next has single fins over a rail.
function tenthScreens(g: Batch) {
  for (let level = 1; level <= 3; level++) {
    const lo = (u: number) => deckHeight(u, false, level) + 1.05,
      hi = (u: number) => deckHeight(u, false, level - 1) - 0.79
    const a = stairWell.a + 0.1,
      b = W - 0.7,
      l = lo(30),
      h = hi(30) - l
    for (const u of [a, (a + b) / 2, b]) box(g, green, u, -D - 0.05, l + h / 2, 0.075, 0.075, h + 0.6)
    for (let i = 0; i < 3; i++)
      box(g, 0x255c3f, (a + b) / 2, -D - 0.015, l + ((i + 0.5) * h) / 3, b - a, 0.03, h / 3 - 0.05)
    for (let i = 0; i <= 6; i++) {
      const u = 19.2 + i * 1.36
      box(g, green, u, -D - 0.05, (lo(u) + hi(u)) / 2, 0.07, 0.075, hi(u) - lo(u) + 0.6)
    }
    box(g, green, 23.28, -D + 0.02, lo(23) + 0.5, 8.3, 0.05, 0.05)
  }
}

// The wire: chain-link behind the low walls, and pickets under the green rails
// and across the north end of the stair. Runs along v at a fixed u, or along u.
export type WireRun = { u: number; v: number; U: number; V: number; y: number; h: number; link: boolean }
export function wireRuns(): WireRun[] {
  const out: WireRun[] = []
  for (const [l, r] of lowWalls)
    for (const [a, b] of faceBays) {
      const v = Math.max(l, a),
        V = Math.min(r, b)
      if (V - v > 0.2)
        out.push({ u: W - 0.2, U: W - 0.2, v, V, y: lowTop, h: faceBands[0][0] - lowTop, link: true })
    }
  for (let i = 1; i <= 3; i++)
    for (const [j, [v, V]] of faceBays.entries())
      if (!shallow(i, j))
        out.push({ u: W - 0.03, U: W - 0.03, v, V, y: faceBands[i - 1][1], h: 0.52, link: false })
  const n = stairWell.n + 0.03
  out.push({ u: stairSides.a, U: stairSides.b, v: n, V: n, y: 30.62, h: 13.12, link: false })
  return out
}
