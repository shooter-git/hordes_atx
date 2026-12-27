import data from './data/roofColours.json'
import type { Building, Point } from './world'
import { isAdded } from './nowPlan'
import { shade, type Batch } from './mesh'

// The colour of every roof, read from the City's aerial photograph of January
// 2025 by pipeline/roof_colours.py: one letter for each building in the order
// of the register, and one for each level where a building's levels differ:
// flat levels in their order, or what lies between pitched wings, the flat
// towers among them and then each wing.
// The photograph is darker and greyer than daylight, so each group has a
// paint of its own here. "." is a roof that trees or shade hide.
const paints: Record<string, number> = {
  k: 0x36373d, d: 0x505056, c: 0x5e5955, g: 0x68666b, h: 0x747983, i: 0x868589, l: 0x9f9d9e, p: 0xbab8b4, w: 0xd8d6d0,
  t: 0x7a7068, s: 0x988f84, y: 0xcdbda6, b: 0x7c675c, x: 0x7d5a4d, o: 0x8d5c4c, r: 0xa8694f, m: 0xb85e55, n: 0x58746b, u: 0x7390ae,
}
const clay = 'xor'
const { roofs, levels, patches } = data as unknown as { roofs: string; levels: Record<string, string>; patches: Record<string, [string, ...number[]][]> }
const letters = new Map<string, string>()
/** Lines the letters up with the register, whose order never changes. */
export function readRoofs(register: Building[]) {
  if (letters.size) return
  let i = 0
  for (const b of register) if (!isAdded(b.id)) letters.set(b.id, roofs[i++] ?? '.')
}
/** What the photograph shows on one level, or on the whole building. */
const letter = (id: string, level?: number) => {
  const own = level === undefined ? undefined : levels[id]?.[level]
  return own && own !== '.' ? own : letters.get(id) ?? '.'
}
export const roofTone = (id: string, level?: number): number | undefined => paints[letter(id, level)]
export const paintOf = (letter: string) => paints[letter] ?? paints.i
/** Rectangles of another material on a flat roof: [letter, height or 0, x, z, x, z, ...]. */
export const patchesOf = (id: string) => patches[id] ?? []
/** Clay tile keeps its courses; a roof of any other colour has none. */
export const isClay = (id: string, level?: number) => clay.includes(letter(id, level))

const area = (p: Point[]) => {
  let sum = 0
  for (let i = 0; i < p.length; i++) sum += p[i][0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * p[i][1]
  return Math.abs(sum) / 2
}
const plain = (c: number) => {
  const s = [16, 8, 0].map((k) => (c >> k) & 255)
  return Math.max(...s) - Math.min(...s) < 34
}
/** Repaints the broad grey roofs of a hand-built block, and keeps a list of
 * them. Awnings, decks, lawns and anything with a colour of its own keep theirs. */
export function roofing(b: Building, street: number, tops: [Point[], number][]) {
  const tone = roofTone(b.id),
    broad = area(b.p) * 0.22
  return (p: Point[], y: number, color: number) => {
    if (y < street + 1.4) return color
    const size = area(p)
    if (size > 250) tops.push([p, y])
    return tone !== undefined && size > broad && y > street + 2.6 && plain(color) ? tone : color
  }
}

// Blocks built by hand before the photograph was read, whose tile or metal had
// a colour of its own that the photograph does not show.
const repainted = new Set(['714471', '732528', '732323', '570947', '611797', '622435', '622265', '633459', '505782', '505907', '677162'])
export const needsPaint = (id: string) => repainted.has(id)
/** Gives everything that faces the sky since vertex `from` the measured colour,
 * lighter and darker as it was. Lawns and leaves stay green, and what lies
 * near the ground, or is small, keeps its own. */
export function repaint(g: Batch, from: number, id: string, street: number) {
  const tone = roofTone(id)
  if (tone === undefined) return
  const { pos, rgb, idx } = g,
    to = shade(tone),
    light = (i: number) => 0.21 * rgb[i * 3] + 0.72 * rgb[i * 3 + 1] + 0.07 * rgb[i * 3 + 2]
  const found = new Map<number, number>()
  let sum = 0,
    all = 0
  let t = idx.length
  while (t > 0 && idx[t - 1] >= from && idx[t - 2] >= from && idx[t - 3] >= from) {
    t -= 3
    const [i, j, k] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3]
    const ax = pos[j] - pos[i], ay = pos[j + 1] - pos[i + 1], az = pos[j + 2] - pos[i + 2],
      bx = pos[k] - pos[i], by = pos[k + 1] - pos[i + 1], bz = pos[k + 2] - pos[i + 2]
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx,
      size = Math.hypot(nx, ny, nz)
    if (size < 3 || ny < size * 0.35 || Math.min(pos[i + 1], pos[j + 1], pos[k + 1]) < street + 2.6) continue
    if (rgb[i + 1] > rgb[i] * 1.04) continue
    for (const v of [i, j, k]) {
      const l = light(v / 3)
      found.set(v, l)
      sum += l * size
      all += size
    }
  }
  const mean = sum / all
  for (const [v, l] of found) {
    const k = Math.min(1.3, Math.max(0.7, l / mean))
    for (let c = 0; c < 3; c++) rgb[v + c] = to[c] * k
  }
}
