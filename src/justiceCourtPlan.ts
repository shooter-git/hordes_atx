import { countyPoint, inCounty } from './civicGrade'
import soilData from './data/justiceCourt.json'
import type { Point } from './world'

// Woodmansee Plaza between the skywalk and the steps of the old courthouse,
// in the county block's axes: u east, v south, heights in metres above the
// lake. Every level and edge below marked "flight" is a reading of the 2017
// USGS returns in 3097433c1. The street-level views only settled what each of
// those edges is. Anything marked "estimate" has no measurement behind it.

/** The long steps up from the walk: 18 risers across 5.2 m (flight). */
export const steps = { foot: 9.05, tread: 0.303, risers: 18, low: 29.24, high: 31.92 }
/** Steps from the landing to the terrace, climbing north-east (flight). */
export const upper = { foot: 6.05, tread: 0.305, risers: 8, low: 32.02, high: 33.2, from: 18.5, to: 21.3 }
export const deck = 33.23
/** Underside of the overhanging slab at its lip (estimate). */
export const lip = 32.86
/** The free-standing sign pylon through the lower steps (flight). */
export const pylon = { u0: 10.84, u1: 14.23, v0: 8.11, v1: 9.31, top: 39.47 }

const r2 = Math.SQRT2
/** Distance along the climb to the north-east, and across it to the south-east. */
export const turned = (t: number, n: number): Point => [(t + n) / r2, (n - t) / r2]
/** The terrace's south-west and north-west lips meet at a point over the walk. */
export const southLip = 8.05,
  northLip = 14.81
const tip: Point = [(southLip + northLip) / 2, (northLip - southLip) / 2]
export const cheekFoot: Point = [8.95, 0.9]
export const deckRing: Point[] = [
  tip,
  [18.11, -3.3],
  [29.45, -3.3],
  [29.45, 10.1],
  [21.3, 10.1],
  turned(5.5, 22.2),
  turned(southLip / r2, 18.5),
]
/** Low walls round the south of the steps and their landing (flight). */
export const southWall: { p: Point; top: number }[] = [
  { p: [9.05, 16.35], top: 29.75 },
  { p: [10.5, 16.35], top: 30.5 },
  { p: [13.9, 12.95], top: 32.3 },
  { p: [15.28, 11.57], top: 32.3 },
  { p: [17.25, 13.42], top: 32.3 },
  { p: [17.27, 13.4], top: 32.95 },
  { p: [19.3, 11.37], top: 32.95 },
]
/** Square planters at the terrace's openings, all level at 34.43 (flight). */
export const boxes: Point[][] = [
  [turned(5.7, 17.6), turned(8.2, 17.6), turned(8.2, 18.5), turned(5.7, 18.5)],
  [turned(5.5, 21.3), turned(8.4, 21.3), turned(8.4, 22.2), turned(5.5, 22.2)],
  [
    [20.05, -3.3],
    [21.1, -3.3],
    [21.1, -2.0],
    [20.05, -2.0],
  ],
  [
    [24.3, -3.3],
    [25.12, -3.3],
    [25.12, -1.95],
    [24.3, -1.95],
  ],
  [
    [28.5, 2.15],
    [29.45, 2.15],
    [29.45, 3.1],
    [28.5, 3.1],
  ],
  [
    [28.2, 9.0],
    [29.45, 9.0],
    [29.45, 10.1],
    [28.2, 10.1],
  ],
  [
    [21.35, 8.8],
    [23.5, 8.8],
    [23.5, 10.1],
    [21.35, 10.1],
  ],
]
/** Edges of the terrace with a bench inside and a lattice guard outside. */
export const guards: { a: Point; b: Point; high: boolean }[] = [
  { a: [...tip], b: turned(southLip / r2, 17.6), high: true },
  { a: [18.11, -3.3], b: [...tip], high: true },
  { a: [20.05, -3.3], b: [18.11, -3.3], high: true },
  { a: [29.45, -3.3], b: [25.12, -3.3], high: false },
  { a: [29.45, 2.15], b: [29.45, -3.3], high: false },
]
/** Depth of the bench and guard together, lip to seat edge (flight). */
export const bench = 0.95

// The stacked-block edging does not show in the 2017 ground, which runs
// smoothly into the walk, so it is newer. Its line follows the foot of the bank.
export const edging: Point[] = [
  [8.95, 0.92],
  [8.45, 0.72],
  [8.08, 0.2],
  [7.92, -0.7],
  [7.9, -2.3],
  [8.02, -4.1],
  [8.2, -5.9],
  [8.22, -6.6],
  [7.62, -6.9],
  [7.28, -7.7],
  [7.3, -8.7],
  [7.72, -9.6],
  [8.5, -10.05],
]
export const edgingTop = (v: number) => (v > -6.7 ? 29.62 : 29.5)
/** The pipe rail along the head of the bank (flight), and the one by the south path. */
export const bankRail: Point[] = [
  [21.42, -17.4],
  [21.42, -3.45],
]
export const pathRail: Point[] = [
  [23.55, 10.3],
  [23.55, 33.2],
]
export const middleRail: Point[] = [
  [8.95, 7.72],
  [13.6, 7.72],
]
/** Planted strip under the jail's overhang: curb, bed and low wall (flight). */
export const beds = [
  { v0: 13.0, v1: 23.45 },
  { v0: 36.5, v1: 46.6 },
]
export const bedCurb = 3.76,
  bedTop = 29.86,
  lowWall = 2.28
/** The jail's upper floors stand 3.9 m out over that glass (flight). */
export const bays = [
  { v0: 12.66, v1: 24.62 },
  { v0: 36.46, v1: 48.52 },
]
export const bay = { back: -1.74, front: 2.15, soffit: 34.3, roof: 52.62, top: 53.67 }
export const floodlights: Point[] = [
  [9.35, -1.15],
  [12.4, -10.9],
]
export const monument = { u: 0.95, v: 10.82, w: 1.7, d: 0.34 }
/** Water-filled barriers, set to leave the middle of the walk open (estimate). */
export const barriers: Point[][] = [
  [
    [2.95, -29.2],
    [5.65, -29.5],
  ],
  [
    [9.4, -29.1],
    [12.1, -28.75],
  ],
]
/** A raised planter with a tree beyond the bridge (position from the flight). */
export const tub = { u: 14.1, v: -29.9, w: 3.4, d: 2.8, h: 0.62 }
/** A bed with its tree in front of the old courthouse's west wing. */
export const courtBed = { u0: 30.1, u1: 32.4, v0: -2.6, v1: 2.4 }

const { origin, rows } = soilData
/** The ground alone, carried on under the terrace and steps. */
export function bank(u: number, v: number) {
  const a = Math.max(0, Math.min(rows[0].length - 1.0001, u - origin[0])),
    b = Math.max(0, Math.min(rows.length - 1.0001, v - origin[1]))
  const i = Math.floor(a),
    j = Math.floor(b),
    s = a - i,
    t = b - j
  const north = rows[j][i] + s * (rows[j][i + 1] - rows[j][i]),
    south = rows[j + 1][i] + s * (rows[j + 1][i + 1] - rows[j + 1][i])
  return 29 + (north + t * (south - north)) / 100
}
export function inRing(ring: readonly (readonly [number, number])[], u: number, v: number) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i],
      [c, d] = ring[j]
    if (b > v !== d > v && u < ((c - a) * (v - b)) / (d - b) + a) inside = !inside
  }
  return inside
}
/** Where the line of the block edging stands at this v, or undefined past its ends. */
export function edgingAt(v: number) {
  let best: number | undefined
  for (let i = 1; i < edging.length; i++) {
    const [a, b] = edging[i - 1],
      [c, d] = edging[i]
    if (v > Math.max(b, d) || v < Math.min(b, d) || b === d) continue
    const u = a + ((c - a) * (v - b)) / (d - b)
    if (best === undefined || u < best) best = u
  }
  return best
}
const landing: Point[] = [
  [14.2, 6.15],
  turned(southLip / r2, upper.from),
  turned(upper.foot, upper.from),
  turned(upper.foot, upper.to),
  turned(5.5, upper.to),
  [19.3, 11.37],
  [17.27, 13.42],
  [15.28, 11.57],
  [14.2, 12.65],
]
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x))
/** Whether the point is on the lower steps, between the cheek and the south wall. */
export const onSteps = (u: number, v: number) =>
  u > steps.foot && u < 14.2 && u - v < southLip && v < 16.35 && (u < 10.5 || u + v < 26.85)
/** Planted or paved ground, with the bed filled to the top of its edging. */
export function bed(u: number, v: number) {
  const ground = bank(u, v),
    line = edgingAt(v)
  if (line === undefined || u < line + 0.12 || u > line + 4) return ground
  return Math.max(ground, edgingTop(v) - 0.05 + 0.03 * (u - line))
}
/** The walkable surface, feet on the middle of each tread. */
export function courtLevel(u: number, v: number) {
  const t = (u - v) / r2,
    n = (u + v) / r2
  if (t > upper.foot && t < 8.3 && n > upper.from && n < upper.to)
    return clamp(upper.low + 0.1475 * ((t - upper.foot) / upper.tread + 0.5), upper.low, upper.high)
  if (inRing(landing, u, v)) return steps.high + 0.1 * clamp((t - 2) / 4)
  if (inRing(deckRing, u, v)) return deck
  if (onSteps(u, v))
    return clamp(steps.low + 0.149 * ((u - steps.foot) / steps.tread + 0.5), steps.low, steps.high)
  return bed(u, v)
}
const smooth = (x: number) => {
  const t = clamp(x)
  return t * t * (3 - 2 * t)
}
/** Courtyard levels over the fitted street and plaza grade. */
export function courtGround(u: number, v: number, base: number) {
  if (u <= 6 || u >= 35.95 || v <= -18 || v >= 25) return base
  // The survey under the steps and the terrace is exact; only the open
  // ground at the rim of the patch is eased into the older grade.
  const weight = smooth(Math.min((u - 6) / 1.8, (v + 18) / 3, (25 - v) / 4, (35.95 - u) / 0.4))
  return base + weight * (courtLevel(u, v) - base)
}
const covers = [
  [7.4, -15.2, 35.6, 9.4],
  [7.8, 2, 27.9, 16.8],
  [10, 2, 27.9, 20.6],
  [23.5, 2, 27.9, 25.6],
]
/** How far a point lies inside the ground this place draws for itself. */
export const covered = (u: number, v: number) =>
  Math.max(...covers.map(([a, b, c, d]) => Math.min(u - a, c - u, v - b, d - v)))
/** Keep the metre-wide terrain cells below the walls, slabs and treads. */
export function courtSoil(u: number, v: number, old: number) {
  const inside = covered(u, v),
    soil = courtGround(u, v, old + 0.092) - 0.092
  if (inside <= 0) return soil
  const drop = clamp(inside / 1.1)
  return soil + drop * (bank(u, v) - 1.75 - soil)
}
/** Anywhere the levels or walls changed, for recovering older saves. */
export function byJusticeCourt(x: number, z: number, r = 0) {
  const [u, v] = inCounty(x, z)
  return u > -2 - r && u < 36.2 + r && v > -31.6 - r && v < 49 + r
}

function strip(
  id: string,
  a: Point,
  b: Point,
  left: number,
  right: number,
  h: number,
  underside?: number
) {
  // Positive offsets lie to the right of the way from a to b.
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    x = (b[0] - a[0]) / l,
    y = (b[1] - a[1]) / l
  const q = ([u, v]: Point, d: number) => countyPoint(u - y * d, v + x * d)
  return { id: 'civic-walk-' + id, h, p: [q(a, left), q(b, left), q(b, right), q(a, right)], underside }
}
const block = (id: string, u0: number, v0: number, u1: number, v1: number, h: number) => ({
  id: 'civic-walk-' + id,
  h,
  p: (
    [
      [u0, v0],
      [u1, v0],
      [u1, v1],
      [u0, v1],
    ] as Point[]
  ).map(([u, v]) => countyPoint(u, v)),
  underside: undefined as number | undefined,
})
const chain = (id: string, p: readonly Point[], half: number, h: number) =>
  p.slice(1).map((b, i) => strip(id + '-' + i, p[i], b, -half, half, h))
export const courtFixtures = [
  strip('cheek', cheekFoot, [...tip], -0.22, 0.12, 0.55),
  ...guards.map(({ a, b, high }, i) => strip('guard-' + i, a, b, -bench, 0, high ? 1.45 : 0.82)),
  ...boxes.map((p, i) => ({
    id: 'civic-walk-box-' + i,
    h: 1.2,
    p: p.map(([u, v]) => countyPoint(u, v)),
    underside: undefined as number | undefined,
  })),
  ...southWall
    .slice(1)
    .filter((_, i) => i !== 4)
    .map(({ p }, i) => strip('wall-' + i, southWall[i < 4 ? i : i + 1].p, p, -0.17, 0.17, 0.75)),
  block('pylon', pylon.u0, pylon.v0, pylon.u1, pylon.v1, 9.8),
  ...chain('edging', edging, 0.17, 0.4),
  ...chain('bank-rail', bankRail, 0.05, 0.86),
  ...chain('path-rail', pathRail, 0.05, 0.86),
  ...chain('step-rail', middleRail, 0.05, 0.95),
  ...beds.map(({ v0, v1 }, i) => block('bed-' + i, bay.back, v0, bedCurb, v1, 0.64)),
  block('hedge', 2.0, 12.55, 3.4, 13, 1.1),
  ...floodlights.map(([u, v], i) => block('flood-' + i, u - 0.45, v - 0.32, u + 0.45, v + 0.32, 1.1)),
  block(
    'monument',
    monument.u - monument.w / 2,
    monument.v - monument.d / 2,
    monument.u + monument.w / 2,
    monument.v + monument.d / 2,
    1.25
  ),
  ...barriers.map(([a, b], i) => strip('barrier-' + i, a, b, -0.28, 0.28, 0.95)),
  block('tub', tub.u - tub.w / 2, tub.v - tub.d / 2, tub.u + tub.w / 2, tub.v + tub.d / 2, tub.h),
  block('ledge', 1.2, -15.1, 2.42, 1.6, 0.4),
  block('ledge-north', 1.5, -36.9, 2.6, -18.2, 0.4),
  block('court-bed', courtBed.u0, courtBed.v0, courtBed.u1, courtBed.v1, 0.3),
]
/** The upper floors over the beds, open below. */
export const bayVolumes = bays.map(({ v0, v1 }, i) => ({
  id: 'woodmansee-bay-' + i,
  underside: bay.soffit,
  h: bay.top,
  p: (
    [
      [bay.back, v0],
      [bay.front, v0],
      [bay.front, v1],
      [bay.back, v1],
    ] as Point[]
  ).map(([u, v]) => countyPoint(u, v)),
}))
