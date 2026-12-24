import westSixth from './data/westSixthHillRoads.json'
import hill from './data/westSeventhHillRoads.json'
import westEighth from './data/westEighthRoads.json'
import westNinth from './data/westNinthRoads.json'
import ninth from './data/nuecesNinthRoads.json'
import approach from './data/nuecesTenthRoads.json'
import tenth from './data/westTenthRoads.json'
import pease from './data/peaseRoads.json'
import rioEleventh from './data/rioEleventhRoads.json'
import nueces from './data/nuecesRoads.json'
import earle from './data/earleRoads.json'
import rio from './data/rioRoads.json'
import existing from './data/sideRoads.json'
import west from './data/westRoads.json'
import county from './data/countyRoads.json'
import { avenue } from './avenuePlan'
import type { Point, Road } from './world'

const rows = [...existing, ...county, ...west, ...rio, ...earle, ...nueces, ...rioEleventh, ...pease, ...tenth, ...approach, ...ninth, ...westNinth, ...westEighth, ...hill, ...westSixth]

// The three turning polylines are measured against the chord between
// their endpoints. Retain both City junction keys for crossings, but
// bend every display strip using the surveyed edges in pavedEdges.
export function westChord(r: Road): Road {
  if (r.foot || r.bridge != null || r.p.length < 3) return r
  const p = [r.p[0], r.p[r.p.length - 1]]
  const key = r.name + '|' + p[0] + '|' + p[1]
  const index = bySection.get(key)
  if (index == null) return r
  const id = rows[index - 16].id
  return id === 352 || id === 1213 || id === 1214 ? { ...r, p } : r
}
export const sideRoads = rows
const westIds = new Set([...west, ...rio, ...earle, ...nueces, ...rioEleventh, ...pease, ...tenth, ...approach, ...ninth, ...westNinth, ...westEighth, ...hill, ...westSixth].map((row) => row.id))
export const westRoad = (id: number) => id === 100 || id === 463 || westIds.has(id)
type Profile = (typeof rows)[number]
// Several adjacent numbered streets and avenues share their first
// junction. Keep the ordered endpoint pair and street name together.
const bySection = new Map(rows.map((r, index) => [r.name + '|' + r.start + '|' + r.end, 16 + index]))
export function sideIndex(r: Road) {
  if (r.p.length !== 2 || r.foot || r.bridge != null) return 0
  return bySection.get(r.name + '|' + r.p[0] + '|' + r.p[1]) ?? 0
}

// The mapped lines for the split follow the bank in places. Keep the
// display and junction keys intact and anchor vehicles between the curbs,
// in increasing avenue u (eastbound). Skip the upper lane's narrow nose
// and tight elbow to leave room for the rear corners of a vehicle.
const seventhLanes = new Map<number, Point[]>()
for (const { id, curbs } of west) {
  if (id !== 1213 && id !== 1214) continue
  const path = curbs
    .filter(([u]) => id !== 1214 || u >= -486.75)
    .map(([u, north, south]) => avenue(u, (north + south) / 2))
  seventhLanes.set(id, path)
}
export function westSeventhLane(r: Road) {
  if (r.name !== 'W 7TH ST') return
  const row = rows[sideIndex(westChord(r)) - 16]
  return row && seventhLanes.get(row.id)
}

// The north end of the south leg of San Antonio runs into lower
// Seventh. The graph continues another 4.8 m up the planted bank.
export function lowerTurnCut(r: Road) {
  return r.name === 'SAN ANTONIO ST' && rows[sideIndex(r) - 16]?.id === 330 ? 4.8 : 0
}

export function sideEntrances(r: Road, side: number) {
  const section = rows[sideIndex(r) - 16]
  return section?.entries.filter(([s]) => s === side).map(([, a, b]): [number, number] => [a, b])
}

type Mark = (from: number, d: number, to: number, e: number, width?: number, color?: number) => void

// Crossing centres projected from the mapped pedestrian links at the
// stop-controlled intersections. No signal hardware on these approaches.
const countyCrossings: Record<number, number[]> = {
  52: [9.78],
  419: [13.35, 99.87],
  474: [99.21],
  482: [98.51],
  962: [9.01, 97.54],
  41: [13.1, 103.21],
  51: [10.65, 99.54],
  147: [7.25, 99.29],
  238: [11.42, 98.71],
  352: [86.26],
  353: [99.76],
  647: [101.06],
  49: [11.69, 102.18],
  100: [6.54, 98.8],
  109: [101.26],
  165: [100.62],
  262: [7.45, 98.68],
  463: [7.51, 98.03],
  734: [7.47, 96.16],
  946: [93.42],
  972: [10.31, 98.73],
}

// The three crossings beside the county garage are barred, not paired lines.
const barred: Record<number, number> = { 262: 98.68, 165: 100.62, 972: 10.31 }

// Project each short section independently over the transverse slope.
// Trim lane separators before drawing the paired lines and stop bars.
export function countyPaint(row: Profile, mark: Mark, first: number, last: number) {
  // The three school-side zebra crossings follow the local avenue
  // grid in peaseStripes. Stop the road separators before their bars.
  if (row.id === 1278) return { first: Math.max(first, 12.8), last }
  if (row.id === 1053) return { first: Math.max(first, 16.7), last }
  if (row.id === 1313) return { first, last: Math.min(last, 95.6) }
  if (row.id === 50 || row.id === 254)
    return { first, last: Math.min(last, row.id === 50 ? 96.94 : 97.28) }
  // Stop short of the three local zebra crossings along West Eleventh and Tenth.
  if (row.id === 992) return { first: Math.max(first, 11.2), last: Math.min(last, 95.2) }
  if (row.id === 243) return { first:Math.max(first,12.5), last }
  if (row.id === 699 || row.id === 974)
    return {first:Math.max(first, row.id===699 ? 14.5 : 15),last:Math.min(last,row.id===699 ? 94 : 94.8)}
  if (row.id === 274 || row.id === 289)
    return { first: Math.max(first, row.id === 274 ? 22.5 : 13.2), last: Math.min(last, row.id === 274 ? 95.3 : 96.7) }
  if (row.id === 163 || row.id === 466)
    return { first: Math.max(first, 12.5), last: Math.min(last, row.id === 163 ? 93.3 : 96.4) }
  if (row.id === 828) return { first: Math.max(first, 12.6), last }
  if (row.id === 838) return { first: Math.max(first, 10.4), last }
  if (row.id === 1273) return { first: Math.max(first, 24.77), last }
  const centres = countyCrossings[row.id]
  if (!centres) return
  const half = row.lanes * row.span * 0.5
  const stripe = (s: number, a: number, b: number, width: number) => {
    const count = Math.ceil(Math.abs(b - a) / 0.68)
    for (let i = 0; i < count; i++)
      mark(s, a + ((b - a) * i) / count, s, a + ((b - a) * (i + 1)) / count, width)
  }
  for (const centre of centres) {
    const start = centre < 30
    const sign = start ? 1 : -1
    const s = start ? Math.max(first + 1.32, centre) : Math.min(last - 1.32, centre)
    if (barred[row.id] === centre) {
      // Worn bars lie along the lanes at Tenth and San Antonio.
      const n = Math.floor((row.width * 2 - 0.5) / 1.5)
      for (let i = 0; i <= n; i++) {
        const d = (i - n / 2) * 1.5
        for (const t of [-1.2, -0.4, 0.4])
          mark(s + t, d, s + t + 0.8, d, 0.56, (i * 5 + t * 10 + row.id) % 3 > 1 ? 0xb9b7ad : 0xcfcdc3)
      }
    } else for (const edge of [s - 1.15, s + 1.15]) stripe(edge, 0.28 - row.width, row.width - 0.28, 0.15)
    // The western block of Tenth is one way toward San Antonio.
    if (!row.direction || row.direction === -sign)
      stripe(s + sign * 1.98, row.direction ? -half : sign * 0.18, sign * half, 0.34)
    if (start) first = s + 2.26
    else last = s - 2.26
  }
  return { first, last }
}

// Positive transverse offsets lie to the left in the direction of
// increasing station. Draw separators only on the continuous carriageway.
export function sidePaint(row: Profile, mark: Mark, start: number, end: number, dash: boolean) {
  const { lanes, span, direction, bike, forward, id } = row
  const t = (s: number, a: number, b: number) => Math.max(0, Math.min(1, (s - a) / (b - a)))
  const line = (fn: (s: number) => number, width = 0.105, color?: number, dashed = false) => {
    if (dashed && !dash) return
    const a = start + (dashed ? 0.19 : 0),
      b = end - (dashed ? 0.31 : 0)
    if (b > a) mark(a, fn(a), b, fn(b), width, color)
  }
  // Carry a dashed lane separator from the end of the raised
  // median toward the Guadalupe stop line on the joined carriageway.
  if (id === 1213 && end < 34) line(() => -row.width + 0.12, 0.12, undefined, true)
  // On the west side of Colorado the left turn opens out of the
  // median. The parallel hotel drop-off sits outside the through road.
  if (id === 427) {
    const border = (s: number) => -0.5 * span + 1.72 * t(s, 40, 73)
    const south = (s: number) => 0.5 * span + 0.51 * t(s, 40, 73)
    if (start < 45) {
      for (const off of [-0.105, 0.105]) line((s) => border(s) + off, 0.105, 0xd3a746)
    }
    if (start < 38) line((s) => south(s))
    line((s) => border(s) - span, 0.115, undefined, true)
    line((s) => south(s) + span, 0.115, undefined, true)
    return
  }
  // East of Brazos a westbound turn lane ends near u147.3.
  if (id === 279) {
    const median = (s: number) => (span * (t(s, 38, 53) - 1)) / 2
    for (const off of [-0.11, 0.11]) line((s) => median(s) + off, 0.105, 0xd3a746)
    line((s) => median(s) - span, 0.115, undefined, true)
    if (end < 47) line((s) => median(s) + span, 0.115, undefined, true)
    line((s) => span * (1.5 - 0.5 * t(s, 38, 53)), 0.115, undefined, true)
    return
  }
  for (let k = 1; k < lanes; k++) {
    const d = (k - lanes / 2) * span
    if (!direction && k === forward) {
      for (const off of [-0.11, 0.11]) line(() => d + off, 0.105, 0xd3a746)
    } else if (!(id === 888 && k === 1 && end > 54)) {
      line(() => d, 0.115, undefined, true)
    }
  }
  for (const side of [-1, 1]) {
    if (side !== bike && bike !== 2) continue
    const d = (side * lanes * span) / 2
    line(() => d, 0.136)
    if (bike === 2) line(() => d + side * 1.84, 0.122)
    if (bike === -1 || (bike === 1 && row.name === 'GUADALUPE ST')) line(() => d + side * 0.37, 0.095)
  }
}

// Guadalupe runs south and Lavaca north from the same street graph.
// The City identifies the red lanes from Third north. The last section
// before Fourth permits right turns (OSM 1343944165 starts at v1039.06).
// Split existing asphalt faces so tire wear, aggregate and grade continue
// through the color change without an overlay floating above the asphalt.
export function busLane(n: number, first: number, last: number) {
  const row = rows[n - 16]
  if (!row) return
  const reverse = row.name === 'GUADALUPE ST'
  if (
    reverse
      ? row.id === 194 || row.id === 336
      : row.name !== 'LAVACA ST' || row.id === 493 || row.id === 727
  )
    return
  const end = row.id === 1245 ? Math.min(last, 69.5) : last
  if (end - first < 12) return
  const span = reverse ? -row.span : row.span
  return {
    first,
    last: end,
    center: ((1 - row.lanes) / 2) * span,
    inner: (1 - row.lanes / 2) * span,
    reverse,
  }
}

export function busStencil(lane: NonNullable<ReturnType<typeof busLane>>, mark: Mark) {
  // Turn the entire stencil to face the approaching driver.
  const { first, last, center, reverse } = lane
  const sign = reverse ? -1 : 1
  const base = (reverse ? last : first) + sign * (0.31 * (last - first) - 1.6)
  const stroke = (a: number, d: number, b: number, e: number) =>
    mark(base + sign * a, center + sign * d, base + sign * b, center + sign * e, 0.119, 0xe2dcd2)
  const h = (a: number, d: number, e: number) => stroke(a, d, a, e)
  const v = (d: number, a: number, b: number) => stroke(a, d, b, d)
  v(0.81, 0, 3.2)
  for (const y of [0, 1.6, 3.2]) h(y, 0.86, 0.49)
  for (const y of [0, 1.6]) {
    stroke(y, 0.49, y + 0.19, 0.34)
    v(0.34, y + 0.19, y + 1.41)
    stroke(y + 1.41, 0.34, y + 1.6, 0.49)
  }
  for (const d of [-0.22, 0.22]) {
    v(d, 0.22, 3.2)
    stroke(0.22, d, 0, d * 0.5)
  }
  h(0, 0.11, -0.11)
  h(3.2, -0.34, -0.82)
  v(-0.39, 1.55, 3.25)
  h(1.6, -0.34, -0.87)
  v(-0.82, -0.05, 1.65)
  h(0, -0.34, -0.87)
}
