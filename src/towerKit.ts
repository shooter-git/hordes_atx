import type { BrazosPlate } from './brazosPairPlan'
import { ledge, side, textured } from './brazosFacade'
import type { Face } from './frontage'
import type { Batch } from './mesh'

// A small vocabulary for the towers east of Congress. Every skin is one
// glazed sheet per wall with its slab edges, piers and panels in front, so a
// fifty-storey elevation costs a few hundred quads instead of thousands.
export type Skin = {
  // Cladding behind and between the glass.
  wall: number
  brick?: boolean
  // Glazing colour, storey height and mullion pitch in metres.
  glass?: number
  floor: number
  bay?: number
  // Slab edge or spandrel at every storey: colour, height, projection.
  band?: [number, number, number]
  // Vertical piers: colour, width, projection, spacing in metres.
  pier?: [number, number, number, number]
  // Loose vertical panels scattered by storey: colour, width, share of bays
  // filled, storeys in each run.
  scatter?: [number, number, number, number]
  // Wall kept clear below and above the glass, and at both ends.
  inset?: [number, number, number]
}
const noise = (a: number, b: number, c: number) => {
  const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453
  return v - Math.floor(v)
}

// One quad of glazing with a whole number of bays and storeys. The city
// shader draws its frames, blinds, reflections and night lights.
export function glazing(
  f: Face,
  c: number,
  t: number,
  lo: number,
  hi: number,
  d: number,
  w: number,
  bays: number,
  floors: number,
  seed: number
) {
  f.plate(c, t, (lo + hi) / 2, d, w, hi - lo)
  const u = -10000 + (seed % 4000),
    n = Math.max(1, bays),
    v = 1 + (seed % 7),
    V = v + Math.max(1, floors)
  f.g.uv.splice(-8, 8, u, v, u + n, v, u + n, V, u, V)
}
// Open-backed upright, two side returns and a face.
export function upright(f: Face, c: number, t: number, lo: number, hi: number, d: number, w: number, near = true) {
  f.plate(c, t, (lo + hi) / 2, d, w, hi - lo)
  if (!near) return
  for (const s of [-1, 1]) {
    const x = t + (s * w) / 2
    f.g.quad(f.at(x, lo, d), f.at(x, hi, d), f.at(x, hi, 0), f.at(x, lo, 0), c)
  }
}
export function facade(f: Face, lo: number, hi: number, s: Skin, near: boolean, seed: number, from = 0, to = f.length) {
  const [low, high, end] = s.inset ?? [0, 0, 0]
  const w = to - from,
    m = (from + to) / 2,
    y = lo + low,
    Y = hi - high
  if (w < 0.6 || Y - y < 1) return
  const floors = Math.max(1, Math.round((Y - y) / s.floor)),
    rise = (Y - y) / floors
  if (s.glass !== undefined)
    glazing(f, s.glass, m, y, Y, 0.05, w - 2 * end, Math.max(1, Math.round((w - 2 * end) / (s.bay ?? 1.6))), floors, seed)
  if (s.scatter) {
    const [c, width, share, run] = s.scatter
    const n = Math.max(1, Math.round((w - 2 * end) / (width * 1.6)))
    for (let j = 0; j < floors; j += run)
      for (let i = 0; i < n; i++) {
        if (noise(i, j, seed) > share) continue
        const top = Math.min(floors, j + run)
        f.plate(c, from + end + ((i + 0.5) * (w - 2 * end)) / n, y + ((j + top) * rise) / 2, 0.11, width, (top - j) * rise)
      }
  }
  if (s.band) {
    const [c, h, d] = s.band
    for (let j = 0; j <= floors; j++) {
      const at = Math.min(hi - h / 2, Math.max(lo + h / 2, y + j * rise))
      f.plate(c, m, at, d, w, h)
      // Thin bands lose their underside once it is too high to be made out,
      // and their top once it is above any eye in the street.
      if (near && d > 0.14)
        for (const e of [...(at < 45 || d > 0.4 ? [at - h / 2] : []), ...(at < 14 || d > 0.4 ? [at + h / 2] : [])])
          f.g.quad(f.at(from, e, 0.04), f.at(to, e, 0.04), f.at(to, e, d), f.at(from, e, d), c)
    }
  }
  if (s.pier) {
    const [c, width, d, every] = s.pier
    const n = Math.max(1, Math.round((w - width) / every))
    // Returns of shallow piers that start high up are thinner than a pixel.
    for (let i = 0; i <= n; i++) upright(f, c, from + width / 2 + ((w - width) * i) / n, lo, hi, d, width, near && (lo < 40 || d > 0.4))
  }
}
// Every wall of one mass in the same skin, or its own by edge index.
export function mass(
  g: Batch,
  p: BrazosPlate,
  skin: Skin | ((edge: number) => Skin | undefined),
  near: boolean,
  seed: number,
  foot: number,
  roof = 0xa8a79f
) {
  const lo = p[1] ?? foot
  for (let i = 0; i < p[0].length; i++) {
    const f = side(g, p, i),
      s = typeof skin === 'function' ? skin(i) : skin
    if (!s || f.length < 0.05) continue
    if (s.glass === undefined || s.inset || s.wall !== s.glass) textured(f, s.wall, f.m, lo, p[2], 0, f.length, s.brick)
    facade(f, lo, p[2], s, near, seed + i * 173)
  }
  g.cap(p[0], p[2], roof)
  // Soffit under any raised mass.
  if (p[1] !== null) g.cap(p[0], p[1], 0x6d6b66)
}
// A stack of balconies with a slab, glass or metal guard and cheeks.
export function stack(
  f: Face,
  lo: number,
  hi: number,
  rise: number,
  t: number,
  w: number,
  depth: number,
  slab: number,
  guard: number,
  near: boolean,
  skip: (floor: number) => boolean = () => false
) {
  const n = Math.round((hi - lo) / rise)
  for (let j = 0; j < n; j++) {
    if (skip(j)) continue
    const y = lo + j * rise,
      l = t - w / 2,
      r = t + w / 2
    f.plate(slab, t, y + 0.03, depth, w, 0.24)
    if (near) f.g.quad(f.at(l, y - 0.09, 0), f.at(r, y - 0.09, 0), f.at(r, y - 0.09, depth), f.at(l, y - 0.09, depth), 0x8f8c84)
    f.plate(guard, t, y + 0.66, depth - 0.05, w - 0.08, 0.96)
    if (!near) continue
    // Seen from the street, the rail caps and slab ends of high floors are
    // thinner than a pixel.
    const low = y < 55
    if (low) f.plate(slab, t, y + 1.17, depth - 0.02, w, 0.06)
    for (const x of [l, r]) {
      if (low) f.g.quad(f.at(x, y - 0.09, 0), f.at(x, y - 0.09, depth), f.at(x, y + 0.15, depth), f.at(x, y + 0.15, 0), slab)
      f.g.quad(f.at(x, y + 0.18, 0), f.at(x, y + 0.18, depth), f.at(x, y + 1.14, depth), f.at(x, y + 1.14, 0), guard)
    }
  }
}
// Parapet lip around a roof.
export function coping(g: Batch, p: BrazosPlate, c: number, h: number, near: boolean) {
  for (let i = 0; i < p[0].length; i++) {
    const f = side(g, p, i)
    ledge(f, c, p[2] + h / 2 - 0.12, 0.14, h, near)
    f.g.quad(f.at(0, p[2] + h - 0.12, 0.14), f.at(f.length, p[2] + h - 0.12, 0.14), f.at(f.length, p[2] + h - 0.12, -0.3), f.at(0, p[2] + h - 0.12, -0.3), c)
    f.plate(c, f.m, p[2] + h / 2, -0.3, f.length, h)
  }
}
// Low planting in a trough along a wall or terrace edge.
export function planter(f: Face, t: number, y: number, d: number, w: number, trough: number, near: boolean, seed: number) {
  f.box(trough, t, y, d, w, 0.55, 0.7)
  const n = Math.max(1, Math.round(w / (near ? (y > 24 ? 2.6 : 1.5) : 4)))
  for (let i = 0; i < n; i++) {
    const [x, h, z] = f.at(t + ((i + 0.5) / n - 0.5) * w, y + 0.42, d + 0.06)
    const k = noise(i, seed, 3)
    f.g.oval([0x3d5a2d, 0x52703a, 0x68803f][Math.floor(k * 3)], x, h, z, (y > 24 ? 0.85 : 0.5) + k * 0.5, 0.35 + k * 0.4, 0.5, 0, k * 3, 0, true)
  }
}
// Storeys of parked cars behind spandrels: a dark void, edge beams and lamps.
export const deckSkin = (wall: number, floor = 3.2): Skin => ({
  wall: 0x1c1d1f,
  floor,
  band: [wall, 1.15, 0.12],
  pier: [wall, 0.6, 0.16, 8.4],
})
export { noise }
