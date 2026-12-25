import { within, type City } from './city'
import { courses, stream, type Station } from './creekBeds'
import gardens from './data/gardens.json'
import { fountains, pondLevel as palmer, pondOutline } from './longCenterPlan'
import { drum, inPond, pondLevel as inlet } from './waterlooPlan'

// Where there is water to be seen, and how it sounds from a place. The City's
// outline of the lake runs up over its banks and takes in every still inlet, so
// the outline alone says neither that there is water nor how wide it is.
export type Shore = Pick<City, 'world' | 'water' | 'ground' | 'bridge' | 'shoreDistance'>
type Place = { x: number; y: number; z: number }

/** The lake's level, as src/lake.ts draws it. */
export const lakeLevel = 0.064
const unit = (n: number) => Math.max(0, Math.min(1, n))

/** Whether the lake shows here: inside its outline, with the ground under it. */
export function lakeAt(c: Shore, x: number, z: number) {
  if (!c.water(x, z)) return false
  const bed = c.ground(x, z, -0.7),
    deck = c.bridge(x, z, -0.7)
  // Beneath some decks the ground answers with the deck. The lake runs on there.
  if (deck !== undefined && Math.abs(deck - bed) < 0.05) return true
  // The first map's land is drawn a little under the ground that is walked on.
  return bed < lakeLevel + (c.world.zilker?.has(x, z) ? 0 : 0.085)
}
/** The water at a place: its level and its bed. */
export function waterAt(c: Shore, x: number, z: number): { y: number; bed: number } | undefined {
  // The checks of the mix play their sounds without a city.
  if (!c.world) return
  if (lakeAt(c, x, z)) {
    const bed = c.ground(x, z, -0.7)
    return { y: lakeLevel, bed: bed > 0.3 ? -1.6 : bed }
  }
  if (!c.world.creeks?.length) return
  const y = stream(x, z) ?? (inPond(x, z) ? inlet : within(x, z, pondOutline) ? palmer : undefined)
  if (y === undefined) return
  const bed = c.ground(x, z, y - 0.5)
  if (bed < y - 0.03) return { y, bed }
  if (c.bridge(x, z, y - 0.5) !== undefined) return { y, bed: y - 0.2 }
}

// Both looks at the lake are kept in squares, filled in as somebody comes near.
const cell = 2,
  wide = 8,
  side = 32
/** How far out the waves of the open lake are heard, and those of a still creek. */
const far = 22,
  close = 9
/** The squares about one, from the nearest out. */
const rings = Array.from({ length: 31 * 31 }, (_, k) => [(k % 31) - 15, Math.floor(k / 31) - 15])
  .map(([i, j]) => [i, j, Math.hypot(i, j)])
  .sort((a, b) => a[2] - b[2])
class Shores {
  private seen = new Map<number, Uint8Array>()
  private broad = new Map<number, boolean>()
  constructor(private c: Shore) {}
  private wet(i: number, j: number) {
    const key = Math.floor(i / side) * 4096 + Math.floor(j / side)
    let tile = this.seen.get(key)
    if (!tile) this.seen.set(key, (tile = new Uint8Array(side * side)))
    const k = (j & (side - 1)) * side + (i & (side - 1))
    if (!tile[k]) tile[k] = lakeAt(this.c, (i + 0.5) * cell, (j + 0.5) * cell) ? 1 : 2
    return tile[k] === 1
  }
  /** Metres to the nearest water of the lake that shows, and where that is. */
  near(x: number, z: number, reach: number) {
    if (lakeAt(this.c, x, z)) return { d: 0, x, z }
    // The outline can stand a dozen metres up the bank from the water.
    if (!this.c.water(x, z) && this.c.shoreDistance(x, z, reach + 1) > reach) return
    let best = reach + 1,
      at: { x: number; z: number } | undefined
    const I = Math.floor(x / cell),
      J = Math.floor(z / cell)
    // From the middle out, so that the first water met ends the search.
    for (const [i, j, r] of rings) {
      if (r * cell > best + 1.5 * cell) break
      const a = (I + i + 0.5) * cell,
        b = (J + j + 0.5) * cell,
        d = Math.hypot(a - x, b - z)
      if (d < best && this.wet(I + i, J + j)) {
        best = d
        at = { x: a, z: b }
      }
    }
    return at && { d: Math.max(0.1, best - cell / 2), ...at }
  }
  /** 1 by water wide enough for waves, 0 in Barton Creek and the other narrow inlets. */
  open(x: number, z: number) {
    let best = 64
    const I = Math.floor(x / wide),
      J = Math.floor(z / wide)
    for (const [i, j, r] of rings) {
      if (r * wide > best + 1.5 * wide) break
      const a = (I + i + 0.5) * wide,
        b = (J + j + 0.5) * wide,
        d = Math.hypot(a - x, b - z)
      if (d >= best) continue
      const key = (I + i) * 8192 + J + j
      let is = this.broad.get(key)
      if (is === undefined) this.broad.set(key, (is = this.c.water(a, b) && this.c.shoreDistance(a, b, 28) >= 28))
      if (is) best = d
    }
    return unit((62 - best) / 22)
  }
}
const known = new WeakMap<object, Shores>()
const shores = (c: Shore) => {
  let s = known.get(c.world)
  if (!s) known.set(c.world, (s = new Shores(c)))
  return s
}

// Water that runs or falls: the creeks where they stand above the lake, the
// tunnel inlet's wall in Waterloo Park, and the fountains that are drawn playing.
type Run = { x: number; z: number; y: number; loud: number } & Partial<Pick<Station, 'u' | 'v' | 'left' | 'right'>>
const reach = 14
const runs = new Map<number, Run[]>()
const block = (x: number, z: number) => Math.floor(x / 32) * 4096 + Math.floor(z / 32)
const add = (r: Run) => {
  for (const i of [-1, 0, 1])
    for (const j of [-1, 0, 1]) {
      const k = block(r.x + i * 32, r.z + j * 32)
      runs.set(k, [...(runs.get(k) ?? []), r])
    }
}
for (const c of courses)
  c.forEach((p, i) => {
    // Backed up by the lake it stands still.
    if (p.y < 0.25) return
    const fall = c[Math.max(0, i - 3)].y - c[Math.min(c.length - 1, i + 3)].y
    add({ ...p, loud: 0.55 + 0.45 * unit(fall / 0.6) })
  })
const falls: [number, number, number][] = [
  [drum.x, drum.z, drum.r],
  ...fountains.map((p): [number, number, number] => {
    const [x, z] = p.reduce(([a, b], [c, d]) => [a + c / p.length, b + d / p.length], [0, 0])
    return [x, z, 9]
  }),
  ...gardens.fountains.map(([x, z]): [number, number, number] => [x, z, 2.9]),
]

/** Height counts three times over: a bank hides the water at its foot. */
const slant = (d: number, up: number) => Math.hypot(d, 3 * Math.max(0, up))

/** How strongly running water is heard, 0 to 1. */
function running(c: Shore, p: Place) {
  if (!c.world.creeks?.length) return 0
  let best = 0
  for (const r of runs.get(block(p.x, p.z)) ?? []) {
    const e = p.x - r.x,
      f = p.z - r.z,
      along = Math.abs(e * r.u! + f * r.v!) - 2.5,
      across = f * r.u! - e * r.v!
    const d = Math.hypot(Math.max(0, along), Math.max(0, -r.left! - across, across - r.right!))
    if (d < reach) best = Math.max(best, r.loud * unit(1 - slant(d, p.y - r.y - 1) / reach) ** 2)
  }
  for (const [x, z, r] of falls) {
    const d = Math.max(0, Math.hypot(p.x - x, p.z - z) - r)
    if (d < reach) best = Math.max(best, 0.9 * unit(1 - slant(d, p.y - c.ground(x, z, p.y + 3) - 1.5) / reach) ** 2)
  }
  return best
}

/**
 * The water as it is heard from a place. `lake` and `creek` run from 0 to 1,
 * and only the louder of the two sounds. `hz` is the most treble that comes
 * through, and `under` says the head is beneath the surface.
 */
export function waterside(c: Shore, p: Place) {
  const s = shores(c),
    at = s.near(p.x, p.z, far + 1),
    up = p.y - 1.2
  let lake = 0,
    open = 1
  if (at) {
    open = s.open(at.x, at.z)
    const wash = unit(1 - slant(at.d, up) / (close + (far - close) * open)) ** 2,
      // The shore is louder than open water, but a boat hears water mid-channel.
      afloat = at.d ? 0 : 0.63 * unit(1 - (p.y - 1) / 5)
    lake = (0.35 + 0.65 * open) * Math.max(wash, afloat)
    // Out on the water the waves on the bank carry further.
    if (!at.d) lake = (0.35 + 0.65 * open) * Math.max(afloat, wash * unit(1 - c.shoreDistance(p.x, p.z, 65) / 65) ** 2)
  }
  const creek = 0.6 * running(c, p),
    under = !!at && !at.d && p.y + 1.6 < lakeLevel
  return { lake: lake >= creek ? lake : 0, creek: creek > lake ? creek : 0, hz: under ? 400 : 2600 + 3900 * open, under }
}

/**
 * How far off the lake is for its song: 0 out on it or over it, and further the
 * higher the bank. Barton Creek holds a song that is playing but starts none.
 */
export function lakeside(c: Shore, p: Place, range: number) {
  const s = shores(c),
    at = s.near(p.x, p.z, 26),
    d = at ? slant(at.d, at.d ? p.y - 1.2 : 0) : Math.max(26, c.shoreDistance(p.x, p.z, range))
  return at ? d + 30 * (1 - s.open(at.x, at.z)) : d
}
