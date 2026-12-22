import { pier, type Ground } from './lavacaDetails'
import type { Batch, V } from './mesh'
import type { Face } from './frontage'
import { floodBrick, floodWall, litDeck } from './windowGrid'

// Utility brick with its joint: larger than a standard brick, as on many
// public buildings of the seventies.
export const brickWidth = 0.305,
  course = 0.1016
const noise = (a: number, b: number, key: number) => {
  const n = Math.sin(a * 12.9898 + b * 78.233 + key * 4.77) * 43758.5453
  return n - Math.floor(n)
}
type Wall = {
  y: number
  Y: number
  c: number | number[]
  near: boolean
  l?: number
  r?: number
  d?: number
  // Heights where the tone may change: floor lines or window sills.
  rows?: number[]
  // Formed concrete or render in place of brick.
  cast?: boolean
  // Height of a row of fittings that wash this wall after dark.
  lamp?: number
  // Street grade, for the splash line along the foot.
  grade?: Ground
}
/**
 * A wall in panels between movement joints. Each panel has its own tone, so
 * the wall still reads as built up from far enough away to lose the bricks.
 * Returns a brush for the marks that water leaves below sills and copings.
 */
export function weathered(f: Face, w: Wall) {
  const { y, Y, near, l = 0, r = f.length, d = 0, cast, lamp } = w,
    width = r - l,
    shades = Array.isArray(w.c) ? w.c : [w.c],
    [x0, , z0] = f.at(l, 0, d),
    key = x0 * 0.31 + z0 * 0.17 + d
  const cols = Math.max(1, Math.round(width / (near ? 5.4 : 11))),
    rows = [y]
  for (const h of [...(w.rows ?? [])].sort((a, b) => a - b))
    if (h > rows[rows.length - 1] + (near ? 0.7 : 5) && h < Y - 1.5) rows.push(h)
  if (near && Y - rows[rows.length - 1] > 1.7) rows.push(Y - 0.95)
  rows.push(Y)
  const n = rows.length - 1
  const tone = (i: number, j: number) => 0.9 + 0.17 * noise(i, j, key)
  const shade = (i: number, j: number) => shades[Math.floor(noise(j, i + 7, key) * shades.length)]
  // Rain runs over the coping unevenly. The same corner serves both panels.
  const damp = (i: number) => (near ? 0.74 + 0.2 * noise(i, 91, key) : 1)
  const uv = (t: number, h: number): [number, number] =>
    cast
      ? lamp === undefined
        ? [11000 + (t % 190), h]
        : [floodWall + t, h - lamp]
      : lamp === undefined
        ? [1000 + t / brickWidth, h / course]
        : [floodBrick + t / brickWidth, (h - lamp) / course]
  const { g } = f
  const patch = (c: number, corners: [number, number, number][], lift = 0) => {
    const s = g.pos.length / 3
    for (const [t, h, k] of corners) g.vertex(...f.at(t, h, d + lift), c, ...uv(t, h), k)
    g.idx.push(s, s + 1, s + 2, s, s + 2, s + 3)
  }
  // The strip under the coping belongs to the panel below it.
  const panelRow = (j: number) => (near && j === n - 1 && n > 1 && Y - rows[j] < 1.2 ? j - 1 : j)
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < n; j++) {
      const a = l + (width * i) / cols,
        b = l + (width * (i + 1)) / cols,
        q = panelRow(j),
        k = tone(i, q),
        top = j === n - 1
      patch(shade(i, q), [
        [a, rows[j], k],
        [b, rows[j], k],
        [b, rows[j + 1], top ? k * damp(i + 1) : k],
        [a, rows[j + 1], top ? k * damp(i) : k],
      ])
    }
  if (near) {
    // Movement joints, and soil thrown up from the pavement.
    for (let i = 1; i < cols; i++) f.plate(0x6f6151, l + (width * i) / cols, (y + Y) / 2, d + 0.006, 0.022, Y - y)
    if (w.grade)
      for (let i = 0; i < cols; i++) {
        const [a, b] = [l + (width * i) / cols, l + (width * (i + 1)) / cols],
          foot = (t: number) => {
            const [x, , z] = f.at(t, 0, d + 0.2)
            return Math.max(y, w.grade!(x, z) - 0.05)
          },
          k = tone(i, panelRow(0))
        const [A, B] = [foot(a), foot(b)]
        if (Math.max(A, B) > rows[1] - 0.8) continue
        patch(shade(i, panelRow(0)), [
          [a, A, k * 0.66],
          [b, B, k * 0.7],
          [b, B + 0.75, k],
          [a, A + 0.75, k],
        ], 0.007)
      }
  }
  /** A run of dirt from (t, h) down, darkest along its middle. */
  return function stain(t: number, h: number, half: number, drop: number, strength = 0.3) {
    if (!near || t < l || t > r) return
    const i = Math.min(cols - 1, Math.floor(((t - l) / width) * cols)),
      j = panelRow(Math.max(0, rows.findIndex((_, m) => h - 0.01 < rows[m + 1]))),
      a = l + (width * i) / cols + 0.03,
      b = l + (width * (i + 1)) / cols - 0.03
    half = Math.min(half, t - a, b - t)
    const low = Math.max(rows[j] + 0.01, h - drop)
    if (half < 0.05 || h - low < 0.2) return
    const k = tone(i, j),
      c = shade(i, j)
    for (const s of [-1, 1])
      patch(c, [
        [t, low, k],
        [t + s * half, low, k],
        [t + s * half, h, k],
        [t, h, k * (1 - strength)],
      ], 0.009)
  }
}

type Decks = {
  near: boolean
  // Lowest point of the wall, the parking levels from the bottom and the coping.
  foot: number
  floors: number[]
  rise: number
  top: number
  // How far the slabs run in before a real interior or a back wall takes over.
  depth: number
  concrete: number
  back: boolean
  light?: Batch
  grade?: Ground
}
const upstand = 0.92,
  drop = 0.3
/** An open garage elevation with its slabs, beams, lights and parked cars. */
export function openDecks(f: Face, o: Decks) {
  const { near, floors, rise, top, depth, concrete, back, light } = o,
    { g } = f,
    L = f.length,
    n = Math.max(1, Math.round(L / 7.2)),
    key = f.at(0, 0, 0)[0]
  const level = (y: number, a: number, b: number, c: number, tag = 11000, k = 1) => {
    const s = g.pos.length / 3
    for (const [t, d] of [[0, a], [L, a], [L, b], [0, b]]) g.vertex(...f.at(t, y, d), c, tag + (t % 190), d, k)
    g.idx.push(s, s + 1, s + 2, s, s + 2, s + 3)
  }
  const band = (y: number, Y: number, grade?: Ground) => {
    if (!near) return f.plate(concrete, f.m, (y + Y) / 2, 0.09, L, Y - y)
    const stain = weathered(f, { y, Y, d: 0.09, c: concrete, near, cast: true, grade })
    for (let i = 0; i < n; i++)
      if (noise(i, y, key) > 0.35) stain(L * ((i + 0.2 + 0.6 * noise(i, Y, key)) / n), Y - 0.02, 0.3, 0.9, 0.34)
  }
  if (!near) f.plate(0x24282b, f.m, (floors[0] + top) / 2, 0, L, top - floors[0])
  floors.forEach((F, k) => {
    band(k ? F - drop : o.foot, F + upstand, k ? undefined : o.grade)
    if (!near) return
    g.quad(f.at(0, F + upstand, -0.1), f.at(L, F + upstand, -0.1), f.at(L, F + upstand, 0.09), f.at(0, F + upstand, 0.09), concrete)
    // The deck, and the underside of the one above with its beams.
    const ceiling = F + rise - drop
    level(F, 0, -depth, 0x77736a, 11000, 0.62)
    level(ceiling, 0, -depth, 0xa29d92, litDeck, 0.72)
    for (let j = 0; j < 3; j++) f.plate(0x7e8486, f.m, F + upstand + 0.2 + j * 0.27, 0.02, L, 0.024)
    if (!back) return
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * L) / n
      g.quad(f.at(x, ceiling - 0.42, 0), f.at(x, ceiling - 0.42, -depth), f.at(x, ceiling, -depth), f.at(x, ceiling, 0), 0x6d6a62, 1, 1, 0.7)
      f.plate(0x7f7a70, x, (F + ceiling) / 2, -depth * 0.66, 0.46, ceiling - F)
      f.plate(0x474540, x + 0.5, (F + ceiling) / 2, -depth + 0.02, 0.62, ceiling - F)
      const lampX = x + L / n / 2
      if (light && lampX < L - 0.8 && noise(i, F, key) > 0.22) {
        const [a, b] = [lampX - 0.7, lampX + 0.7]
        light.quad(f.at(a, ceiling - 0.05, -2.5), f.at(b, ceiling - 0.05, -2.5), f.at(b, ceiling - 0.05, -2.32), f.at(a, ceiling - 0.05, -2.32), 0xfff0cf)
      }
      if (noise(i, F + 5, key) > 0.72) car(f, x + L / n / 2 - 1.5, F, noise(i, F + 9, key))
    }
  })
  band(floors[floors.length - 1] + rise - drop, top)
  if (near && back)
    for (const F of floors) {
      // Darker towards the floor, where the lamps reach least.
      const s = g.pos.length / 3
      for (const [t, h, k] of [[0, F, 0.45], [L, F, 0.45], [L, F + rise, 0.8], [0, F + rise, 0.8]])
        g.vertex(...f.at(t, h, -depth), 0x5d5a54, litDeck + (t % 190), h, k)
      g.idx.push(s, s + 1, s + 2, s, s + 2, s + 3)
    }
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * L) / n
    if (!near) {
      f.plate(concrete, x, (floors[0] + top) / 2, 0.21, 0.53, top - floors[0])
      continue
    }
    pier(f, concrete, x, 0.533, o.foot, top, 0.246)
    for (const s of [-0.26, 0.26])
      g.quad(f.at(x + s, o.foot, -0.34), f.at(x + s, o.foot, 0), f.at(x + s, top, 0), f.at(x + s, top, -0.34), concrete, 1, 1, 0.6)
  }
}
// What shows of a parked car above the wall: bonnet, glass, roof and one flank.
function car(f: Face, x: number, y: number, seed: number) {
  const c = [0x9c2f2b, 0xc9cbcb, 0x30363d, 0x47607c, 0xe3e2dc, 0x6b6e6f][Math.floor(seed * 6)],
    w = 0.86,
    { g } = f
  const at = (s: number, h: number, d: number): V => f.at(x + s * w, y + h, -d)
  const across = (h: number, d: number, H: number, D: number, col: number, k = 1) =>
    g.quad(at(-k, h, d), at(k, h, d), at(k, H, D), at(-k, H, D), col)
  across(0.35, 0.75, 0.86, 0.82, c)
  across(0.86, 0.82, 1.0, 1.9, c)
  across(1.0, 1.9, 1.46, 2.6, 0x1f282e, 0.84)
  across(1.46, 2.6, 1.46, 3.7, c, 0.84)
  for (const s of [-1, 1]) {
    g.quad(at(s, 0.35, 0.8), at(s, 0.35, 4.4), at(s, 0.98, 4.4), at(s, 0.95, 0.9), c, 1, 1, 0.8)
    g.quad(at(s * 0.93, 0.98, 1.95), at(s * 0.93, 0.98, 4.1), at(s * 0.84, 1.45, 3.7), at(s * 0.84, 1.45, 2.62), 0x1f282e)
  }
}
