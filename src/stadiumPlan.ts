import type { Point } from './world'
import { booths } from './groundsPlan'
import { corners as rectangle } from './sportsPlan'
import { pieces, slab, Track, upto, Yard, type Bank, type Block, type End, type Hole, type Look, type Skin, type Slab, type V, type Wall } from './stadiumKit'

// Darrell K Royal-Texas Memorial Stadium, to walk in: the field, the horseshoe
// of 1924 to 2008 with its concourses, upper decks and ramps, and the south end
// of 2021. Heights and lines of the horseshoe are measured in the 2017 flight,
// the south end in the City's aerial of 2025 and photographs; what lies out of
// sight of both is inferred: docs/stadium.md. Levels are metres above the lake.
export const bowl = '655373',
  southEnd = '504014'
export const field = 30.25,
  low = 35.2,
  mid = 45.1,
  east = 44.2,
  high = 62.85,
  west = 65.4

// The two sides and the north end of the field, and which way is out.
const SW: Point = [674.8, -930],
  NW: Point = [686.6, -1057.25],
  NE: Point = [760.7, -1051.1],
  SE: Point = [750.1, -923.2]
const away = { w: [-0.9957, -0.0926], n: [0.0824, -0.9966], e: [0.9966, 0.0824] }
const rib = (p: Point, d: number[]) => ({ x: p[0], z: p[1], dx: d[0], dz: d[1] })
const facets = 6
const fan = (p: Point, from: number[], to: number[]) => {
  const a = Math.atan2(from[1], from[0]),
    b = Math.atan2(to[1], to[0])
  return Array.from({ length: facets - 1 }, (_, i) => {
    const t = a + ((((b - a + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) * (i + 1)) / facets
    return rib(p, [Math.cos(t), Math.sin(t)])
  })
}
export const ring = new Track([
  rib(SW, away.w),
  rib(NW, away.w),
  ...fan(NW, away.w, away.n),
  rib(NW, away.n),
  rib(NE, away.n),
  ...fan(NE, away.n, away.e),
  rib(NE, away.e),
  rib(SE, away.e),
])
export const corner = { nw: 1, n: 1 + facets, ne: 2 + facets, e: 2 + 2 * facets, end: 3 + 2 * facets }
const span = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]),
  Lw = span(SW, NW),
  Ln = span(NW, NE),
  Le = span(SE, NE)
/** Metres north along the west side, east along the north end, north along the east side. */
export const alongW = (s: number) => s / Lw,
  alongN = (s: number) => corner.n + s / Ln,
  alongE = (s: number) => corner.end - s / Le
/** Where the two sides are cut off towards the south. */
export const cutW: End = (d) => alongW(d < 39 ? 13.83 - 0.487 * d : -5.2 - 0.09 * (d - 39)),
  cutE: End = (d) => alongE(d < 39 ? 13.94 - 0.509 * d : -5.9 - 0.095 * (d - 39)),
  cutHigh: End = (d) => alongE(1.05 - 0.15 * (d - 51.5))
// The north tier with its cross aisle starts a third of the way round the corner, the upper deck half way.
const tier = 3.3,
  half = 4

// The west deck is a wing of its own, on a gentle arc.
const fronts: Point[] = [[643.6, -931.6], [641, -950], [639, -970], [638.4, -990], [639.6, -1010], [642.9, -1030], [647.6, -1050], [654.4, -1071.4]]
export const backs: Point[] = [[604.5, -924.5], [602.4, -942], [600.4, -963], [599.2, -984], [599.8, -1006], [602.4, -1029], [608, -1055], [617.1, -1086.5]]
const between = (a: Point[], b: Point[]) => new Track(a.map((p, i) => rib(p, [b[i][0] - p[0], b[i][1] - p[1]])))
/** d runs from 0 at its front rail to 1 at its back. */
export const wing = between(fronts, backs)
const wingFoot = 58.1,
  wingTop = 81
/** The south stand, from its front row to the concourse behind it. */
const feet: Point[] = [[678.6, -934.2], [682, -931.6], [687, -930.9], [694.5, -930.6], [712.6, -929.6], [731, -928.2], [738.6, -927], [743, -927.2], [746.4, -929]],
  heels: Point[] = [[651.5, -928.6], [657.5, -918], [667, -911], [684.5, -906], [712, -902.6], [740.5, -902], [756.5, -905], [765.5, -911.5], [772.5, -919.5]]
export const south = between(feet, heels)
export const curb = 33.4

// Seats. Rows are counted from published row numbers, their rake is measured.
export const banks: Record<'front' | 'rake' | 'corner' | 'side' | 'tier' | 'rail' | 'deck' | 'wing' | 'south', Bank> = {
  front: { track: ring, from: cutW, to: cutE, d: [0.8, 14], y: [32.2, 36], rows: 21, holes: [], look: 'bench' },
  rake: { track: ring, from: cutW, to: cutE, d: [14, 38], y: [36, mid], rows: 38, holes: [], look: 'bench' },
  corner: { track: ring, from: corner.nw, to: tier, d: [38, 50], y: [mid, 50.1], rows: 19, holes: [], look: 'bench' },
  side: { track: ring, from: corner.e, to: cutE, d: [38, 50], y: [mid, 50.1], rows: 19, holes: [], look: 'bench' },
  tier: { track: ring, from: tier, to: corner.e, d: [40.5, 50], y: [46.6, 50.2], rows: 14, holes: [], look: 'club' },
  rail: { track: ring, from: half, to: cutHigh, d: [50.5, 53], y: [61.2, high], rows: 4, holes: [], look: 'chair' },
  deck: { track: ring, from: half, to: cutHigh, d: [55.5, 69], y: [64.6, 72.6], rows: 20, holes: [], look: 'bench' },
  wing: { track: wing, from: 0, to: 7, d: [0, 1], y: [wingFoot, wingTop], rows: 55, holes: [], look: 'bench' },
  south: { track: south, from: 0, to: 8, d: [0, 1], y: [curb, mid], rows: 30, holes: [], look: 'chair', parts: 6 },
}
export const level = ({ d, y }: Bank, at: number) => y[0] + ((y[1] - y[0]) * (at - d[0])) / (d[1] - d[0])
const sideW = (d: number): Point => ring.at(upto(cutW, d), d),
  sideE = (d: number): Point => ring.at(upto(cutE, d), d)
const floors: Bank[] = [],
  slabs: Slab[] = [],
  walls: Wall[] = [],
  blocks: Block[] = []
const floor = (track: Track, from: End, to: End, d: Point, y: number | Point, holes: Hole[] = [], look: Look = 'floor') => {
  floors.push({ track, from, to, d, y: typeof y === 'number' ? [y, y] : y, rows: 0, holes, look })
}
const plate = (p: V[], look: Look = 'floor') => slabs.push(slab(p, look))
const flat = (p: Point[], y: number, look: Look = 'floor') => plate(p.map(([x, z]): V => [x, y, z]), look)
const upright = (a: Point, b: Point, lo: number | Point, hi: number | Point, skin: Skin = 'concrete', rail = false) => {
  walls.push({ a, b, lo: typeof lo === 'number' ? [lo, lo] : lo, hi: typeof hi === 'number' ? [hi, hi] : hi, rail, skin })
}
const guard = 1.07
const rails = (a: Point, b: Point, y: number | Point) => {
  const lo: Point = typeof y === 'number' ? [y, y] : y
  upright(a, b, lo, [lo[0] + guard, lo[1] + guard], 'none', true)
}
/** A wall along the track at one distance, with openings. */
function screen(track: Track, from: End, to: End, d: number, gaps: Point[], put: (a: Point, b: Point, t: number, T: number) => void) {
  const last = upto(to, d)
  let t = upto(from, d)
  const run = (end: number) => {
    while (t < end - 1e-6) {
      const next = Math.min(end, Math.floor(t + 1e-9) + 1)
      put(track.at(t, d, track.sector(t + 1e-9)), track.at(next, d, track.sector(t + 1e-9)), t, next)
      t = next
    }
  }
  for (const [a, b] of [...gaps].sort((p, q) => p[0] - q[0])) {
    if (b <= t || a >= last) continue
    run(a)
    t = b
  }
  run(last)
}
/** The stretch of the track as wide as a passage, about a measured place. */
const opening = (track: Track, [x, z]: Point, d: number, wide: number): Point => {
  const spot = track.find(x, z, track === ring ? 90 : 1.2)
  if (!spot) throw new Error(`no seat near ${x},${z}`)
  const i = track.sector(spot[0]),
    [a, b] = [track.at(i, d, i), track.at(i + 1, d, i)],
    h = wide / 2 / span(a, b)
  return [spot[0] - h, spot[0] + h]
}
/** A tunnel out of the seats: its floor, both cheeks and the wall over its mouth. */
export type Mouth = { track: Track; t: Point; d: Point; y: number; bank: Bank }
export const mouths: Mouth[] = []
function mouth(list: Bank[], t: Point, d: Point, y: number) {
  const bank = list[list.length - 1],
    { track } = bank,
    top = (at: number) => level(list.find((b) => at >= b.d[0] - 1e-6 && at <= b.d[1] + 1e-6) ?? bank, at)
  for (const b of list) b.holes.push({ t, d })
  floor(track, t[0], t[1], d, y)
  for (const at of t) {
    const [a, b] = [track.at(at, d[0]), track.at(at, d[1])]
    upright(a, b, y, [Math.max(y, top(d[0])), top(d[1])])
    rails(a, b, [Math.max(y, top(d[0])), top(d[1])])
  }
  const y1 = top(d[1])
  screen(track, t[0], t[1], d[1], [], (a, b) => {
    upright(a, b, y1 - 0.45, y1)
    rails(a, b, y1)
  })
  mouths.push({ track, t, d, y, bank })
}
/** Steps up through the front of a tier, from the aisle before it. */
export const steps: { track: Track; t: Point; d: Point; y: Point }[] = []
function climb(bank: Bank, t: Point, from: number, to: number, y: number) {
  bank.holes.push({ t, d: [bank.d[0], to] })
  const up: Point = [y, level(bank, to)]
  floor(bank.track, t[0], t[1], [from, to], up, [], 'stair')
  steps.push({ track: bank.track, t, d: [from, to], y: up })
  for (const at of t) {
    const a = bank.track.at(at, bank.d[0]),
      b = bank.track.at(at, to),
      s = up[0] + ((up[1] - up[0]) * (bank.d[0] - from)) / (to - from)
    upright(a, b, [y, y], [Math.max(s, bank.y[0]), up[1]])
  }
}

// ---- The field, its wall and the ways down to it -------------------------------------------
const S0: Point = [675.4, -936.3],
  S1: Point = [750.6, -930.1]
flat([S0, NW, NE, S1], field, 'turf')
/** The way for lorries and the band, under the north stand to the gate between the square towers. */
export const tunnel = { t: [alongN(31.5), alongN(43.5)] as Point, notch: 12, out: 58 }
for (const b of [banks.front]) b.holes.push({ t: tunnel.t, d: [0, tunnel.notch] })
for (const at of tunnel.t) {
  const [a, b] = [ring.at(at, 0.4), ring.at(at, tunnel.notch)],
    y: Point = [32.2, level(banks.front, tunnel.notch)]
  upright(a, b, field - 1, y, 'pad')
  rails(a, b, y)
  upright(b, ring.at(at, tunnel.out), field - 1, low - 0.4)
}
screen(ring, tunnel.t[0], tunnel.t[1], tunnel.notch, [], (a, b) => {
  const y = level(banks.front, tunnel.notch)
  upright(a, b, low - 0.4, y + 0.3)
  rails(a, b, y)
})
floor(ring, tunnel.t[0], tunnel.t[1], [0, 24], field)
floor(ring, tunnel.t[0], tunnel.t[1], [24, tunnel.out + 2], [field, 31.3])
/** Steps from the side lines up to the first row. */
const wallGaps: Point[] = [tunnel.t]
for (const t of [...[24, 52, 80, 108].map(alongW), ...[9, 65].map(alongN), ...[108, 80, 52, 26].map(alongE)]) {
  const w = 1.1 / (t < 1 ? Lw : t > corner.e ? Le : Ln),
    gap: Point = [t - w, t + w],
    d: Point = [-3.6, 1.2],
    y: Point = [field, level(banks.front, 1.2)]
  floor(ring, gap[0], gap[1], d, y, [], 'stair')
  steps.push({ track: ring, t: gap, d, y })
  for (const at of gap) {
    const [a, b] = [ring.at(at, d[0]), ring.at(at, 0.4)],
      top = y[0] + ((y[1] - y[0]) * (0.4 - d[0])) / (d[1] - d[0])
    upright(a, b, field - 0.5, [field, top])
    rails(a, b, [field, top])
  }
  wallGaps.push(gap)
}
screen(ring, cutW, cutE, 0.4, wallGaps, (a, b) => {
  upright(a, b, field - 0.5, 32.25, 'pad')
  rails(a, b, 32.25)
})

// ---- Tunnels into the seats, at their measured places --------------------------------------
const into = (list: Bank[], places: Point[], d: Point, y: number, wide = 3.2) => places.map((p) => {
  const t = opening(list[0].track, p, (d[0] + d[1]) / 2, wide)
  mouth(list, t, d, y)
  return t
})
const lower: Point = [11.3, 18.6]
const lowerW = into([banks.front, banks.rake], [[668.5, -1061], [667, -1046], [666, -1027.5], [664, -1009], [662.5, -990], [661, -971], [659, -952]], lower, low),
  lowerN = into([banks.front, banks.rake], [[678, -1072], [694, -1075], [741, -1071.4], [756, -1069], [771, -1064]], lower, low),
  lowerE = into([banks.front, banks.rake], [[778, -1048.5], [777, -1036.5], [775, -1018], [773, -999], [772, -980], [770, -961], [768, -942]], lower, low)
const club: Point[] = [[662, -1092], [678, -1098], [696, -1099], [715, -1097], [738, -1094.5], [757, -1093], [774, -1089], [789, -1081], [798, -1067]]
const clubs = into([banks.tier], club, [40.5, 44], mid)
const upperE = into([banks.rake, banks.side], [[800, -1034.5], [798, -1015.5], [796, -997], [795, -978], [793, -959], [792, -940], [790, -921]], [35.6, 42], east)
const decks = into([banks.deck], [[664, -1111], [687, -1115], [707, -1113], [728, -1111], [749, -1109], [769, -1107], [789, -1099], [807, -1082], [815, -1064], ...[116, 98, 80, 62, 44, 26, 9].map((s): Point => ring.at(alongE(s), 60))], [55.5, 58.4], high)
const wingMouth: Point = [0.33, 0.45]
const wings = into([banks.wing], [[638, -1069], [632, -1053], [628, -1036.5], [624.5, -1019.5], [622.5, -1002.5], [622, -985.5], [622, -968.5], [623.5, -951.5], [626, -934.5]], wingMouth, west)
const southFoot = (low - curb) / (mid - curb)
const souths = into([banks.south], [[690.5, -924], [702, -923.4], [723, -922], [735, -921]], [southFoot, 0.4], low, 2.6)
// Steps from the cross aisles into the rows behind them, beside every other tunnel.
const beside = (t: Point, k: number): Point => {
  const w = t[1] - t[0]
  return k > 0 ? [t[1] + 0.35 * w, t[1] + 0.95 * w] : [t[0] - 0.95 * w, t[0] - 0.35 * w]
}
clubs.forEach((t, i) => climb(banks.tier, beside(t, i % 2 ? 1 : -1), 39.1, 42.9, mid))
decks.forEach((t, i) => climb(banks.deck, beside(t, i % 2 ? 1 : -1), 54, 58, high))

// ---- Concourses ----------------------------------------------------------------------------
// The lowest one, under the seats all round.
const deepW = 36,
  deepN = 58
floor(ring, cutW, corner.nw, [lower[1], deepW], low)
floor(ring, corner.nw, corner.e, [lower[1], deepN], low)
floor(ring, corner.e, cutE, [lower[1], deepW], low)
screen(ring, cutW, cutE, lower[1], [...lowerW, ...lowerN, ...lowerE, tunnel.t], (a, b) => upright(a, b, field - 1, 37.4))
screen(ring, tunnel.t[0], tunnel.t[1], lower[1], [], (a, b) => upright(a, b, low - 0.5, 37.4))
/** Doors through its outer wall: to the covered court in the north, and by passages to San Jacinto Boulevard. */
export const passages: Point[] = [[29, 34.4], [94, 99.4]]
const courtDoors: Point[] = [[4, 0.1], [corner.n + 0.13, 0.05], [corner.ne - 0.1, 0.05], [corner.ne + 3, 0.1]].map(([t, w]) => [t - w, t + w])
screen(ring, cutW, corner.nw, deepW, passages.map(([a, b]): Point => [alongW(a), alongW(b)]), (a, b) => upright(a, b, field - 1, mid - 0.5))
screen(ring, corner.nw, corner.e, deepN, courtDoors, (a, b, t, T) => {
  const under = t < tunnel.t[1] && T > tunnel.t[0]
  // The tunnel leaves beneath this floor.
  if (!under) return upright(a, b, field - 1, mid - 0.5)
  screen(ring, t, T, deepN, [tunnel.t], (p, q) => upright(p, q, field - 1, mid - 0.5))
  screen(ring, tunnel.t[0], tunnel.t[1], deepN, [], (p, q) => upright(p, q, low - 0.5, mid - 0.5))
})
screen(ring, corner.e, cutE, deepW, [], (a, b) => upright(a, b, field - 1, east - 0.5))
for (const t of [corner.nw, corner.e]) upright(ring.at(t, deepW), ring.at(t, deepN), field - 1, mid - 0.5)
/** Ground outside the doors of the north court, as the terrain has it. */
export const courtGround = [28.6, 30.7, 32.4, 36.2]
courtDoors.forEach(([a, b], i) => {
  const y = courtGround[i],
    run = Math.max(3, Math.abs(low - y) * 1.9)
  floor(ring, a, b, [deepN, deepN + run], [low, y], [], 'stair')
  steps.push({ track: ring, t: [a, b], d: [deepN, deepN + run], y: [low, y] })
  for (const t of [a, b]) {
    upright(ring.at(t, deepN), ring.at(t, deepN + run), Math.min(y, low) - 1, [low, y])
    rails(ring.at(t, deepN), ring.at(t, deepN + run), [low, y])
  }
})

// The middle one: behind the west seats, under the club in the north, at street level in the east.
const backW = 56,
  screenW = 38.8,
  wallN = 44,
  wallE = 42
/** How far the middle and the upper floor reach out, by stretches of the track. */
export const reach: [End, End, number][] = [
  [corner.nw, corner.ne + 4.4, 72.6],
  [corner.ne + 4.4, corner.e, 69.2],
  [corner.e, alongE(116), 69.2],
  [alongE(116), alongE(73), 71.2],
  [alongE(73), alongE(-1.9), 75],
]
floor(ring, cutW, corner.nw, [38, backW], mid)
floor(ring, tier, corner.e, [38, 40.5], mid)
const slope = alongE(Le - 12.4),
  rise = alongE(6)
const eastLevel = (t: number) => (t < slope ? mid + ((east - mid) * (t - corner.e)) / (slope - corner.e) : t > rise ? east + ((mid - east) * (t - rise)) / (alongE(-1.9) - rise) : east)
for (const [a, b, d] of reach) {
  if (upto(a, 0) < corner.e) floor(ring, a, b, [upto(a, 0) < corner.ne + 4 || upto(b, 0) <= corner.e ? wallN : wallE, d], mid)
  else {
    // It falls a little from the north to the level of the street in the east, and rises again to the south.
    const cuts = [upto(a, 0), ...[slope, rise].filter((t) => t > upto(a, 0) && t < upto(b, 0)), upto(b, 0)]
    for (let i = 1; i < cuts.length; i++) {
      const [t, T] = [cuts[i - 1], cuts[i]],
        [y, Y] = [eastLevel(t), eastLevel(T)],
        v = [ring.at(t, wallE), ring.at(T, wallE), ring.at(T, d), ring.at(t, d)]
      if (y === Y) floor(ring, t, T, [wallE, d], y)
      else plate([[v[0][0], y, v[0][1]], [v[1][0], Y, v[1][1]], [v[2][0], Y, v[2][1]], [v[3][0], y, v[3][1]]], 'ramp')
    }
  }
}
floor(ring, alongE(-1.9), cutE, [wallE, 60], mid)
screen(ring, cutW, corner.nw, screenW, [...[[666, -1046], [666, -1027.5], [664, -1009], [662.5, -990], [661, -971], [659, -952]].map((p) => opening(ring, p as Point, screenW, 4.4))], (a, b) => upright(a, b, mid, 49.9))
upright(ring.at(corner.nw, screenW), ring.at(corner.nw, wallN), mid, 49.9)
screen(ring, corner.nw, corner.e, wallN, clubs, (a, b) => upright(a, b, mid - 0.4, 47.6))
upright(ring.at(corner.e, wallE), ring.at(corner.e, wallN), mid - 0.4, 47)
screen(ring, corner.e, cutE, wallE, upperE, (a, b) => upright(a, b, east - 0.4, 46.5))
screen(ring, tier, corner.e, 40.5, banks.tier.holes.map((h) => h.t), (a, b) => upright(a, b, mid, 46.6))
upright(ring.at(tier, 40.5), ring.at(tier, 50), mid, [46.6, 50.2])
const porchN = 4
screen(ring, alongW(porchN), corner.nw, backW, [], (a, b) => upright(a, b, mid - 1, 49.9))
export const porch: Point[] = [ring.at(alongW(porchN), backW - 0.1), sideW(backW - 0.1), [603.4, -921.6], [595.4, -922.6], ring.at(alongW(porchN + 0.05), 80.5)]
flat(porch, mid)
upright(ring.at(corner.nw, backW), ring.at(corner.nw, 72.6), 20, 60.7)

// ---- The upper decks -----------------------------------------------------------------------
floor(ring, half, cutHigh, [53, 55.5], high)
for (const [a, b, d] of reach) floor(ring, upto(a, 0) < half ? half : a, b, [58.4, d], high)
screen(ring, half, cutHigh, 50.5, [], (a, b) => {
  upright(a, b, 59.6, 61.2)
  rails(a, b, 61.2)
})
screen(ring, half, cutHigh, 55.5, banks.deck.holes.map((h) => h.t), (a, b) => upright(a, b, high, 64.6))
screen(ring, half, cutHigh, 58.4, decks, (a, b) => upright(a, b, high - 0.4, 65.9))
screen(ring, half, cutHigh, 69, [], (a, b) => {
  upright(a, b, 71.9, 73.7)
})
for (const [t, k] of [[half, 1], [corner.end, 0]] as const) {
  const p = (d: number) => ring.at(k ? t : upto(cutHigh, d), d)
  upright(p(55.5), p(69), [high, 65.4], [64.6, 72.6])
  rails(p(55.5), p(69), [64.6, 72.6])
  if (!k) rails(p(50.5), p(55.5), [61.2, high])
}
rails(ring.at(half, 50.5), ring.at(half, 53), [61.2, high])
// The platform at the north-west corner, and from it the steps to the west deck's concourse.
export const platform: Point[] = [[653.4, -1097.4], [641.9, -1114.8], [624.4, -1096.3], [639.8, -1081.6]]
flat(platform, high)
const wingIn = 0.45,
  behind = 6.4
const rear = (t: number): Point => {
  const i = wing.sector(t),
    a = wing.at(t, 0, i),
    b = wing.at(t, 1, i),
    l = span(a, b)
  return [b[0] + ((b[0] - a[0]) / l) * behind, b[1] + ((b[1] - a[1]) / l) * behind]
}
for (let i = 0; i < 7; i++) flat([wing.at(i, wingIn, i), wing.at(i + 1, wingIn, i), ...(i ? [rear(i + 1), rear(i)] : [wing.at(1, 1, 0), wing.at(0, 1, 0)])], west)
/** From the platform up to it. */
const bridge = { a: [[636.5, -1084.7], [633.4, -1087.7]] as Point[], b: [[631.4, -1080.6], [627.6, -1082.2]] as Point[] }
plate([[...at2(bridge.a[0], high)], [...at2(bridge.a[1], high)], [...at2(bridge.b[1], west)], [...at2(bridge.b[0], west)]], 'stair')
function at2([x, z]: Point, y: number): V {
  return [x, y, z]
}
for (const k of [0, 1]) rails(bridge.a[k], bridge.b[k], [high, west])
/** A rail along a line, open where something joins it. */
function edge(a: Point, b: Point, y: number, gaps: Point[] = [], skin: Skin | null = null) {
  const at = (t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
  let t = 0
  for (const [p, q] of [...gaps, [1, 1] as Point]) {
    if (p > t + 1e-4) {
      if (skin) upright(at(t), at(p), y - 0.5, y + guard, skin)
      else rails(at(t), at(p), y)
    }
    t = Math.max(t, q)
  }
}
const part = (a: Point, b: Point, p: Point) => ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / span(a, b) ** 2
edge(platform[3], platform[2], high, [[part(platform[3], platform[2], bridge.a[0]), part(platform[3], platform[2], bridge.a[1])]])
edge(platform[2], platform[1], high)
edge(platform[3], platform[0], high)
edge(wing.at(1, 1, 0), rear(1), west, [], 'white')
const wingN: [Point, Point] = [wing.at(7, wingIn, 6), rear(7)]
edge(...wingN, west, [[part(...wingN, bridge.b[0]), part(...wingN, bridge.b[1])]])
for (let i = 0; i < 7; i++) {
  if (i) edge(rear(i), rear(i + 1), west, [], 'white')
  const [a, b] = [wing.at(i, 1, i), wing.at(i + 1, 1, i)]
  upright(a, b, 80.4, 82.1, 'white')
  const [p, q] = [wing.at(i, 0, i), wing.at(i + 1, 0, i)]
  upright(p, q, 56.2, wingFoot, 'white')
  rails(p, q, wingFoot)
}
screen(wing, 0, 7, wingIn, wings, (a, b) => upright(a, b, west - 0.5, 68))
for (const i of [0, 7]) {
  const [p, q] = [wing.at(i, 0), wing.at(i, 1)]
  upright(p, q, [56.2, 78], [wingFoot, wingTop], 'white')
  rails(p, q, [wingFoot, wingTop])
}
// ---- The ramps -----------------------------------------------------------------------------
/**
 * Two lanes side by side between a round tower and the deck, falling 4.4 m each
 * time round, as measured: 62.8, 58.4, 54.0, 49.6, 45.2 and so on to the street.
 */
export type Stack = { id: string; at: Point; u: Point; n: Point; half: number; land: number; tower: number; turns: number; ground: number; joins: number[]; top: number; fall: number; lane: number }
const ramps: Omit<Stack, 'top' | 'fall' | 'lane'>[] = [
  { id: 'nw', at: [678.15, -1134.4], u: [-0.9966, -0.0824], n: [0.0824, -0.9966], half: 14.5, land: 4.6, tower: 5.5, turns: 7, ground: 30.7, joins: [0, 4] },
  { id: 'ne', at: [781.2, -1126.1], u: [0.9966, 0.0824], n: [0.0824, -0.9966], half: 16, land: 3.5, tower: 5.5, turns: 6, ground: 33.3, joins: [0, 4] },
  { id: 'e', at: [832, -1073], u: [0.0824, -0.9966], n: [0.9966, 0.0824], half: 11, land: 4.6, tower: 5.5, turns: 5, ground: 39.8, joins: [0, 4] },
  { id: 'se', at: [810.8, -902], u: [-0.28, 0.96], n: [0.96, 0.28], half: 8.5, land: 6.6, tower: 4.5, turns: 5, ground: 39.2, joins: [0, 4] },
]
// Behind the west deck's south end a stair of the same kind joins the middle floor to the upper one.
const [stairE, stairF] = [backs[0], backs[1]],
  stairU: Point = [(stairF[0] - stairE[0]) / span(stairE, stairF), (stairF[1] - stairE[1]) / span(stairE, stairF)],
  stairN: Point = [stairU[1], -stairU[0]]
export const stacks: Stack[] = [
  ...ramps.map((s) => ({ ...s, top: high - 0.05, fall: 4.4, lane: 1.75 })),
  {
    id: 'stair', at: [stairE[0] + stairU[0] * 8 + stairN[0] * 3.15, stairE[1] + stairU[1] * 8 + stairN[1] * 3.15], u: stairU, n: stairN,
    half: 5, land: 2.6, tower: 2.2, turns: 4, ground: mid, joins: [0], top: west, fall: (west - mid) / 4, lane: 1.5,
  },
]
export const onStack = (s: Stack, a: number, b: number): Point => [s.at[0] + s.u[0] * a + s.n[0] * b, s.at[1] + s.u[1] * a + s.n[1] * b]
for (const s of stacks) {
  const at = (a: number, b: number) => onStack(s, a, b),
    h = s.half,
    W = s.lane * 2,
    steep = s.id === 'stair' ? 'stair' : 'ramp'
  for (let k = 0; k < s.turns; k++) {
    const top = s.top - s.fall * k,
      turn = top - s.fall / 2,
      last = k === s.turns - 1,
      foot = last ? s.ground : top - s.fall,
      base = last ? s.ground - 1.5 : null
    const lay = (p: Point[], y: number[], look: Look) => plate(p.map(([x, z], i): V => [x, y[i], z]), look)
    lay([at(-h, -W), at(h, -W), at(h, 0), at(-h, 0)], [top, turn, turn, top], steep)
    lay([at(h, 0), at(-h, 0), at(-h, W), at(h, W)], [turn, foot, foot, turn], steep)
    lay([at(h, -W), at(h + s.tower, -W), at(h + s.tower, W), at(h, W)], [turn, turn, turn, turn], 'floor')
    // One that joins a floor goes on a little way over it.
    const over = s.joins.includes(k) ? 0.5 : 0
    lay([at(-h - s.land, -W - over), at(-h, -W - over), at(-h, W + over), at(-h - s.land, W + over)], [top, top, top, top], 'floor')
    // Parapets: outer lane, between the lanes, inner lane, the tower's three sides, the landing's end.
    const parapet = (a: Point, b: Point, y: number, Y: number) => upright(a, b, base === null ? [y - 0.35, Y - 0.35] : [base, base], [y + guard, Y + guard])
    parapet(at(h, W), at(-h, W), turn, foot)
    parapet(at(-h, 0), at(h, 0), top, turn)
    parapet(at(h, 0), at(-h, 0), turn, foot)
    parapet(at(-h, -W), at(h, -W), top, turn)
    parapet(at(h, -W), at(h + s.tower, -W), turn, turn)
    parapet(at(h + s.tower, -W), at(h + s.tower, W), turn, turn)
    parapet(at(h + s.tower, W), at(h, W), turn, turn)
    const side = (a: Point, b: Point) => upright(a, b, top - 0.35, top + guard)
    if (!s.joins.includes(k)) {
      side(at(-h - s.land, W), at(-h, W))
      side(at(-h - s.land, -W), at(-h, -W))
      side(at(-h - s.land, -W), at(-h - s.land, W))
    }
    if (k === 0) side(at(-h, 0), at(-h, W))
    if (last) upright(at(-h, -W), at(-h, 0), s.ground - 1.5, top - 0.4)
  }
}

// ---- The bay between the square towers, and the corner by the east lifts -------------------
export const bay: Point[] = [ring.at(alongN(22), 72.5), ring.at(alongN(55.6), 72.5), [749, -1136.1], [714.5, -1138.9]]
const gate27: Point[] = [[827.3, -1058.6], [834.2, -1058], [838.4, -1055], [839, -1038.2], [829.4, -1037.6], [828, -1037.7], [827.4, -1044]]
flat(bay, high)
edge(bay[2], bay[3], high, [], 'concrete')
flat(gate27, high)
flat(gate27, mid)
for (const y of [mid, high]) {
  edge(gate27[1], gate27[2], y, [], 'concrete')
  edge(gate27[2], gate27[3], y, [], 'concrete')
}

// ---- Square and round towers, lifts, clubs and offices --------------------------------------
export const deep = 20
const mass = (id: string, p: Point[], lo: number, hi: number, skin: Skin, whole = lo === deep) => blocks.push({ id: `dkr-${id}`, p, lo, hi, skin, whole })
export const squares: Point[][] = [
  [[698.2, -1127.4], [715.4, -1126], [716.4, -1138.8], [714.2, -1141.6], [701.6, -1142.4], [699.2, -1140.2]],
  [[746.9, -1123.6], [761.6, -1122.4], [762.8, -1135.4], [760.8, -1137.8], [750, -1138.8], [747.8, -1136.8]],
]
squares.forEach((p, i) => mass(`square-${i}`, p, deep, 71.1, 'brick'))
export const rounds: { at: Point; r: number; ramp: string }[] = [
  { at: [652.5, -1138], r: 7, ramp: 'nw' },
  { at: [622, -1112], r: 7, ramp: '' },
  { at: [807.7, -1124], r: 7, ramp: 'ne' },
  { at: [834.4, -1094.4], r: 7, ramp: 'e' },
  { at: [810, -887.5], r: 7, ramp: 'se' },
]
export const drum = 66.9
const circle = ([x, z]: Point, r: number, n = 12): Point[] => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i * 2 * Math.PI) / n), z + r * Math.sin((i * 2 * Math.PI) / n)])
rounds.forEach(({ at, r, ramp }, i) => {
  const p = circle(at, r)
  mass(`round-${i}`, p, ramp ? 65.9 : deep, drum, 'brick')
  if (!ramp) return
  const s = stacks.find((q) => q.id === ramp)!
  p.forEach((a, k) => {
    const b = p[(k + 1) % p.length],
      m: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
      [e, f] = [(m[0] - s.at[0]) * s.u[0] + (m[1] - s.at[1]) * s.u[1], (m[0] - s.at[0]) * s.n[0] + (m[1] - s.at[1]) * s.n[1]]
    // Open where the lanes come in.
    if (e < s.half + s.tower && Math.abs(f) < s.lane * 2 + 0.4) return
    upright(a, b, deep, drum, 'none')
  })
})
/** Where the lifts and suites of the east side stand before the deck. */
export const lifts: Point[] = [ring.at(alongE(114.4), 71.4), ring.at(alongE(75.4), 71.4), [842.6, -1000], [844.4, -1036.6]]
mass('lifts', lifts, deep, 66.2, 'brick')
const strip = (track: Track, from: End, to: End, d: number, D: number): Point[] => {
  const line = (at: number) => {
    const out: Point[] = []
    screen(track, from, to, at, [], (a, b) => out.push(...(out.length ? [b] : [a, b])))
    return out
  }
  return [...line(d), ...line(D).reverse()]
}
mass('club-nw', strip(ring, corner.nw, half, 50.05, 68), 50, 60.7, 'glass')
mass('club-n', strip(ring, half, corner.e, 50.05, 68), 50, 60.7, 'glass')
mass('club-e', strip(ring, corner.e, alongE(-1), 50.05, 68), 50, 60.7, 'glass')
mass('suites', strip(ring, alongW(-6), corner.nw, 41.6, backW), 49.9, 57.6, 'glass')
// Bellmont Hall, under and behind the west deck, with its two passages.
export const facade: Point[] = [wing.at(0, 1.04), wing.at(1, 1.04), ...Array.from({ length: 7 }, (_, i) => rear(i + 1))]
const office = (s: number, S: number, lo: number, id: string) => {
  const [a, b] = [ring.at(alongW(s), backW + 0.2), ring.at(alongW(S), backW + 0.2)]
  // The front follows the deck above it.
  const cutAt = (p: Point) => {
    for (let i = 0; i < 8; i++) {
      const [q, r] = [facade[i], facade[i + 1]],
        [e, f] = [r[0] - q[0], r[1] - q[1]],
        k = away.w[0] * f - away.w[1] * e,
        t = ((q[0] - p[0]) * away.w[1] - (q[1] - p[1]) * away.w[0]) / k
      if (t >= -1e-6 && t <= 1 + 1e-6) return { i, t, p: [q[0] + e * t, q[1] + f * t] as Point }
    }
    return p[1] > facade[0][1] ? { i: 0, t: 0, p: facade[0] } : { i: 8, t: 0, p: facade[8] }
  }
  const [A, B] = [cutAt(a), cutAt(b)]
  mass(id, [a, b, B.p, ...facade.slice(A.i + 1, B.i + 1).reverse(), A.p], lo, west - 0.5, 'white', false)
}
office(porchN, passages[0][0], deep, 'office-s')
mass('office-porch', porch, deep, mid - 0.6, 'white', false)
office(passages[0][0], passages[0][1], 40, 'office-a')
office(passages[0][1], passages[1][0], deep, 'office-m')
office(passages[1][0], passages[1][1], 40, 'office-b')
office(passages[1][1], 131, deep, 'office-n')
export const streetW = [26.2, 26.9]
passages.forEach(([a, b], i) => {
  const end = 87
  floor(ring, alongW(a), alongW(b), [deepW, 58], low)
  floor(ring, alongW(a), alongW(b), [58, end], [low, streetW[i]], [], 'ramp')
  for (const s of [a, b]) {
    upright(ring.at(alongW(s), deepW), ring.at(alongW(s), backW + 0.2), low - 0.5, 40.4)
  }
})

// ---- The south end -------------------------------------------------------------------------
// Between the old sides and the new stand the way up from the field to the lowest concourse.
const lerp = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const S = (t: number, d: number) => south.at(t, d)
/** A terrace a man's height above the grass, and broad steps on to the concourse. */
export const terraces: Point[][][] = [[sideW, 0], [sideE, 8]].map(([f, t]) => {
  const at = (g: number): Point[] => [(f as (d: number) => Point)(23 * g), S(t as number, 0.8 * g)]
  return [at(0.05), at(0.42), at(0.7), at(1)]
})
export const step = 32.5
for (const [a, b, c, d] of terraces) {
  const quad = (p: Point[], q: Point[], y: number, Y: number, look: Look) => plate([[p[0][0], y, p[0][1]], [p[1][0], y, p[1][1]], [q[1][0], Y, q[1][1]], [q[0][0], Y, q[0][1]]], look)
  quad(a, b, step, step, 'floor')
  quad(b, c, step, low, 'stair')
  quad(c, d, low, low, 'floor')
  // One flight down to the grass in the middle of its front.
  const [p, q] = [lerp(a[0], a[1], 0.36), lerp(a[0], a[1], 0.64)],
    l = span(a[0], a[1]),
    out: Point = [(a[1][1] - a[0][1]) / l, -(a[1][0] - a[0][0]) / l],
    k = (out[0] * (715 - p[0]) + out[1] * (-990 - p[1]) > 0 ? 1 : -1) * 4,
    [P, Q] = [p, q].map((v): Point => [v[0] + out[0] * k, v[1] + out[1] * k])
  plate([[P[0], field, P[1]], [Q[0], field, Q[1]], [q[0], step, q[1]], [p[0], step, p[1]]], 'stair')
  for (const [e, f] of [[P, p], [Q, q]] as const) {
    upright(e, f, field - 1, [field, step])
    rails(e, f, [field, step])
  }
  for (const [e, f] of [[a[0], p], [q, a[1]]] as const) {
    upright(e, f, field - 1, step, 'pad')
    rails(e, f, step)
  }
}
/** The lowest concourse goes on round the south, under the new stand. */
const hallW: Point[] = [sideW(23), S(0, 0.8), S(0, 0.4), S(1, 0.4), S(1, 0.98), [650.5, -905.4], [636.2, -925.4], sideW(38)],
  hallE: Point[] = [sideE(23), S(8, 0.8), S(8, 0.4), S(7, 0.4), S(7, 0.98), [767, -899.4], [783.4, -909], sideE(38)]
flat(hallW, low)
flat(hallE, low)
floor(south, 0.98, 7.02, [0.4, 0.98], low)
// Its doors into the older concourse are in the cut ends of the two sides.
for (const f of [sideW, sideE]) {
  const heads: Point[] = [[0.8, 14], [14, 24], [31, 38]]
  for (const [d, D] of heads) {
    const y = (k: number) => level(k <= 14 ? banks.front : banks.rake, k)
    upright(f(d), f(D), field - 1, [y(d), y(D)])
    rails(f(d), f(D), [y(d), y(D)])
  }
  const y = (k: number) => level(banks.rake, k)
  upright(f(24), f(31), [38.6, 40.6], [y(24), y(31)])
  rails(f(24), f(31), [y(24), y(31)])
}
// East of the field the higher rows end over the terrace.
screen(ring, alongE(-1), cutE, 50, [], (a, b) => upright(a, b, 49.4, 51.3))
upright(sideE(38), sideE(50), [mid - 0.9, 49.6], [mid, 50.1])
upright(sideW(38), sideW(46), mid - 0.5, mid + guard)
rails(sideE(38), sideE(50), [mid, 50.1])
for (const t of [0, 8]) {
  upright(S(t, 0), S(t, 0.8), field - 1, [curb, level(banks.south, 0.8)])
  upright(S(t, 0.8), S(t, 1), mid - 1.5, [level(banks.south, 0.8), mid])
  rails(S(t, 0), S(t, 1), [curb, mid])
}
/** The team's tunnel, through the middle of the stand and out to the west. */
export const teams = { t: [3.78, 4.24] as Point, d: 0.42 }
/** Doors of the Field Club: from the tunnel, and through its glass from the grass. */
export const clubDoors = { side: [0.2, 0.3] as Point, front: [[2.7, 2.95], [5.05, 5.3]] as Point[], ends: [1.9, 6.1] as Point }
banks.south.holes.push({ t: teams.t, d: [0, teams.d] })
const seatsS = (d: number) => level(banks.south, d)
for (const t of teams.t) {
  const [a, b] = clubDoors.side
  for (const [d, D, lo] of [[0, a, field - 1], [a, b, 32.8], [b, teams.d, field - 1]]) upright(S(t, d), S(t, D), lo, [seatsS(d), seatsS(D)], 'pad')
  rails(S(t, 0), S(t, teams.d), [curb, seatsS(teams.d)])
}
screen(south, teams.t[0], teams.t[1], teams.d, [], (a, b) => {
  // A kerb's height over the rows, which step up behind it: no light between.
  upright(a, b, low - 0.5, seatsS(teams.d) + 0.3)
  rails(a, b, seatsS(teams.d))
})
screen(south, 0, 8, 0, [teams.t], (a, b, t, T) => {
  rails(a, b, curb)
  if (T <= clubDoors.ends[0] + 0.11 || t >= clubDoors.ends[1] - 0.11) upright(a, b, field - 1, curb, 'pad')
})
screen(south, clubDoors.ends[0], clubDoors.ends[1], 0, [teams.t, ...clubDoors.front], (a, b) => upright(a, b, field - 1, curb - 0.3, 'glass'))
for (const t of clubDoors.ends) upright(S(t, 0), S(t, teams.d), field - 1, low - 0.4, 'white')
screen(south, clubDoors.ends[0], clubDoors.ends[1], teams.d, [teams.t], (a, b) => upright(a, b, field - 1, low - 0.4, 'white'))
floor(south, clubDoors.ends[0], clubDoors.ends[1], [0, teams.d], field)
flat([S0, S1, S(8, 0), S(7, 0), S(6, 0), S(5, 0), S(4, 0), S(3, 0), S(2, 0), S(1, 0), S(0, 0)], field)
// From the tunnel's end west, under the concourse, to the yard by the south-west tower.
const yardW: Point[] = [[650.5, -905.4], [636.2, -925.4]]
floor(south, teams.t[0] - 0.05, teams.t[1] + 0.05, [teams.d, 0.7], field)
floor(south, 1, teams.t[1] + 0.05, [0.7, 0.97], field)
const exit = [lerp(yardW[1], yardW[0], 0.17), lerp(yardW[1], yardW[0], 0.5)]
flat([S(1, 0.97), S(1, 0.7), exit[0], exit[1]], field)
for (const t of [teams.t[0] - 0.05, teams.t[1] + 0.05]) upright(S(t, teams.d), S(t, 0.7), field - 1, low - 0.4)
upright(S(teams.t[1] + 0.05, 0.7), S(teams.t[1] + 0.05, 0.97), field - 1, low - 0.4)
screen(south, 1, teams.t[0] - 0.05, 0.7, [], (a, b) => upright(a, b, field - 1, low - 0.4))
screen(south, 1, teams.t[1] + 0.05, 0.97, [], (a, b) => upright(a, b, field - 1, low - 0.4))
upright(S(1, 0.7), exit[0], field - 1, low - 0.4)
upright(S(1, 0.97), exit[1], field - 1, low - 0.4)
/** Ground in the yards outside: where the passage and the two broad stairs come out. */
export const yards = { passage: 28.3, stairW: 28.2, stairE: 37.7, terrace: 39 }
const offW: Point = [-0.813, 0.581],
  offE: Point = [0.505, 0.863]
const outside = (a: Point, b: Point, n: Point, run: number, y: number, Y: number, look: Look) => {
  const [p, q] = [a, b].map((v): Point => [v[0] + n[0] * run, v[1] + n[1] * run])
  plate([[a[0], y, a[1]], [b[0], y, b[1]], [q[0], Y, q[1]], [p[0], Y, p[1]]], look)
  for (const [e, f] of [[a, p], [b, q]]) {
    upright(e, f, Math.min(y, Y) - 1.5, [y, Y])
    rails(e, f, [y, Y])
  }
}
outside(exit[0], exit[1], offW, 12, field, yards.passage, 'ramp')
const doorW = [lerp(yardW[1], yardW[0], 0.62), lerp(yardW[1], yardW[0], 0.8)]
outside(doorW[0], doorW[1], offW, 13, low, yards.stairW, 'stair')
for (const [a, b] of [[yardW[1], doorW[0]], [doorW[1], yardW[0]]]) upright(a, b, low - 0.5, mid - 0.5)
for (const [a, b] of [[yardW[1], exit[0]], [exit[1], yardW[0]]]) upright(a, b, field - 2.5, low)
upright(yardW[1], sideW(38), field - 2.5, mid - 0.5)
upright(yardW[0], S(1, 0.98), field - 1, mid - 0.5)
const yardE: Point[] = [[767, -899.4], [783.4, -909]],
  doorE = [lerp(yardE[0], yardE[1], 0.42), lerp(yardE[0], yardE[1], 0.66)]
outside(doorE[0], doorE[1], offE, 5, low, yards.stairE, 'stair')
for (const [a, b] of [[yardE[0], doorE[0]], [doorE[1], yardE[1]]]) upright(a, b, field - 1, mid - 0.5)
upright(yardE[1], sideE(38), field - 1, mid - 0.5)
upright(yardE[0], S(7, 0.98), field - 1, mid - 0.5)
screen(south, 1, 7, 0.98, [], (a, b) => upright(a, b, low - 0.5, mid - 0.5))
screen(south, clubDoors.ends[0], clubDoors.ends[1], 0.4, souths, (a, b) => upright(a, b, low - 0.4, seatsS(0.4) - 0.4))
screen(south, 0, clubDoors.ends[0], 0.4, [], (a, b) => upright(a, b, low - 0.4, seatsS(0.4) - 0.4))
screen(south, clubDoors.ends[1], 8, 0.4, [], (a, b) => upright(a, b, low - 0.4, seatsS(0.4) - 0.4))

// Over it the concourse behind the seats, the corner terraces and the building.
const faces: Point[] = [[646, -920], [654.5, -908], [663.5, -905], [684, -899.6], [713, -897], [742, -896.2], [757.5, -898.6], [766.5, -902], [778, -912]]
export const gallery = between(heels, faces)
floor(gallery, 1, 7, [0, 1], mid)
export const corners: Point[][] = [
  [sideW(37.9), S(0, 1), S(1, 1), faces[1], [650, -904.6], [635.4, -925.2], sideW(46)],
  [sideE(37.9), S(8, 1), S(7, 1), faces[7], [767, -899.4], [785, -905], [799.4, -908.4], sideE(50)],
]
for (const p of corners) flat(p, mid)
edge(corners[0][3], corners[0][4], mid, [], 'concrete')
edge(corners[0][4], corners[0][5], mid, [], 'concrete')
edge(corners[0][5], corners[0][6], mid, [], 'concrete')
edge(corners[1][3], corners[1][4], mid, [], 'concrete')
edge(corners[1][4], corners[1][5], mid, [], 'concrete')
/** Steps from the yard in the south-east up to the terrace. */
const climbE = [0.32, 0.56].map((k) => lerp(corners[1][5], corners[1][6], k))
edge(corners[1][5], corners[1][6], mid, [[0.32, 0.56]], 'concrete')
outside(climbE[0], climbE[1], [-0.23, 0.973], 11, mid, yards.terrace, 'stair')
upright(corners[1][6], sideE(50), mid - 0.5, mid + guard)
upright(sideE(50), sideE(60), mid - 0.5, mid + guard)
upright(sideE(60), ring.at(alongE(-1.9), 60), mid - 0.5, mid + guard)
mass('press-w', [[637.5, -924.2], [645.5, -923.6], [653, -908.8], [650.6, -905.8]], mid, 53.6, 'white')
mass('press-e', [[767.5, -900.4], [782.8, -908.4], [777.5, -912.6], [768.5, -906.8]], mid, 53.6, 'white')
/** The north edge of what hangs over the gallery, and of the screen on top. */
export const brow: Point[] = [[675.6, -907.2], [683.5, -904.6], [692, -902.6], [704, -900.4], [717, -899], [732.5, -898.9], [748, -899.8]]
export const wingsS: Point[][] = [
  [[663.5, -916], [675.6, -907.2], [670.5, -900.6], [659.5, -886], [650, -893], [660, -904.5], [656.4, -906.6]],
  [[748, -899.8], [760.8, -906.8], [766, -897], [762.7, -895], [768, -884], [759, -877.4], [752.6, -893]],
]
wingsS.forEach((p, i) => mass(`south-wing-${i}`, p, 49.7, 57.4, 'white'))
export const roofS = 52.5
mass('south-gallery', [...brow, [751.4, -894], [718, -893], [692, -896.4], [672.4, -902.4]], 49.7, 57, 'glass')
mass('south-body', [...faces.slice(1, 8), [767, -885], [759, -877.2], [659.5, -885.5], [652, -893]], deep, roofS, 'brick')
export const screenS = { low: 57, top: 70.6, deep: 2.4 }
mass('south-board', [...brow, ...[...brow].reverse().map(([x, z]): Point => [x + 0.2, z + screenS.deep])], screenS.low, screenS.top, 'none')
export const lanterns: Point[] = [[652.2, -888], [764, -877.5]]
lanterns.forEach((p, i) => mass(`lantern-${i}`, circle(p, 7.4), deep, 69, 'brick'))
export const annex: { p: Point[]; y: number }[] = [
  { p: [[659.5, -885.3], [744, -879], [742.7, -854], [741.4, -840], [731.5, -840.9], [731.9, -846], [676.9, -850.9], [667.1, -846.4], [669.4, -868.2], [671, -884]], y: 42.2 },
  { p: [[677.4, -852.4], [731.9, -847.8], [731.6, -842], [676.8, -846.4]], y: 50.5 },
  { p: [[744, -870.6], [751.4, -870], [751.4, -853.3], [742.7, -854]], y: 43.5 },
]
annex.forEach(({ p, y }, i) => mass(`annex-${i}`, p, deep, y, 'brick'))
export const lamps = { low: 93.4, high: 98 }
mass('lamps', [...backs, ...[...backs].reverse().map(([x, z]): Point => [x - 1, z])], lamps.low, lamps.high, 'none')

// ---- Fronts: brick piers before the ramps and along the street in the east, a wall of glass in the north ----
/** A row of piers from a to b, seen from its left; `open` are the bays without a wall at their foot. */
export type Front = { a: Point; b: Point; bays: number; deep: number; wide: number; open: number[]; foot: number; hi: number; name: string }
export const screens: Front[] = []
const before = 5.4
for (const [id, from, to, bays, open, foot, name] of [
  ['nw', -20, 18.9, 4, [0], 30.7, 'DARRELL K ROYAL-TEXAS MEMORIAL STADIUM'],
  ['ne', 19.9, -18.6, 4, [3], 33.3, 'DARRELL K ROYAL-TEXAS MEMORIAL STADIUM'],
  ['e', -15.4, 14.6, 3, [0], 39.8, ''],
  ['se', 9, -15, 3, [2], 39.2, ''],
] as [string, number, number, number, number[], number, string][]) {
  const s = stacks.find((q) => q.id === id)!
  screens.push({ a: onStack(s, from, before), b: onStack(s, to, before), bays, deep: 1.3, wide: 2.1, open, foot, hi: 65.6, name })
}
screens.push({ a: ring.at(alongE(-1.9), 75.4), b: ring.at(alongE(73), 75.4), bays: 8, deep: 1.3, wide: 1.9, open: [0, 1, 2, 3, 4, 5, 6, 7], foot: 39.6, hi: 61.6, name: 'REESE M ROWLING HALL' })
/** Along a front and back from its face. */
export const onFront = ({ a, b }: Front, t: number, d: number): Point => {
  const l = span(a, b),
    [x, z] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
  return [a[0] + x * t + z * d, a[1] + z * t - x * d]
}
/** Columns: under the edge of the upper floor, in the hall below the north stand, behind the west deck. */
export type Pier = { p: Point[]; lo: number; hi: number; skin: Skin }
export const piers: Pier[] = []
const clear = new Yard([588, 852, -1152, -836], [...slabs, ...floors.filter((f) => f.look !== 'floor').flatMap((f) => pieces(f).map((v) => slab(v, f.look)))], walls, blocks)
const pier = (at: Point, half: number, lo: number, hi: number, skin: Skin) => {
  // Out of the way of ramps, stairs, doors and anything closed.
  const level = Math.max(lo + 0.2, 31)
  if (clear.barrier(...at, level, half + 0.9) || (lo < 40 && clear.slabs.some((s) => (s.look === 'stair' || s.look === 'ramp') && Math.min(...s.v.map((v) => v[1])) < 45 && s.p.some(([x, z]) => Math.hypot(x - at[0], z - at[1]) < 2.4)))) return
  piers.push({ p: circle(at, half, 6), lo, hi, skin })
}
const row = (from: number, to: number, d: number, put: (at: Point) => void) => {
  let left = 4
  screen(ring, from, to, d, [], (a, b) => {
    const l = span(a, b)
    for (; left < l; left += 9.4) put(lerp(a, b, left / l))
    left -= l
  })
}
for (const [a, b, d] of reach) if (upto(b, 0) <= corner.e) row(upto(a, 0), upto(b, 0), d - 0.9, (p) => pier(p, 0.5, deep, 62.2, 'steel'))
row(corner.nw + 0.1, corner.e - 0.1, 48, (p) => pier(p, 0.35, low - 0.3, mid - 0.4, 'concrete'))
for (let i = 1; i < 7; i++) for (const f of [0.02, 0.5]) pier(wing.at(i + f, 0.965, i), 0.35, west, 79.6, 'concrete')
/** How far along a front the middles of its piers stand; those at the ends stand against something else. */
export const pierAt = (f: Front) => Array.from({ length: f.bays + 1 }, (_, i) => Math.min(span(f.a, f.b) - f.wide / 2, Math.max(f.wide / 2, (span(f.a, f.b) * i) / f.bays)))
for (const f of screens) {
  const at = pierAt(f)
  for (const t of at) piers.push({ p: [onFront(f, t - f.wide / 2, 0), onFront(f, t + f.wide / 2, 0), onFront(f, t + f.wide / 2, f.deep), onFront(f, t - f.wide / 2, f.deep)], lo: deep, hi: f.hi, skin: 'brick' })
  for (let i = 0; i < f.bays; i++) if (!f.open.includes(i)) upright(onFront(f, at[i], 0.4), onFront(f, at[i + 1], 0.4), f.foot - 2, f.foot + 4.4, 'stone')
}
/** Between the square towers: two brick columns before a hall of glass, and more glass above. */
export const entry = { glass: [bay[0], bay[1]] as [Point, Point], face: [bay[3], bay[2]] as [Point, Point], wide: 2.2, soffit: 51.4, top: 62.2, door: [31.5, 43.5] as Point }
{
  const [a, b] = entry.face,
    l = span(a, b),
    [x, z] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
  for (const k of [0.32, 0.68]) {
    const at = (t: number, d: number): Point => [a[0] + x * (l * k + t) - z * d, a[1] + z * (l * k + t) + x * d]
    piers.push({ p: [at(-1.1, 0), at(1.1, 0), at(1.1, 2.6), at(-1.1, 2.6)], lo: deep, hi: high - 0.6, skin: 'brick' })
  }
  screen(ring, alongN(22), alongN(55.6), 72.5, [tunnel.t], (p, q) => upright(p, q, 29, high - 0.6, 'none'))
  screen(ring, tunnel.t[0], tunnel.t[1], 72.5, [], (p, q) => upright(p, q, 36, high - 0.6, 'none'))
}
piers.forEach(({ p, lo, hi, skin }, i) => mass(`pier-${i}`, p, lo, hi, skin, false))
booths.forEach(([x, z, l, w, turn], i) => mass(`booth-${i}`, rectangle(x, z, l, w, turn), deep, 40.4, 'stone'))
/** Where a goal's post stands, a couple of metres behind each end line. */
export const pitchFrame = { at: [718.2, -994.6] as Point, u: [0.0819, -0.9966] as Point, v: [0.9966, 0.0819] as Point }
export const onField = (u: number, v: number): Point => [pitchFrame.at[0] + pitchFrame.u[0] * u + pitchFrame.v[0] * v, pitchFrame.at[1] + pitchFrame.u[1] * u + pitchFrame.v[1] * v]
export const goals = [57, -57].map((u) => onField(u, 0))
for (const [x, z] of goals) mass('goal', [[x - 0.15, z - 0.15], [x + 0.15, z - 0.15], [x + 0.15, z + 0.15], [x - 0.15, z + 0.15]], field - 0.5, field + 3, 'none', false)

// ---- Gates on Robert Dedman Drive, and a parapet wherever a floor ends in the air ------------
export const streetE = [41.1, 40.1]
for (const [i, [s0, s1]] of ([[55.4, 62.4], [18, 25]] as Point[]).entries()) {
  const d: Point = [75, 81.5]
  floor(ring, alongE(s1), alongE(s0), d, [east, streetE[i]], [], 'stair')
  steps.push({ track: ring, t: [alongE(s1), alongE(s0)], d, y: [east, streetE[i]] })
  for (const k of [s0, s1]) {
    upright(ring.at(alongE(k), d[0]), ring.at(alongE(k), d[1]), streetE[i] - 1.5, [east, streetE[i]])
    rails(ring.at(alongE(k), d[0]), ring.at(alongE(k), d[1]), [east, streetE[i]])
  }
}

// ---- The whole as it stands on the skyline ----------------------------------------------------
type Plate = [Point[], number | null, number]
export const farBowl: Plate[] = [
  [strip(ring, cutW, cutE, 16, 38), null, 41],
  [strip(ring, tier, alongE(-6), 38, 51), null, 48.5],
  [strip(ring, half, alongE(1), 50.5, 60), null, 66],
  [strip(ring, half, alongE(-1.9), 60, 70), null, 72],
  [strip(wing, 0, 7, 0, 0.5), null, 65],
  [strip(wing, 0, 7, 0.5, 1.04), null, 77],
  [platform, null, high],
  [lifts, null, 66.2],
  ...squares.map((p): Plate => [p, null, 71.1]),
  ...rounds.map(({ at, r }): Plate => [circle(at, r), null, drum]),
]
export const farSouth: Plate[] = [
  [strip(south, 0, 8, 0.3, 1), null, 42],
  ...blocks.filter((b) => /south-(wing|body|gallery|board)|lantern|annex/.test(b.id)).map((b): Plate => [b.p, b.lo > field ? b.lo : null, b.hi]),
]

// ---- All of it together --------------------------------------------------------------------
for (const b of Object.values(banks)) for (const v of pieces(b)) slabs.push(slab(v, b.look))
for (const f of floors) for (const v of pieces(f)) slabs.push(slab(v, f.look))
const box: [number, number, number, number] = [588, 852, -1152, -836]
/** The outer edges to look along, with the side that is out. */
const rims: [Point, Point][] = [[wing.at(0, wingIn), wing.at(0, 1)], [wing.at(0, 1), wing.at(1, 1, 0)], [corners[0][0], corners[0][1]], [corners[1][0], corners[1][1]], [porch[4], porch[0]], [sideW(45.9), sideW(backW)], [ring.at(alongE(-1.9), 58), ring.at(alongE(-1.9), 75)],
  [porch[1], porch[2]], [porch[2], porch[3]], [porch[3], porch[4]], [gate27[1], gate27[2]], [gate27[2], gate27[3]], [gate27[3], gate27[4]]]
reach.forEach(([a, b, d], i) => {
  screen(ring, a, b, d, [], (p, q) => rims.push([q, p]))
  const next = reach[i + 1]
  if (next && next[2] !== d) rims.push(next[2] > d ? [ring.at(upto(b, 0), next[2]), ring.at(upto(b, 0), d)] : [ring.at(upto(b, 0), next[2]), ring.at(upto(b, 0), d)])
})
for (const s of stacks) {
  const [a, b, W] = [-s.half - s.land, -s.half, s.lane * 2 + 0.5]
  rims.push([onStack(s, a, -W), onStack(s, a, W)], [onStack(s, a, W), onStack(s, b, W)], [onStack(s, a, -W), onStack(s, b, -W)])
}
for (const d of [55.5, 58.4]) upright(ring.at(upto(cutHigh, d) - 0.01, d), ring.at(upto(alongE(-2.4), d), d), high - 0.6, high + guard)
const trial = new Yard(box, slabs, walls, blocks),
  found: Wall[] = []
for (const [a, b] of rims) {
  const l = span(a, b),
    n = Math.ceil(l / 0.4),
    out: Point = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l],
    spot = (k: number, off: number): Point => [a[0] + ((b[0] - a[0]) * k) / n + out[0] * off, a[1] + ((b[1] - a[1]) * k) / n + out[1] * off]
  // The floors on one side of the edge that have none beside them on the other.
  for (const base of [44.6, high, west]) {
    const y = (k: number, off: number) => trial.decks(...spot(Math.min(n - 0.2, Math.max(0.2, k)), off)).find((v) => Math.abs(v - base) < 0.8)
    let from = -1,
      first = 0,
      last = 0
    for (let k = 0; k <= n; k++) {
      const [p, q] = [y(k + 0.5, -0.3), y(k + 0.5, 0.3)],
        open = k < n && (p === undefined) !== (q === undefined) && !trial.barrier(...spot(k + 0.5, p === undefined ? -0.3 : 0.3), (p ?? q)!, 0.1)
      if (open) last = (p ?? q)!
      if (open && from < 0) [from, first] = [k, last]
      if (open || from < 0) continue
      found.push({ a: spot(from, 0), b: spot(k, 0), lo: [first - 0.6, last - 0.6], hi: [first + guard, last + guard], rail: false, skin: 'concrete' })
      from = -1
    }
  }
}
walls.push(...found)
export const strips = floors
export const yard = new Yard(box, slabs, walls, blocks)
/** The masses that are closed from the ground up: one sees neither over nor through them. */
export const solids = blocks.filter((b) => b.whole && b.skin !== 'none')
/** What aircraft and shots meet: every closed mass. Those with a floor above them stop walkers by their height alone. */
export const stadiumVolumes = blocks.map(({ id, p, lo, hi, whole }) => ({ id, p, h: hi, ...(whole ? {} : { underside: lo }) }))
export const inStadium = (id: string) => id.startsWith('dkr-')
export const byStadium = (x: number, z: number) => yard.shelf(x, z) !== undefined
export const stadiumDeck = (x: number, z: number, level?: number) => yard.deck(x, z, level)
export const stadiumBarrier = (x: number, z: number, y: number, r: number) => yard.barrier(x, z, y, r)
/** Whether nothing can be set down here from above: in a wall, or with wheels anywhere but on the grass. */
export const stadiumShut = (x: number, z: number, y: number, r: number) =>
  byStadium(x, z) && (yard.barrier(x, z, y, r) || (r >= 0.8 && (yard.deck(x, z) ?? field) > field + 0.1))
