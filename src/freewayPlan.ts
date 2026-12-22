import data from './data/freeway.json'
import {
  freewayDecks,
  freewayFloor,
  freewayGround,
  freewayKind,
  freewayCell,
  groundKinds,
  structures,
  type Deck,
} from './freeway'

// Everything that stands on or holds up I-35: barriers, parapets, rails,
// columns, sign gantries and lamps. The walkers' collisions and the drawing
// share this one list. Stations are metres south along the freeway's axis (s)
// and across it, east positive (d); see pipeline/freeway_plan.py.
//
// Positions of the median, the wall tops, the bridge joints and the gantries
// were read from the 2017 lidar. Column sections, cap depths, lamp poles and
// the breaks in the median are inferred.

const axis = data.axis as [number, number][]
const pitch = 4800 / (axis.length - 1)
// A natural cubic through the axis points, as the survey script uses.
const bend = [0, 1].map((k) => {
  const n = axis.length,
    m = new Float64Array(n),
    c = new Float64Array(n),
    d = new Float64Array(n)
  for (let i = 1; i < n - 1; i++) {
    const r = (6 * (axis[i - 1][k] - 2 * axis[i][k] + axis[i + 1][k])) / (pitch * pitch)
    const w = 4 - c[i - 1]
    c[i] = 1 / w
    d[i] = (r - d[i - 1]) / w
  }
  for (let i = n - 2; i > 0; i--) m[i] = d[i] - c[i] * m[i + 1]
  return m
})
/** A station on the freeway: x, z and the unit direction south along the axis. */
export function freewayAt(s: number, d = 0) {
  const at = Math.min(4799.999, Math.max(0, s)),
    i = Math.floor(at / pitch),
    t = at / pitch - i,
    u = 1 - t
  const p = [0, 1].map(
    (k) =>
      axis[i][k] * u +
      axis[i + 1][k] * t +
      ((u * u * u - u) * bend[k][i] + (t * t * t - t) * bend[k][i + 1]) * ((pitch * pitch) / 6)
  )
  const v = [0, 1].map(
    (k) =>
      axis[i + 1][k] -
      axis[i][k] +
      ((1 - 3 * u * u) * bend[k][i] + (3 * t * t - 1) * bend[k][i + 1]) * ((pitch * pitch) / 6)
  )
  const l = Math.hypot(v[0], v[1]),
    dx = v[0] / l,
    dz = v[1] / l
  return { x: p[0] + dx * (s - at) + dz * d, z: p[1] + dz * (s - at) - dx * d, dx, dz }
}
/** The nearest station to a point. */
export function freewayStation(x: number, z: number) {
  let s = 0,
    near = Infinity
  axis.forEach(([a, b], i) => {
    const e = (a - x) ** 2 + (b - z) ** 2
    if (e < near) {
      near = e
      s = i * pitch
    }
  })
  let p = freewayAt(s)
  for (let i = 0; i < 4; i++) {
    s = Math.min(4800, Math.max(0, s + (x - p.x) * p.dx + (z - p.z) * p.dz))
    p = freewayAt(s)
  }
  return { s, d: (x - p.x) * p.dz - (z - p.z) * p.dx }
}
export function along(rows: readonly (readonly [number, number])[], s: number) {
  let i = 1
  while (i < rows.length - 1 && rows[i][0] < s) i++
  const [a, b] = [rows[i - 1], rows[i]]
  return a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (s - a[0]) / (b[0] - a[0])))
}

export type Point3 = [number, number, number]
/** A low upright: a parapet, a concrete barrier or a steel rail, x, foot, z. */
export interface Fence {
  kind: 'parapet' | 'barrier' | 'rail'
  line: Point3[]
  height: number
  /** Between the two directions; the rest stand along an edge. */
  median?: boolean
}
export interface Column {
  x: number
  z: number
  /** Half sizes across and along the bent, and the bent's direction. */
  w: number
  l: number
  dx: number
  dz: number
  foot: number
  top: number
  round: boolean
  deck: string
}
/** A beam across the columns, end to end, top against the girders. */
export interface Cap {
  a: Point3
  b: Point3
  depth: number
  width: number
  deck: string
}

// ---- Median ----
const north = [
  [0, 1.9],
  [540, 1.7],
  [640, 2.1],
  [760, 2.2],
  [880, 2.4],
  [1040, 4.2],
  [1110, 3.6],
  [1145, 2.6],
  [1240, 1],
  [1300, -0.6],
  [1360, -0.5],
  [1440, 0.5],
  [1480, 2.9],
  [1522, 3.6],
  [1560, 4],
  [1590, 3],
  [1640, 1.7],
  [1800, 1.6],
  [1860, 2],
  [2060, 2.1],
  [2085, 2.6],
  [2360, 2.5],
  [2600, 2.1],
  [2760, 1.4],
  [2853, -0.2],
] as const
const south = [
  [3640, 1],
  [3700, 1.2],
  [3760, 0.8],
  [3820, -0.3],
  [3900, -1.4],
  [4000, -1],
  [4100, -0.5],
  [4160, 0.6],
  [4400, 1],
  [4500, 0.3],
  [4560, -1.4],
  [4610, -2],
  [4680, -1.4],
  [4760, 0.3],
  [4800, 1],
] as const
/** Where drivers fleeing the city knocked the median aside. */
export const breaches = [310, 980, 1330, 1770, 2010, 2290, 2545, 2700, 3790, 3960, 4300, 4720]
const gap = 5
export const medianAt = (s: number) =>
  s <= 2853 ? along(north, s) : s >= 3640 ? along(south, s) : undefined

/** The road surface nearest a level: a bridge deck, else the ground. */
function surface(x: number, z: number, near: number) {
  let best = freewayFloor(x, z)
  for (const { y } of freewayDecks(x, z))
    if (best === undefined || Math.abs(y - near) < Math.abs(best - near)) best = y
  return best
}

const laid: Fence[] = []
function lay(kind: Fence['kind'], height: number, points: (Point3 | undefined)[], median?: boolean) {
  let line: Point3[] = []
  for (const p of [...points, undefined]) {
    if (p) line.push(p)
    else {
      if (line.length > 1) laid.push(median ? { kind, height, line, median } : { kind, height, line })
      line = []
    }
  }
}

function medians() {
  for (const [from, to] of [
    [0, 2853],
    [3640, 4800],
  ]) {
    const points: (Point3 | undefined)[] = []
    let level =
      freewayFloor(
        freewayAt(from + 1, medianAt(from + 1)).x,
        freewayAt(from + 1, medianAt(from + 1)).z
      ) ?? 0
    for (let s = from; s <= to; s += 5) {
      if (breaches.some((b) => Math.abs(b - s) < gap)) {
        points.push(undefined)
        continue
      }
      const p = freewayAt(s, medianAt(s)),
        y = surface(p.x, p.z, level)
      if (y === undefined) {
        points.push(undefined)
        continue
      }
      level = y
      points.push([p.x, y, p.z])
    }
    lay('barrier', 0.81, points, true)
  }
  // The lengths shoved out of the way lie across the lanes beside each gap.
  for (const b of breaches)
    for (const k of [-1, 1]) {
      const m = medianAt(b)
      if (m === undefined) continue
      const ends = [
        [b + k * 4.4, m + k * 0.7],
        [b + k * 2.1, m + k * 3.6],
      ].map(([s, d]): Point3 | undefined => {
        const p = freewayAt(s, d),
          y = freewayGround(p.x, p.z)
        return y === undefined ? undefined : [p.x, y, p.z]
      })
      if (ends[0] && ends[1] && Math.abs(ends[0][1] - ends[1][1]) < 0.4) lay('barrier', 0.81, ends, true)
    }
}

/** The two long edges of a bridge, inset to the face of its parapet. */
export function deckEdge(deck: Deck, side: 0 | 1, inset = 0.2): Point3[] {
  const out: Point3[] = []
  for (let r = 0; r < deck.rows; r++) {
    const i = r * deck.cols + (side ? deck.cols - 1 : 0),
      j = r * deck.cols + (side ? deck.cols - 2 : 1)
    const w = Math.hypot(deck.x[j] - deck.x[i], deck.z[j] - deck.z[i])
    const t = inset / w
    out.push([
      deck.x[i] + (deck.x[j] - deck.x[i]) * t,
      deck.y[i] + (deck.y[j] - deck.y[i]) * t,
      deck.z[i] + (deck.z[j] - deck.z[i]) * t,
    ])
  }
  return out
}
function parapets() {
  for (const deck of structures)
    for (const side of [0, 1] as const) {
      const line = deckEdge(deck, side)
      lay('parapet', 0.86, line)
      // Steel rail on the approaches, until it would cross a road.
      for (const [a, b] of [
        [line[0], line[1]],
        [line[line.length - 1], line[line.length - 2]],
      ]) {
        const l = Math.hypot(a[0] - b[0], a[2] - b[2]),
          ux = (a[0] - b[0]) / l,
          uz = (a[2] - b[2]) / l
        const points: Point3[] = []
        for (let t = 0.6; t <= 24.6; t += 3) {
          const x = a[0] + ux * t,
            z = a[2] + uz * t,
            y = freewayFloor(x, z)
          if (y === undefined || Math.abs(y - (points.at(-1)?.[1] ?? a[1])) > 0.45) break
          const outer = [-1.2, 1.2].map((k) => freewayKind(x - uz * k, z + ux * k))
          if (outer.every((k) => k === groundKinds.main || k === groundKinds.road)) break
          points.push([x, y, z])
        }
        if (points.length > 2) lay('rail', 0.72, points)
      }
    }
}
function wallTops() {
  for (const wall of data.walls as [number, number][][]) {
    const points: (Point3 | undefined)[] = []
    for (let i = 1; i < wall.length; i++) {
      const [ax, az] = wall[i - 1],
        [bx, bz] = wall[i],
        l = Math.hypot(bx - ax, bz - az)
      if (l < 0.05) continue
      const n = Math.max(1, Math.round(l / 4))
      for (let k = i === 1 ? 0 : 1; k <= n; k++) {
        const x = ax + ((bx - ax) * k) / n,
          z = az + ((bz - az) * k) / n,
          nx = -(bz - az) / l,
          nz = (bx - ax) / l
        const h = [-1, 1].map((q) => freewayFloor(x + nx * q, z + nz * q))
        if (h[0] === undefined || h[1] === undefined || Math.abs(h[0] - h[1]) < 1) {
          points.push(undefined)
          continue
        }
        const q = h[0] > h[1] ? -1 : 1,
          top = Math.max(h[0], h[1])
        const px = x + nx * q * 0.38,
          pz = z + nz * q * 0.38
        // The end of a bridge is a wall too, but the road runs on over it.
        const crossed = [0, -0.7, -1.6].some((e) =>
          freewayDecks(x + nx * q * e, z + nz * q * e).some((d) => Math.abs(d.y - top) < 0.9)
        )
        points.push(crossed ? undefined : [px, top, pz])
      }
    }
    lay('barrier', 0.81, points)
  }
}

// ---- Columns ----
interface Bents {
  deck: string
  /** Stations of the bents; along the axis, or across it for a street above. */
  at: number[]
  style: 'tee' | 'round' | 'square'
  /** For a street above: columns along the bent, metres from its middle. */
  spread?: number[]
}
const every = (from: number, to: number, step: number) =>
  Array.from({ length: Math.floor((to - from) / step + 1.001) }, (_, i) => from + i * step)
export const bents: Bents[] = [
  // Joints show in the survey every 33.7 m on the upper decks.
  {
    deck: 'upper-sb',
    at: [23, 57, 82, 129, 159, 192, 225, 259, 293, 326, 360, 394, 427, 461, 494, 528, 570, 603, 636, 668],
    style: 'tee',
  },
  { deck: 'upper-sb-main', at: [700, 731], style: 'tee' },
  { deck: 'upper-sb-ramp', at: [704, 734], style: 'tee' },
  {
    deck: 'upper-nb',
    at: [
      23, 57, 82, 129, 159, 192, 225, 259, 293, 326, 360, 394, 427, 461, 494, 528, 570, 603, 636, 668,
      700, 731,
    ],
    style: 'tee',
  },
  { deck: 'keeton-sb', at: [105], style: 'round', spread: [-3, 3] },
  { deck: 'keeton', at: [105], style: 'round', spread: [-9, -3, 3, 9] },
  { deck: 'keeton-nb', at: [105], style: 'round', spread: [-3, 3] },
  { deck: 'manor', at: [1.8], style: 'round', spread: [-5, 0, 5] },
  { deck: 'mlk', at: [-20, 2.6, 28.5], style: 'round', spread: [-10, -5, 0, 5, 10] },
  { deck: 'fifteenth', at: [1545, 1567, 1591], style: 'round' },
  { deck: 'twelfth', at: [-15.4, 2, 20.6], style: 'round', spread: [-8, -2.7, 2.7, 8] },
  { deck: 'eleventh', at: [-15.4, 2.2, 20], style: 'round', spread: [-8, -2.7, 2.7, 8] },
  {
    deck: 'viaduct',
    at: [
      2376.6, 2398.4, 2415.8, 2433.4, 2450.8, 2468.2, 2485.8, 2507.4, 2524.6, 2542, 2560, 2577.6, 2591.4,
      2614.6,
    ],
    style: 'round',
  },
  { deck: 'fourth', at: [2796, 2814, 2836], style: 'round' },
  { deck: 'chavez-nb', at: [3085, 3105, 3127, 3151.5], style: 'round' },
  { deck: 'chavez', at: [], style: 'round' },
  { deck: 'holly-sb', at: [3567.5, 3587.5], style: 'round' },
  { deck: 'holly-nb', at: [3575.5, 3596.5], style: 'round' },
  { deck: 'lake-sb', at: every(4164, 4406, 30.25), style: 'round' },
  { deck: 'lake', at: every(4176, 4448, 30.25), style: 'round' },
  { deck: 'lake-nb', at: every(4176, 4448, 30.25), style: 'round' },
  { deck: 'riverside', at: [-16.8, -1.8, 16.6], style: 'round', spread: [-10.5, -5.2, 0, 5.2, 10.5] },
]
const hard: number[] = [groundKinds.main, groundKinds.road]
export const columns: Column[] = []
export const caps: Cap[] = []
function stand(
  deck: Deck,
  x: number,
  z: number,
  dx: number,
  dz: number,
  w: number,
  l: number,
  drop: number,
  round: boolean
) {
  const top = deck.top(x, z)
  if (top === undefined) return
  const foot = freewayFloor(x, z) ?? -3.2
  if (top - deck.depth - foot < 1.4) return
  columns.push({
    x,
    z,
    dx,
    dz,
    w,
    l,
    foot: foot - 0.4,
    top: top - deck.depth - drop,
    round,
    deck: deck.id,
  })
}
const overStreet = ['manor', 'mlk', 'twelfth', 'eleventh', 'riverside']
/** The bent's line under a deck and where its columns can stand. */
function setOut(deck: Deck, plan: Bents, at: number) {
  const across = overStreet.includes(deck.id)
  const middle = across ? freewayStation(deck.x[deck.x.length >> 1], deck.z[deck.z.length >> 1]).s : 0
  const line: { x: number; z: number }[] = []
  for (let t = -80; t <= 80; t += 0.25) {
    const p = across ? freewayAt(middle + t, at) : freewayAt(at, t)
    if (deck.top(p.x, p.z) !== undefined) line.push(p)
  }
  if (line.length < 8) return
  const a = line[0],
    b = line[line.length - 1],
    long = Math.hypot(b.x - a.x, b.z - a.z),
    dx = (b.x - a.x) / long,
    dz = (b.z - a.z) / long
  const spot = (t: number) => ({ x: a.x + dx * t, z: a.z + dz * t })
  const tee = plan.style === 'tee',
    half = tee ? 1.35 : 0.46
  const places: number[] = []
  if (plan.spread) places.push(...plan.spread.map((t) => long / 2 + t))
  else {
    // Clear runs of ground along the line, a hand's breadth off every lane.
    const free: [number, number][] = []
    for (let t = 0.9; t <= long - 0.9; t += 0.25) {
      const open = [-half - 0.2, 0, half + 0.2].every((k) => {
        const p = spot(t + k)
        return !hard.includes(freewayKind(p.x, p.z) ?? -1)
      })
      if (!open) continue
      const last = free.at(-1)
      if (last && t - last[1] < 0.3) last[1] = t
      else free.push([t, t])
    }
    const near = (t: number) =>
      free
        .map(([p, q]) => Math.min(q, Math.max(p, t)))
        .sort((p, q) => Math.abs(p - t) - Math.abs(q - t))[0]
    const want = tee && long < 16 ? 1 : Math.max(2, Math.round(long / (tee ? 12 : 7.4)) + 1),
      edge = tee ? 4.5 : 2
    for (let k = 0; k < want; k++) {
      const t = want === 1 ? long / 2 : edge + ((long - edge * 2) * k) / (want - 1),
        best = near(t)
      if (best !== undefined && Math.abs(best - t) < 6 && !places.some((p) => Math.abs(p - best) < 2.4))
        places.push(best)
    }
  }
  return { long, dx, dz, spot, places, tee }
}
function bent(deck: Deck, plan: Bents, at: number) {
  // The surveyed joint, or the nearest line to it with room for the columns.
  let set = setOut(deck, plan, at)
  if (!plan.spread)
    for (const shift of [2, -2, 4, -4, 6, -6]) {
      const other = setOut(deck, plan, at + shift)
      if (other && other.places.length > (set?.places.length ?? 0) + (set?.places.length ? 1 : 0))
        set = other
    }
  if (!set?.places.length) return
  const { long, dx, dz, spot, places, tee } = set
  const depth = tee ? 1.5 : 0.95
  for (const t of places) {
    const p = spot(t)
    stand(deck, p.x, p.z, dx, dz, tee ? 1.35 : 0.46, tee ? 0.75 : 0.46, depth - 0.1, !tee)
  }
  const reach = tee ? 20 : 1.4
  const [p, q] = [Math.min(...places) - reach, Math.max(...places) + reach].map((t) =>
    spot(Math.min(long - 0.5, Math.max(0.5, t)))
  )
  const ya = deck.top(p.x, p.z),
    yb = deck.top(q.x, q.z)
  if (ya !== undefined && yb !== undefined)
    caps.push({
      a: [p.x, ya - deck.depth, p.z],
      b: [q.x, yb - deck.depth, q.z],
      depth,
      width: tee ? 1.6 : 1.05,
      deck: deck.id,
    })
}

medians()
parapets()
wallTops()
export const fences = laid
for (const plan of bents) {
  const deck = structures.find((d) => d.id === plan.deck)!
  for (const at of plan.at) bent(deck, plan, at)
}

// ---- Signs and lamps ----
export interface Gantry {
  s: number
  /** Posts, west and east; one post makes a cantilever. */
  from: number
  to: number
  /** Whose traffic reads it: 1 southbound, -1 northbound. */
  facing: 1 | -1
  level: 'deck' | 'floor'
  panels: { d: number; w: number; text: string[] }[]
}
// Gantry stations are the lines of returns over the lanes in the survey. The
// words are plain, by place, and inferred.
export const gantries: Gantry[] = [
  {
    s: 84,
    from: -17.4,
    to: -5.6,
    facing: 1,
    level: 'deck',
    panels: [{ d: -11.5, w: 5.6, text: ['MLK Blvd', 'Exit 1/2 mile'] }],
  },
  {
    s: 126,
    from: 10.4,
    to: 21.8,
    facing: -1,
    level: 'deck',
    panels: [{ d: 16, w: 5.6, text: ['Upper Deck', 'No Exit 2 miles'] }],
  },
  {
    s: 331,
    from: -9.2,
    to: 12.6,
    facing: 1,
    level: 'floor',
    panels: [{ d: -3.4, w: 5, text: ['Manor Rd', 'MLK Blvd'] }],
  },
  {
    s: 572,
    from: -21,
    to: -7.4,
    facing: 1,
    level: 'deck',
    panels: [
      { d: -17, w: 5, text: ['MLK Blvd', 'Exit only'] },
      { d: -10.8, w: 4.6, text: ['San Antonio'] },
    ],
  },
  {
    s: 803,
    from: -44,
    to: -35.4,
    facing: 1,
    level: 'floor',
    panels: [{ d: -39.6, w: 4.4, text: ['MLK Blvd', '15th St'] }],
  },
  {
    s: 1205,
    from: -21.4,
    to: 23.2,
    facing: 1,
    level: 'floor',
    panels: [
      { d: -14, w: 5.6, text: ['12th St', '11th St', 'Exit right'] },
      { d: -5, w: 5, text: ['San Antonio'] },
    ],
  },
  {
    s: 1203.6,
    from: -21.4,
    to: 23.2,
    facing: -1,
    level: 'floor',
    panels: [
      { d: 8, w: 5.6, text: ['Lower Level', 'Local exits'] },
      { d: 16.4, w: 5.6, text: ['Upper Deck', 'Through traffic'] },
    ],
  },
  {
    s: 1520,
    from: -15.8,
    to: 27.4,
    facing: 1,
    level: 'floor',
    panels: [
      { d: -9.6, w: 5.6, text: ['12th St', '11th St'] },
      { d: -1, w: 5.6, text: ['8th to 3rd St', '1 mile'] },
    ],
  },
  {
    s: 1518.4,
    from: -15.8,
    to: 27.4,
    facing: -1,
    level: 'floor',
    panels: [
      { d: 10, w: 5.6, text: ['Waco'] },
      { d: 20.6, w: 5.6, text: ['15th St', 'MLK Blvd', 'Exit right'] },
    ],
  },
  {
    s: 2768,
    from: -16.4,
    to: 20.6,
    facing: 1,
    level: 'floor',
    panels: [{ d: -9.4, w: 5.8, text: ['Cesar Chavez St', 'Holly St', 'Exit right'] }],
  },
  {
    s: 2766.4,
    from: -16.4,
    to: 20.6,
    facing: -1,
    level: 'floor',
    panels: [{ d: 12.6, w: 5.8, text: ['6th to 12th St', 'Exit right'] }],
  },
  {
    s: 3296,
    from: -26,
    to: -10.6,
    facing: 1,
    level: 'floor',
    panels: [{ d: -18.6, w: 5.6, text: ['Holly St', 'Riverside Dr'] }],
  },
  {
    s: 3285,
    from: 10.4,
    to: 27.4,
    facing: -1,
    level: 'floor',
    panels: [{ d: 18.6, w: 5.6, text: ['Cesar Chavez St', '2nd to 4th St'] }],
  },
  {
    s: 4497,
    from: -14.6,
    to: 16.4,
    facing: -1,
    level: 'floor',
    panels: [{ d: 8, w: 5.6, text: ['Cesar Chavez St', 'Exit 1 mile'] }],
  },
]
export interface Post {
  x: number
  z: number
  y: number
  r: number
  top: number
}
/** A gantry's posts and the height of its beam. */
export function gantryFrame(g: Gantry) {
  const feet = [g.from, g.to].map((d) => {
    const p = freewayAt(g.s, d)
    const floor = freewayFloor(p.x, p.z) ?? 0
    return { ...p, y: g.level === 'deck' ? (freewayDecks(p.x, p.z)[0]?.y ?? floor) : floor }
  })
  const beam =
    Math.max(
      feet[0].y,
      feet[1].y,
      ...g.panels.map((k) => {
        const p = freewayAt(g.s, k.d)
        return g.level === 'deck' ? (freewayDecks(p.x, p.z)[0]?.y ?? 0) : (freewayFloor(p.x, p.z) ?? 0)
      })
    ) + 7
  return { feet, beam }
}
export interface Lamp {
  x: number
  z: number
  y: number
  /** Towards the lanes; a median pole carries two arms. */
  dx: number
  dz: number
  arms: 1 | 2
  height: number
  /** Stripped or felled in the outbreak. */
  dead: boolean
}
export const freewayLamps: Lamp[] = []
for (let s = 30, i = 0; s < 4790; s += 62, i++) {
  const m = medianAt(s)
  if (m !== undefined && !breaches.some((b) => Math.abs(b - s) < 8)) {
    const p = freewayAt(s, m)
    const under = freewayFloor(p.x, p.z)
    const deck = freewayDecks(p.x, p.z).filter((k) => k.deck.level === 1)[0]
    // Not beneath a street bridge.
    const y =
      deck && ['fifteenth', 'viaduct', 'fourth', 'lake'].includes(deck.deck.id)
        ? deck.y
        : deck
          ? undefined
          : under
    if (y !== undefined)
      freewayLamps.push({
        x: p.x,
        z: p.z,
        y: y + 0.8,
        dx: p.dz,
        dz: -p.dx,
        arms: 2,
        height: 11.2,
        dead: i % 5 === 3,
      })
  } else if (m === undefined)
    for (const d of [s < 3260 ? -23.6 : -24.8, 27.8]) {
      const p = freewayAt(s, d),
        y = freewayFloor(p.x, p.z)
      if (y === undefined || hard.includes(freewayKind(p.x, p.z) ?? -1) || freewayDecks(p.x, p.z).length)
        continue
      const k = d < 0 ? 1 : -1
      freewayLamps.push({
        x: p.x,
        z: p.z,
        y,
        dx: p.dz * k,
        dz: -p.dx * k,
        arms: 1,
        height: 12,
        dead: (i + (d < 0 ? 0 : 2)) % 4 === 1,
      })
    }
}

export const posts: Post[] = []
for (const g of gantries) {
  if (gantries.some((o) => o !== g && Math.abs(o.s - g.s) < 3 && o.facing === 1 && g.facing === -1))
    continue
  for (const f of gantryFrame(g).feet) posts.push({ x: f.x, z: f.z, y: f.y, r: 0.24, top: f.y + 7.6 })
}
for (const l of freewayLamps)
  if (l.arms === 1) posts.push({ x: l.x, z: l.z, y: l.y, r: 0.17, top: l.y + 9 })
export const inFreewayCell = (x: number, z: number, x0 = -2500, z0 = -2400, step = 10) =>
  freewayCell(Math.floor((x - x0) / step), Math.floor((z - z0) / step))
