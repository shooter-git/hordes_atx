import type { Point, World } from './world'
import { avenue, inAvenue } from './avenuePlan'
import rows from './data/westGround.json'
import { byCreekStreet, creekStreet, creekStreetBarrier } from './creekStreets'
import { byConfluence, confluenceBarrier, confluenceDeck } from './confluencePlan'
import { byTerrace, terraceDeck } from './lbjPlan'
import { byLamar, lamarBarrier, lamarDeck } from './lamarPlan'
import { byPark, waterlooBarrier } from './waterlooPlan'
import { bySite, siteBarrier, siteDeck } from './siteYard'
import { byUnion, unionBarrier, unionDeck } from './unionYard'
import { byStadium, stadiumBarrier, stadiumDeck } from './stadiumPlan'
import { bySprings, springsBarrier } from './springsWalls'

// Five streets over lower Shoal Creek. The county raster has no bridge
// decks, so Second Street used to drop ten metres to the water and climb
// out again. Ends come from the City's 2023 "Bridge" outlines, heights
// from the 2017 USGS returns, in metres above the game lake.
export type Span = {
  name: string
  id: string
  // Ends of the walkable strip in Congress Avenue's frame.
  from: Point
  to: Point
  // Stations where the bank gives way to open air.
  open: [number, number]
  // Station and height along the crown.
  profile: Point[]
  road: number
  walk: number
}
const spans: Span[] = [
  {
    name: 'W 2ND ST',
    id: 'second',
    from: [-668, 1216.1],
    to: [-738, 1215.2],
    open: [9, 60],
    profile: [
      [0, 10.8],
      [9, 10.75],
      [34, 10.7],
      [60, 10.5],
      [70, 10.45],
    ],
    road: 5.5,
    walk: 2.7,
  },
  {
    name: 'W CESAR CHAVEZ ST',
    id: 'cesar',
    from: [-684, 1321.2],
    to: [-756, 1319.2],
    open: [14, 60],
    profile: [
      [0, 7],
      [14, 7.02],
      [60, 7],
      [72, 6.9],
    ],
    road: 8,
    walk: 2.5,
  },
  {
    name: 'W 5TH ST',
    id: 'fifth',
    from: [-920, 895.6],
    to: [-1000, 902.2],
    open: [25, 62],
    profile: [
      [0, 9.93],
      [25, 9.92],
      [62, 9.9],
      [80, 9.7],
    ],
    road: 8,
    walk: 2,
  },
  {
    name: 'W 6TH ST',
    id: 'sixth',
    from: [-858, 769.6],
    to: [-930, 765.5],
    open: [23, 52],
    profile: [
      [0, 11.48],
      [23, 11.75],
      [52, 11.75],
      [72, 11.35],
    ],
    road: 8,
    walk: 2.4,
  },
  {
    name: 'WEST AVE',
    id: 'west',
    from: [-825.2, 1012],
    to: [-824.9, 950],
    open: [15, 46],
    profile: [
      [0, 9.72],
      [15, 9.15],
      [46, 9.1],
      [62, 9.3],
    ],
    road: 5.5,
    walk: 2.4,
  },
]

const mix = (a: number, b: number, t: number) => a + (b - a) * t
export class Deck {
  length: number
  dx: number
  dz: number
  start: Point
  bounds: [number, number, number, number]
  constructor(readonly span: Span) {
    const a = (this.start = avenue(...span.from)),
      b = avenue(...span.to)
    this.length = Math.hypot(b[0] - a[0], b[1] - a[1])
    this.dx = (b[0] - a[0]) / this.length
    this.dz = (b[1] - a[1]) / this.length
    const r = 14
    this.bounds = [
      Math.min(a[0], b[0]) - r,
      Math.min(a[1], b[1]) - r,
      Math.max(a[0], b[0]) + r,
      Math.max(a[1], b[1]) + r,
    ]
  }
  near(x: number, z: number) {
    const [a, b, c, d] = this.bounds
    return x >= a && x <= c && z >= b && z <= d
  }
  // Asked for every step of every walker: numbers, not pairs to throw away.
  along(x: number, z: number) {
    return (x - this.start[0]) * this.dx + (z - this.start[1]) * this.dz
  }
  across(x: number, z: number) {
    return (x - this.start[0]) * this.dz - (z - this.start[1]) * this.dx
  }
  local(x: number, z: number): Point {
    return [this.along(x, z), this.across(x, z)]
  }
  at(s: number, d: number): Point {
    return [this.start[0] + s * this.dx + d * this.dz, this.start[1] + s * this.dz - d * this.dx]
  }
  height(s: number) {
    const p = this.span.profile
    for (let i = 1; i < p.length; i++)
      if (s <= p[i][0])
        return mix(p[i - 1][1], p[i][1], Math.max(0, (s - p[i - 1][0]) / (p[i][0] - p[i - 1][0])))
    return p[p.length - 1][1]
  }
  over(s: number) {
    return s > this.span.open[0] && s < this.span.open[1]
  }
  // Inner and outer edges of a footway. Second Street's two walks bow
  // away from the roadway, outside the arches; the rest are level kerbs.
  walkway(s: number): Point {
    const inner = this.inner(s)
    return [inner, inner + this.span.walk]
  }
  inner(s: number) {
    const { road, open, id } = this.span
    if (id !== 'second') return road
    const t = Math.max(0, Math.min(1, (s - open[0]) / (open[1] - open[0])))
    return 6.9 + 3.3 * Math.sin(Math.PI * t) ** 1.25
  }
}
export const decks = spans.map((s) => new Deck(s))
export const secondGuard = 6.15
const clearance = 1.1

function deckAt(x: number, z: number) {
  for (const deck of decks) {
    if (!deck.near(x, z)) continue
    const s = deck.along(x, z)
    if (s < 0 || s > deck.length) continue
    const a = Math.abs(deck.across(x, z)),
      inner = deck.inner(s)
    if (a > inner + deck.span.walk) continue
    if (deck.over(s) && a > 6.85 && a < inner && deck.span.id === 'second') continue
    return deck
  }
}
// The street surface. A walker on the creek trail keeps the ground below.
export function shoalDeck(x: number, z: number, level?: number) {
  const deck = deckAt(x, z)
  // North Lamar's own two bridges, west of the creek, the plainer streets, the walks that pass under them,
  // and far from any creek the raised plaza of the LBJ Library and the stadium's stands.
  if (!deck) return lamarDeck(x, z, level) ?? creekStreet(x, z, level) ?? confluenceDeck(x, z, level) ?? terraceDeck(x, z) ?? stadiumDeck(x, z, level) ?? siteDeck(x, z, level) ?? unionDeck(x, z, level)
  const s = deck.along(x, z),
    y = deck.height(s)
  if (level !== undefined && level < y - clearance && deck.over(s)) return
  return y
}

// Rails along the open sides, and the abutments for anyone underneath.
export function shoalBarrier(x: number, z: number, y: number, r: number) {
  for (const deck of decks) {
    if (!deck.near(x, z)) continue
    const s = deck.along(x, z),
      { open, walk } = deck.span,
      a = open[0],
      b = open[1]
    const side = Math.abs(deck.across(x, z)),
      inner = deck.inner(s),
      outer = inner + walk
    if (y < deck.height(s) - clearance) {
      if (side < outer + r && s > 0 && s < deck.length && (s < a + 0.6 + r || s > b - 0.6 - r))
        return true
      continue
    }
    if (s < a || s > b) continue
    if (Math.abs(side - outer + 0.1) < r) return true
    if (
      deck.span.id === 'second' &&
      (Math.abs(side - secondGuard) < r || Math.abs(side - inner - 0.1) < r)
    )
      return true
  }
  return lamarBarrier(x, z, y, r) || creekStreetBarrier(x, z, y, r) || confluenceBarrier(x, z, y, r) || stadiumBarrier(x, z, y, r) || waterlooBarrier(x, z, y, r) || springsBarrier(x, z, y, r) || siteBarrier(x, z, y, r) || unionBarrier(x, z, y, r)
}
export const byShoal = (x: number, z: number) => byLamar(x, z) || byCreekStreet(x, z) || byConfluence(x, z) || byTerrace(x, z) || byStadium(x, z) || byPark(x, z) || bySprings(x, z) || bySite(x, z) || byUnion(x, z) || decks.some((d) => d.near(x, z))

// The hotel block that was an open pit in the source raster.
export function byFill(x: number, z: number) {
  const [u, v] = inAvenue(x, z)
  return u > -676 && u < -596 && v > 1104 && v < 1230
}

// The county raster also caught the hotel block at Second and Nueces as
// an open excavation down to the lake, taking both streets with it. These vertices put
// back the finished grade; the creek bed itself is left alone.
const corrected = new WeakMap<World, World>()
export function mendGround<W extends World>(world: W): W {
  const t = world.terrain
  if (t.step !== 10 || !world.buildings.some((b) => b.id === '716408')) return world
  const known = corrected.get(world)
  if (known) return known as W
  // Copied at the first height that differs: ground already mended stays one list.
  let heights = t.heights
  for (const [z, ...row] of rows)
    for (let i = 0; i < row.length; i += 2) {
      const c: number = (row[i] - t.x) / t.step,
        r: number = (z - t.z) / t.step,
        at = r * t.cols + c
      if (c < 0 || r < 0 || c >= t.cols || r >= t.rows || heights[at] === row[i + 1]) continue
      if (heights === t.heights) heights = t.heights.slice()
      heights[at] = row[i + 1]
    }
  if (heights === t.heights) return world
  const mended = { ...world, terrain: { ...t, heights } }
  corrected.set(world, mended)
  corrected.set(mended, mended)
  return mended
}
