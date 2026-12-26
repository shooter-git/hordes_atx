import bank from './data/unionBank.json'
import { inside, over, slab, Yard, type Block, type Look, type Slab, type V, type Wall } from './stadiumKit'
import {
  approach,
  canopy,
  centre,
  type Frame,
  girders,
  holds,
  lake,
  lakeDeck,
  lakeEnds,
  pier,
  piers,
  road,
  roadDeck,
  roadEnds,
  roadGirder,
  roadPiers,
  screen,
  stair,
  stairY,
  terrace,
  treads,
} from './unionPlan'
import type { Point } from './world'

// The railway's two bridges and the walls of its bank as a place to walk: the
// same slabs, walls and blocks hold walkers, vehicles, shots and aircraft.
const slabs: Slab[] = [],
  walls: Wall[] = [],
  blocks: Block[] = []
/** The earth right behind the walls, over the raster that lies lower there. */
export const earth: Slab[] = []
/** The concrete on top of the folded wall. */
export const caps: Slab[] = []
for (const c of bank.cover) {
  const v: V[] = []
  for (let k = 0; k < c.length; k += 3) v.push([c[k], c[k + 1], c[k + 2]])
  earth.push(slab(v, 'turf'))
}
for (let i = 1; i < screen.length; i++) {
  const [p, q] = [screen[i - 1], screen[i]]
  // Two planes to a piece whose corners don't lie in one.
  caps.push(slab([p.face, q.face, q.rear], 'turf'), slab([p.face, q.rear, p.rear], 'turf'))
}
slabs.push(...earth, ...caps)
for (const { p, fence } of holds)
  for (let i = 1; i < p.length; i++) {
    const [a, b] = [p[i - 1], p[i]],
      ends = { a: [a[0], a[2]] as Point, b: [b[0], b[2]] as Point }
    walls.push({ ...ends, lo: [-3, -3], hi: [a[1], b[1]], rail: false, skin: 'none' })
    // Chain link on the wings beside the bridge over the street, not across the track.
    if (fence && Math.max(a[1], b[1]) > 9.5 && !(a[1] > 13.9 && b[1] > 13.9)) walls.push({ ...ends, lo: [a[1] - 0.2, b[1] - 0.2], hi: [a[1] + 1.5, b[1] + 1.5], rail: true, skin: 'none' })
  }

const box = (f: Frame, s0: number, s1: number, d0: number, d1: number): Point[] => [f.at(s0, d0), f.at(s1, d0), f.at(s1, d1), f.at(s0, d1)]
const deck = (f: Frame, s0: number, s1: number, d0: number, d1: number, y: (s: number) => number, look: Look) => {
  const [p, q, r, t] = box(f, s0, s1, d0, d1)
  slabs.push(slab([[p[0], y(s0), p[1]], [q[0], y(s1), q[1]], [r[0], y(s1), r[1]], [t[0], y(s0), t[1]]], look))
}
/** Closed to bodies and shots alike, and high enough to pass under. */
const plate = (f: Frame, s0: number, s1: number, d: number, lo: number, hi: number, rail = false) => walls.push({ a: f.at(s0, d), b: f.at(s1, d), lo: [lo, lo], hi: [hi, hi], rail, skin: 'none' })
const mass = (id: string, p: Point[], lo: number, hi: number) => blocks.push({ id: 'union-' + id, p, lo, hi, skin: 'none', whole: false })

const flat = () => lakeDeck,
  [west, east] = [girders.sides[1], girders.sides[0]],
  /** Where the big girders begin and end. */
  [first, last] = [piers[0], piers[piers.length - 1]]
/** The decks reach a hand's breadth on to the earth at either end. */
const lap = 0.15,
  stops = [lakeEnds[0] - lap, ...piers, lakeEnds[1] + lap]
for (let i = 1; i < stops.length; i++) {
  const [a, b] = [stops[i - 1], stops[i]],
    big = a >= first && b <= last,
    n = Math.max(1, Math.round((b - a) / 15.5))
  for (let k = 0; k < n; k++) {
    const [s, t] = [a + ((b - a) * k) / n, a + ((b - a) * (k + 1)) / n]
    deck(lake, s, t, east - 0.15, west + 0.15, flat, 'floor')
    // Two cables on posts beside the open spans.
    for (const d of [east, west])
      if (big) plate(lake, s, t, d, girders.lo, girders.hi)
      else plate(lake, s, t, d, lakeDeck - 0.3, lakeDeck + 1.15, true)
  }
  if (big) {
    for (const [d, side] of [[east, 'e'], [west, 'w']] as const) mass(`girder-${side}${i}`, box(lake, a, b, d - girders.half, d + girders.half), girders.lo, girders.hi)
    mass(`floor${i}`, box(lake, a, b, east, west), girders.lo + 0.15, lakeDeck - 0.05)
  } else mass(`floor${i}`, box(lake, a + 0.3, b - 0.3, approach.sides[0], approach.sides[1]), approach.lo, lakeDeck - 0.05)
}
/** Round at both ends, as the stream and the masons left them. */
const nose = (f: Frame, s: number, half: number, from: number, to: number): Point[] => {
  const out: Point[] = []
  for (const [d, way] of [[to - half, 1], [from + half, -1]]) for (let k = 0; k <= 4; k++) {
    const a = Math.PI * (k / 4 - 0.5)
    out.push(f.at(s + half * Math.sin(a) * way, d + half * Math.cos(a) * way))
  }
  return out
}
export const pierRing = (s: number, grow = 0) => nose(lake, s, pier.half + grow, pier.from - grow, pier.to + grow)
piers.forEach((s, i) => mass(`pier${i}`, pierRing(s), pier.foot, pier.top))
{
  const { s, d, y, posts } = canopy
  deck(lake, s[0], s[1], d[0], d[1], () => y, 'floor')
  mass('canopy', box(lake, s[0], s[1], d[0], d[1]), y - 0.3, y - 0.05)
  for (const a of posts.s) for (const b of posts.d) mass(`post${a}:${b}`, box(lake, a - 0.08, a + 0.08, b - 0.08, b + 0.08), 5, y - 0.3)
}

{
  const [a, b] = roadEnds,
    half = 1.75,
    bays = [a - lap, ...roadPiers, b + lap]
  for (let i = 1; i < bays.length; i++) {
    const [s, t] = [bays[i - 1], bays[i]]
    deck(road, s, t, centre - half, centre + half, roadDeck, 'floor')
    // A timber along each edge that one can jump, not walk over.
    for (const d of [centre - half + 0.1, centre + half - 0.1]) plate(road, s, t, d, roadDeck(s) - 0.3, roadDeck(s) + 0.62, true)
    mass(`road${i}`, box(road, s + 0.2, t - 0.2, centre - roadGirder.half, centre + roadGirder.half), i === 2 ? roadGirder.lo : roadGirder.ends, roadDeck(s) - 0.05)
  }
  roadPiers.forEach((s, i) => mass(`shaft${i}`, box(road, s - 0.5, s + 0.5, centre - 1.75, centre + 1.75), 4, i ? 11.6 : 11.5))
}

{
  // The stair from Walter Seaholm Drive up to the plaza, with a low wall and a
  // handrail to the street, and the planters along the plaza's edge.
  const { from, wide, end } = terrace,
    line = (s0: number, d0: number, s1: number, d1: number, lo: Point, hi: Point, rail: boolean) => walls.push({ a: stair.at(s0, d0), b: stair.at(s1, d1), lo, hi, rail, skin: 'none' })
  for (let i = 1; i < treads.length; i++) {
    const [[s, y], [t, Y]] = [treads[i - 1], treads[i]]
    deck(stair, s - (i === 1 ? lap : 0), t, -wide - 0.02, 0.1, stairY, 'floor')
    line(s, 0.1, t, 0.1, [-3, -3], [y + 0.35, Y + 0.35], false)
    line(s, 0.1, t, 0.1, [y, Y], [y + 1, Y + 1], true)
  }
  const planted: Point = [terrace.y + 0.75, terrace.y + 0.75],
    foot: Point = [terrace.y - 0.3, terrace.y - 0.3]
  line(from, -0.75, 0, -0.75, foot, planted, true)
  line(0, -0.75, 0, 0.1, foot, planted, true)
  line(0, -wide - 0.75, end - 0.75, -wide - 0.75, foot, planted, true)
  line(0, -wide - 0.75, 0, -wide, foot, planted, true)
  line(end - 0.75, -wide - 0.75, end - 0.75, -7.4, foot, planted, true)
}

export const yard = new Yard([-1674, -1234, 744, 1602], slabs, walls, blocks)
/** What aircraft and shots meet. */
export const unionVolumes = yard.blocks.map(({ id, p, lo, hi }) => ({ id, p, h: hi, underside: lo }))
export const isUnionPart = (id: string) => id.startsWith('union-')
export const byUnion = (x: number, z: number) => yard.shelf(x, z) !== undefined
/** The earth and the concrete behind the walls, with nothing to walk under. */
const earthAt = (x: number, z: number, concrete = true) => {
  let best: number | undefined
  for (const f of yard.shelf(x, z)?.slabs ?? []) {
    if (f.look !== 'turf' || (!concrete && caps.includes(f)) || !inside(x, z, f.p)) continue
    best = Math.max(best ?? -Infinity, over(f, x, z))
  }
  return best
}
// The pieces of earth are rounded to the millimetre: no one falls through a seam.
const seam: Point = [0.004, 0.003]
export const unionEarth = (x: number, z: number) => earthAt(x, z) ?? earthAt(x + seam[0], z + seam[1])
/** The earth alone: a walk before the folded wall is not drawn up on to its top. */
export const unionSoil = (x: number, z: number) => earthAt(x, z, false)
/** Over the open lake the bridge is all there is to stand on. */
const [shore, reach]: Point = [130, 304]
export function unionDeck(x: number, z: number, level?: number) {
  if (!byUnion(x, z)) return
  if (level !== undefined) {
    const soil = unionEarth(x, z),
      floor = yard.deck(x, z, level) ?? yard.deck(x + seam[0], z + seam[1], level)
    // Nobody gets in under the earth, where the raster lies lower, from its side.
    return soil === undefined || (floor !== undefined && floor > soil) ? floor : soil
  }
  const s = lake.of(x, z)[0],
    [t, d] = stair.of(x, z)
  return (s > shore && s < reach) || (t > 0 && t < stair.length && d < 0.1 && d > -terrace.wide) ? yard.deck(x, z) : unionEarth(x, z)
}
export const unionBarrier = (x: number, z: number, y: number, r: number) => yard.barrier(x, z, y, r)
/** Whether nothing can be set down here from above. */
export const unionShut = (x: number, z: number, y: number, r: number) => byUnion(x, z) && yard.barrier(x, z, y, r)
