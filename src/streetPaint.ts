import table from './data/streetPaint.json'
import type { Batch, V } from './mesh'
import { avenueLanes } from './congressLanes'
import type { Point, Road, World } from './world'

// Lane lines, crosswalks, stop lines, arrows and symbols for every street that
// has no fitted paint of its own. Positions along a street come from the City's
// markings inventory, lane counts and directions from OpenStreetMap: see
// pipeline/street_paint.py. How the lanes share the asphalt is worked out here,
// so the paint follows a street when its width is corrected.
//
// Everything is in the street's own frame, as `CityRenderer.road` lays it:
// `a` metres along a segment and `b` metres to its left. A `way` of 1 drives
// along the street on its right side, -1 against it.

/** Lanes along, against, shared turn lanes, cycle lanes left and right, whether it has lines, parking left and right, bus lane (2 is red). */
export type Plan = readonly number[]
type Row = {
  lanes?: number[]
  walk?: number[]
  lines?: number[]
  stop?: number[]
  yield?: number[]
  marks?: number[]
}
const { count, names, plans, roads } = table as unknown as {
  count: number
  names: string[]
  plans: Plan[]
  roads: Record<string, Row>
}
/** What the City painted on a street, by distance along its original line. */
export interface StreetPaint {
  line: Point[]
  row: Row
}

/** Ties each street of the first map to its paint. Copies made for display keep the tie. */
export function markStreets(world: World) {
  if (world.roads.length !== count) return
  for (const [n, row] of Object.entries(roads)) {
    const r = world.roads[+n]
    r.paint ??= { line: r.p, row }
  }
}

export type Line = { b: number; kind: 'centre' | 'turn' | 'lane' | 'edge'; way: number }
export interface Section {
  plan: Plan
  /** Middle, width and number of the traffic lanes. */
  mid: number
  lane: number
  lanes: { b: number; way: number }[]
  cycle: { b: number; way: number; width: number; left: boolean }[]
  /** The lane edge of the parking on the left and right, and its kind. */
  park: { b: number; depth: number; kind: number; side: 1 | -1 }[]
  lines: Line[]
  /** The red lane, from edge to edge. */
  red?: [number, number]
}

const gutter = 0.25
const depth = [0, 2.15, 5.2, 5.2]
const sections = new Map<string, Section>()
/** How a lane plan shares a street of this half width. */
export function sectionOf(plan: Plan, half: number, exact?: { lane: number; buffer: number }): Section {
  const key = plan.join() + '/' + half.toFixed(2) + (exact ? '/' + exact.lane + '/' + exact.buffer : '')
  const known = sections.get(key)
  if (known) return known
  let [along, against, shared] = plan
  const [, , , cl, cr, lined] = plan
  let park = [plan[6] ?? 0, plan[7] ?? 0]
  let cycleWidth = 1.6,
    buffer = 0.7
  const side = (k: number) => ([0, cycleWidth, cycleWidth + buffer][k ? cr : cl] ?? 0) + depth[park[k]]
  const each = () => (half * 2 - gutter * 2 - side(0) - side(1)) / (along + against + shared)
  if (each() < 2.8) park = [park[0] && 1, park[1] && 1]
  if (each() < 2.8) park = [0, 0]
  if (each() < 2.8) {
    cycleWidth = 1.25
    buffer = 0.35
  }
  // A street mapped too narrow for its lanes loses some, but never a direction.
  while (each() < 2.5 && along + against + shared > (along && against ? 2 : 1)) {
    if (shared) shared--
    else if (along > against) along--
    else against--
  }
  if (exact) {
    // The bays are outside the kerb line there, and the lanes measured: what the lanes and the strip leave is the bicycles'.
    park = [0, 0]
    buffer = exact.buffer
    cycleWidth = half - gutter - buffer - ((along + against + shared) * exact.lane) / 2
  }
  const n = along + against + shared,
    lane = Math.min(3.6, each()),
    spare = (each() - lane) * n
  const left = half - gutter - side(0) - spare / 2
  const out: Section = {
    plan,
    mid: left - (lane * n) / 2,
    lane,
    lanes: [],
    cycle: [],
    park: [],
    lines: [],
  }
  for (let k = 0; k < n; k++)
    out.lanes.push({ b: left - lane * (k + 0.5), way: k < against ? -1 : k < against + shared ? 0 : 1 })
  for (let k = 0; lined && k <= n; k++) {
    const b = left - lane * k,
      before = out.lanes[k - 1]?.way,
      after = out.lanes[k]?.way
    if (before === undefined || after === undefined) {
      if (spare > 2.4) out.lines.push({ b, kind: 'edge', way: 0 })
    } else if (before === after) out.lines.push({ b, kind: 'lane', way: after })
    else if (before && after) out.lines.push({ b, kind: 'centre', way: 0 })
    else out.lines.push({ b, kind: 'turn', way: before ? 1 : -1 })
  }
  for (const [k, s] of [
    [0, 1],
    [1, -1],
  ] as const) {
    const kind = k ? cr : cl,
      way = along && against ? -s : along ? 1 : -1
    let b = s * (half - gutter)
    const cycle = () => {
      out.cycle.push({ b: b - (s * cycleWidth) / 2, way, width: cycleWidth, left: s > 0 })
      b -= s * cycleWidth
      out.lines.push({ b, kind: 'edge', way: 0 })
    }
    if (kind === 2) {
      cycle()
      b -= s * buffer
      if (buffer) out.lines.push({ b, kind: 'edge', way: 0 })
    }
    if (park[k]) {
      b -= s * depth[park[k]]
      out.park.push({ b, depth: depth[park[k]], kind: park[k], side: s })
      if (kind === 1) out.lines.push({ b, kind: 'edge', way: 0 })
    }
    if (kind === 1) cycle()
  }
  if (plan[8] && n > 1 && !(along && against)) {
    const k = along ? n - 1 : 0,
      { b } = out.lanes[k]
    const line = out.lines.find((l) => l.kind === 'lane' && Math.abs(l.b - b) < lane * 0.51)
    if (line) line.kind = 'edge'
    if (plan[8] === 2) out.red = [b - lane / 2 + 0.06, b + lane / 2 - 0.06]
  }
  sections.set(key, out)
  return out
}

/** A street's paint, sorted onto the segments it is drawn in. */
interface Placed {
  runs: { from: number; to: number; section: Section }[]
  walks: { a: number; b: number; a1: number; b1: number; lines: boolean }[]
  stops: { a: number; b: number; b1: number; way: number; teeth: boolean }[]
  marks: { name: string; a: number; b: number; way: number }[]
}
const placed = new WeakMap<Road, Placed[]>()
function placing(r: Road, paint: StreetPaint) {
  const known = placed.get(r)
  if (known) return known
  const { line, row } = paint
  const parts: Placed[] = r.p.slice(1).map(() => ({ runs: [], walks: [], stops: [], marks: [] }))
  const frames = r.p.slice(1).map(([X, Z], i) => {
    const [x, z] = r.p[i],
      len = Math.hypot(X - x, Z - z) || 1e-6
    return { x, z, u: (X - x) / len, v: (Z - z) / len, len }
  })
  // A point by its place on the original line, wherever the street now runs.
  const point = (s: number, b: number): Point => {
    let i = 1
    let rest = s
    for (; i < line.length - 1; i++) {
      const d = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])
      if (rest <= d) break
      rest -= d
    }
    const [x, z] = line[i - 1],
      [X, Z] = line[i],
      d = Math.hypot(X - x, Z - z) || 1e-6,
      u = (X - x) / d,
      v = (Z - z) / d
    return [x + u * rest + v * b, z + v * rest - u * b]
  }
  const local = ([x, z]: Point, i: number) => {
    const f = frames[i],
      dx = x - f.x,
      dz = z - f.z
    return { a: dx * f.u + dz * f.v, b: dx * f.v - dz * f.u }
  }
  const nearest = (p: Point) => {
    let best = 0,
      least = Infinity
    for (let i = 0; i < frames.length; i++) {
      const { a, b } = local(p, i),
        d = Math.hypot(b, Math.max(0, -a, a - frames[i].len))
      if (d < least) [best, least] = [i, d]
    }
    return least < r.w + 6 ? best : -1
  }
  const half = r.w / 2,
    exact = avenueLanes(r)
  const lanes = row.lanes ?? []
  const cuts = [] as { at: number; i: number; plan: Plan }[]
  for (let k = 0; k < lanes.length; k += 2) {
    const p = point(lanes[k], 0),
      i = Math.max(0, nearest(p))
    cuts.push({
      at: k ? Math.max(0, Math.min(frames[i].len, local(p, i).a)) : 0,
      i: k ? i : 0,
      plan: plans[lanes[k + 1]],
    })
  }
  for (let i = 0; cuts.length && i < parts.length; i++) {
    const before = cuts.filter((c) => c.i < i).pop() ?? cuts[0]
    const here = [{ at: 0, plan: before.plan }, ...cuts.filter((c) => c.i === i)]
    for (let k = 0; k < here.length; k++) {
      const to = here[k + 1]?.at ?? frames[i].len
      if (to - here[k].at > 0.05)
        parts[i].runs.push({ from: here[k].at, to, section: sectionOf(here[k].plan, half, exact) })
    }
  }
  const four = (
    list: number[] = [],
    use: (i: number, a: ReturnType<typeof local>, b: ReturnType<typeof local>) => void
  ) => {
    for (let k = 0; k < list.length; k += 4) {
      const [s, b, s1, b1] = list.slice(k, k + 4).map((n) => n / 10)
      const i = nearest(point((s + s1) / 2, (b + b1) / 2))
      if (i >= 0) use(i, local(point(s, b), i), local(point(s1, b1), i))
    }
  }
  for (const [list, plain] of [
    [row.walk, false],
    [row.lines, true],
  ] as const)
    four(list, (i, p, q) => {
      // The mapped kerbs aren't always where the City's are: a walk that
      // crosses most of the street reaches both of them.
      const whole = q.b - p.b > half * 1.2,
        b = whole ? -half + 0.3 : Math.max(-half + 0.3, p.b),
        b1 = whole ? half - 0.3 : Math.min(half - 0.3, q.b),
        slope = Math.max(-0.7, Math.min(0.7, (q.a - p.a) / Math.max(1, q.b - p.b))),
        mid = (p.a + q.a) / 2,
        c = (b + b1) / 2
      if (b1 - b > 1.2)
        parts[i].walks.push({ a: mid + (b - c) * slope, b, a1: mid + (b1 - c) * slope, b1, lines: plain })
    })
  for (const [list, teeth] of [
    [row.stop, false],
    [row.yield, true],
  ] as const)
    four(list, (i, p, q) => {
      const a = (p.a + q.a) / 2,
        c = (p.b + q.b) / 2,
        section = parts[i].runs.find((s) => a >= s.from && a < s.to)?.section ?? parts[i].runs[0]?.section
      if (!section) return
      const ways = new Set(section.lanes.map((l) => l.way).filter(Boolean)),
        way = ways.size === 1 ? [...ways][0] : c < section.mid ? 1 : -1,
        own = section.lanes.filter((l) => l.way === way)
      if (!own.length) return
      const l = section.lane / 2 - 0.12
      parts[i].stops.push({
        a,
        b: Math.min(...own.map((k) => k.b)) - l,
        b1: Math.max(...own.map((k) => k.b)) + l,
        way,
        teeth,
      })
    })
  const marks = row.marks ?? []
  for (let k = 0; k < marks.length; k += 4) {
    const p = point(marks[k + 1] / 10, marks[k + 2] / 10),
      i = nearest(p)
    if (i >= 0) parts[i].marks.push({ name: names[marks[k]], ...local(p, i), way: marks[k + 3] })
  }
  placed.set(r, parts)
  return parts
}

export type Bounds = { from: number; to: number }
/** The paint of segment `i` of a street, or nothing where the survey has none. */
export function streetPaint(r: Road, i: number) {
  if (!r.paint || r.w < 5.5) return
  const part = placing(r, r.paint)[i - 1]
  return part.runs.length ? part : undefined
}
export const sectionAt = (p: Placed, a: number) =>
  (p.runs.find((q) => a < q.to) ?? p.runs[p.runs.length - 1]).section
/** Whether the City has a walk or a stop line at this end of a segment. */
export const surveyedAt = (p: Placed, a: number) =>
  p.walks.some((w) => Math.abs((w.a + w.a1) / 2 - a) < 12) || p.stops.some((s) => Math.abs(s.a - a) < 12)

const white = 0xd8d6ca,
  yellow = 0xd2a349,
  green = 0x3f7355
type Shape = readonly (readonly [number, number])[]
const bar = (t: number, q: number, t1: number, q1: number, w = 0.11): Shape => {
  const d = Math.hypot(t1 - t, q1 - q),
    x = ((q1 - q) / d) * (w / 2),
    y = ((t - t1) / d) * (w / 2)
  return [
    [t - x, q - y],
    [t + x, q + y],
    [t1 + x, q1 + y],
    [t1 - x, q1 - y],
  ]
}
const strokes = (list: number[][], w = 0.11) => list.map(([t, q, t1, q1]) => bar(t, q, t1, q1, w))
const mirror = (list: Shape[]): Shape[] => list.map((s) => s.map(([t, q]) => [t, -q] as const))
const straight: Shape[] = [
  bar(-1.45, 0, 0.4, 0, 0.16),
  [
    [0.4, -0.36],
    [0.4, 0.36],
    [1.45, 0],
  ],
]
const right: Shape[] = [
  bar(-1.35, -0.28, 0.2, -0.28, 0.17),
  bar(0.16, -0.31, 0.55, 0.12, 0.2),
  [
    [0.1, 0.12],
    [1.02, 0.12],
    [0.56, 0.72],
  ],
]
const wheel = (q: number) =>
  Array.from({ length: 8 }, (_, k) => [k, k + 1].map((j) => (j * Math.PI) / 4)).map(([f, g]) =>
    bar(
      -0.55 + 0.27 * Math.cos(f),
      q + 0.27 * Math.sin(f),
      -0.55 + 0.27 * Math.cos(g),
      q + 0.27 * Math.sin(g),
      0.07
    )
  )
const rider: Shape[] = [
  ...wheel(-0.36),
  ...wheel(0.36),
  ...strokes(
    [
      [-0.55, -0.36, -0.05, -0.12],
      [-0.55, 0.36, 0.05, 0.2],
      [-0.55, 0, 0, 0.18],
      [0, -0.14, 0.62, 0.04],
      [0.5, 0.02, 0.12, 0.26],
    ],
    0.1
  ),
  bar(0.7, 0.09, 0.92, 0.09, 0.22),
]
const vee = (t: number, w = 0.42) =>
  strokes(
    [
      [t, -w, t + 0.32, 0],
      [t + 0.32, 0, t, w],
    ],
    0.13
  )
const shift = (list: Shape[], t: number, q = 0): Shape[] =>
  list.map((s) => s.map(([x, y]) => [x + t, y + q] as const))
const letters: Record<string, number[][]> = {
  O: [
    [-1.2, -0.2, 1.2, -0.2],
    [-1.2, 0.2, 1.2, 0.2],
    [-1.13, -0.2, -1.13, 0.2],
    [1.13, -0.2, 1.13, 0.2],
  ],
  N: [
    [-1.2, -0.2, 1.2, -0.2],
    [-1.2, 0.2, 1.2, 0.2],
    [1.2, -0.18, -1.2, 0.18],
  ],
  L: [
    [-1.2, -0.2, 1.2, -0.2],
    [-1.13, -0.2, -1.13, 0.2],
  ],
  Y: [
    [-1.2, 0, 0.1, 0],
    [0.1, 0, 1.2, -0.21],
    [0.1, 0, 1.2, 0.21],
  ],
  B: [
    [-1.2, -0.2, 1.2, -0.2],
    [-1.13, -0.2, -1.13, 0.16],
    [0.05, -0.2, 0.05, 0.16],
    [1.13, -0.2, 1.13, 0.16],
    [-1.1, 0.19, 0, 0.19],
    [0.1, 0.19, 1.1, 0.19],
  ],
  U: [
    [-1.2, -0.2, 1.2, -0.2],
    [-1.2, 0.2, 1.2, 0.2],
    [-1.13, -0.2, -1.13, 0.2],
  ],
  S: [
    [-1.13, -0.2, -1.13, 0.2],
    [0, -0.2, 0, 0.2],
    [1.13, -0.2, 1.13, 0.2],
    [-1.1, 0.2, 0, 0.2],
    [0, -0.2, 1.1, -0.2],
  ],
}
const word = (text: string) =>
  [...text].flatMap((c, k) => shift(strokes(letters[c], 0.1), 0, (k - (text.length - 1) / 2) * 0.58))
const glyphs: Record<string, Shape[]> = {
  through: straight,
  right,
  left: mirror(right),
  'right-through': [...straight, ...shift(right.slice(1), -0.55, 0.3)],
  'left-through': [...straight, ...mirror(shift(right.slice(1), -0.55, 0.3))],
  sides: [...right, ...mirror(right)],
  all: [...straight, ...shift(right.slice(1), -0.55, 0.3), ...mirror(shift(right.slice(1), -0.55, 0.3))],
  only: word('ONLY'),
  bus: word('BUS'),
  rider,
  sharrow: [...shift(rider, -0.5), ...vee(0.7), ...vee(1.15)],
  'bike-arrow': straight.map((s) => s.map(([t, q]) => [t * 0.62, q * 0.7] as const)),
  chevron: vee(-0.15),
}

export type Rect = (a: number, a1: number, b: number, b1: number, color: number, height: number) => void
export type Face = (points: Point[], color: number, height: number) => void

/** A flat convex shape, facing up whichever way round it was given. */
export function layPaint(batch: Batch, p: V[], color: number) {
  const n = batch.pos.length / 3
  for (const q of p) batch.vertex(q[0], q[1], q[2], color, q[0] / 6, q[2] / 6)
  const [a, b, c] = p
  const up = (b[2] - a[2]) * (c[0] - a[0]) > (b[0] - a[0]) * (c[2] - a[2])
  for (let k = 2; k < p.length; k++) batch.triangle(n, n + (up ? k - 1 : k), n + (up ? k : k - 1))
}

/** Paints segment `i` between its junctions. `edge` is where the crossing asphalt ends. */
export function paintStreet(part: Placed, length: number, edge: Bounds, rect: Rect, face: Face) {
  const walks = part.walks.map((w) => {
    // Clear of the crossing street, on whichever end it belongs to.
    const mid = (w.a + w.a1) / 2,
      reach = 1.6 + Math.abs(w.a1 - w.a) / 2
    let to = mid
    if (edge.from && mid < length / 2) to = Math.max(mid, edge.from + reach)
    if (edge.to < length && mid > length / 2) to = Math.min(mid, edge.to - reach)
    return { ...w, a: w.a + to - mid, a1: w.a1 + to - mid, mid: to, reach }
  })
  for (const w of walks) {
    const at = (b: number) => w.a + ((b - w.b) / (w.b1 - w.b)) * (w.a1 - w.a)
    if (w.lines) {
      for (const s of [-1.45, 1.45])
        face(
          [
            [w.a + s - 0.15, w.b],
            [w.a + s + 0.15, w.b],
            [w.a1 + s + 0.15, w.b1],
            [w.a1 + s - 0.15, w.b1],
          ],
          white,
          0.04
        )
      continue
    }
    const n = Math.max(2, Math.round((w.b1 - w.b) / 1.22)),
      pitch = (w.b1 - w.b) / n
    for (let k = 0; k < n; k++) {
      const b = w.b + (k + 0.25) * pitch,
        a = at(b + pitch / 4)
      rect(a - 1.52, a + 1.52, b, b + pitch / 2, white, 0.04)
    }
  }
  const stops = part.stops.map((s) => {
    // Never on the walk it guards, nor past the end of the street.
    let a = s.a
    for (const w of walks) if (Math.abs(w.mid - a) < w.reach + 2.5) a = w.mid - s.way * (w.reach + 1.2)
    a = Math.max(edge.from + 0.4, Math.min(edge.to - 0.4, a))
    return { ...s, a }
  })
  for (const s of stops) {
    if (!s.teeth) {
      rect(s.a - 0.22, s.a + 0.22, s.b, s.b1, white, 0.041)
      continue
    }
    const n = Math.max(2, Math.round((s.b1 - s.b) / 0.75))
    for (let k = 0; k < n; k++) {
      const b = s.b + ((k + 0.15) * (s.b1 - s.b)) / n,
        b1 = s.b + ((k + 0.85) * (s.b1 - s.b)) / n
      face(
        [
          [s.a + 0.3 * s.way, b],
          [s.a + 0.3 * s.way, b1],
          [s.a - 0.3 * s.way, (b + b1) / 2],
        ],
        white,
        0.041
      )
    }
  }
  // Lines stop short of every walk, and at the stop line in front of it.
  let open: [number, number][] = [[edge.from, edge.to]]
  const close = (lo: number, hi: number) => {
    open = open.flatMap(([a, b]): [number, number][] =>
      hi <= a || lo >= b
        ? [[a, b]]
        : [[a, lo] as [number, number], [hi, b] as [number, number]].filter(([p, q]) => q - p > 6)
    )
  }
  for (const w of walks) {
    let lo = w.mid - w.reach - 0.3,
      hi = w.mid + w.reach + 0.3
    for (const s of stops)
      if (Math.abs(s.a - w.mid) < 9) {
        if (s.a < w.mid && s.way > 0) lo = Math.min(lo, s.a)
        if (s.a > w.mid && s.way < 0) hi = Math.max(hi, s.a)
      }
    close(lo, hi)
  }
  for (const s of stops) if (s.a < edge.from + 6) close(edge.from - 1, s.a)
  for (const s of stops) if (s.a > edge.to - 6) close(s.a, edge.to + 1)
  for (const run of part.runs)
    for (const [lo, hi] of open) {
      const from = Math.max(lo, run.from),
        to = Math.min(hi, run.to)
      if (to - from < 0.4) continue
      // Lanes are solid for the last car lengths before a stop line.
      const held = (way: number) =>
        stops.some((s) => s.way === way && Math.abs(s.a - (way > 0 ? hi : lo)) < 1.5)
      const solid = (a: number, b: number, at: number, w: number, color: number) => {
        const n = Math.ceil((b - a) / 5)
        for (let k = 0; k < n; k++)
          rect(a + ((b - a) * k) / n, a + ((b - a) * (k + 1)) / n, at - w / 2, at + w / 2, color, 0.028)
      }
      const dashed = (a: number, b: number, at: number, color: number) => {
        for (let s = Math.ceil((a - lo) / 12.2) * 12.2 + lo; s + 3.05 <= b; s += 12.2)
          rect(s, s + 3.05, at - 0.055, at + 0.055, color, 0.031)
      }
      for (const { b, kind, way } of run.section.lines) {
        if (kind === 'edge') solid(from, to, b, 0.12, white)
        else if (kind === 'centre') for (const s of [-0.11, 0.11]) solid(from, to, b + s, 0.11, yellow)
        else if (kind === 'turn') {
          solid(from, to, b + way * 0.11, 0.11, yellow)
          dashed(from, to, b - way * 0.11, yellow)
        } else {
          const wait = held(way) ? 13 : 0
          const a = way > 0 ? from : Math.max(from, Math.min(to, lo + wait)),
            z = way > 0 ? Math.min(to, Math.max(from, hi - wait)) : to
          if (z > a) dashed(a, z, b, white)
          if (way > 0 && to > z) solid(z, to, b, 0.11, white)
          if (way < 0 && a > from) solid(from, a, b, 0.11, white)
        }
      }
    }
  const clear = (a: number, by: number) =>
    a > edge.from + by &&
    a < edge.to - by &&
    walks.every((w) => Math.abs(w.mid - a) > w.reach + by) &&
    stops.every((s) => Math.abs(s.a - a) > by + 0.2)
  const drawn: { a: number; b: number }[] = []
  for (const { name, a, b, way } of part.marks) {
    const section = sectionAt(part, a)
    if (name === 'L' || name === 'T' || name === 'stall') {
      const bay = section.park.find((p) => p.side === (b > 0 ? 1 : -1))
      if (!bay || !clear(a, 0.8)) continue
      const out = bay.b + bay.side * (bay.depth - 0.2),
        // Bays lean the way a car turns into them.
        lean =
          bay.kind === 1
            ? 0
            : bay.depth *
              0.58 *
              (bay.kind === 2 ? 1 : -1) *
              (section.lanes.some((l) => l.way === -bay.side) ? -bay.side : bay.side)
      face(
        [
          [a - 0.05, bay.b],
          [a + 0.05, bay.b],
          [a + lean + 0.05, out],
          [a + lean - 0.05, out],
        ],
        white,
        0.03
      )
      if (name !== 'stall')
        rect(a - (name === 'T' ? 0.6 : 0), a + 0.6, bay.b - 0.05, bay.b + 0.05, white, 0.032)
      continue
    }
    const near = <T extends { b: number; way: number }>(list: T[]) =>
      list.reduce<T | undefined>(
        (p, q) => (p && Math.abs(p.b - b) <= Math.abs(q.b - b) ? p : q),
        undefined
      )
    const cycling = !['only', 'bus'].includes(name) && !/left|right|through|sides|all/.test(name)
    const lane = near(
      cycling && section.cycle.length && name !== 'sharrow'
        ? section.cycle
        : section.lanes.filter((l) => l.way === way || !l.way)
    )
    if (name === 'pad' || name === 'pads') {
      const w = lane && 'width' in lane ? (lane.width as number) / 2 - 0.1 : 0.7,
        c = lane && 'width' in lane ? lane.b : b
      if (!section.cycle.length || a < edge.from || a > edge.to) continue
      for (const s of name === 'pad' ? [0] : [-0.9, 0.9])
        rect(a + s - 0.6, a + s + 0.6, c - w, c + w, green, 0.033)
      continue
    }
    const shapes = glyphs[name]
    if (!shapes || !lane || !clear(a, 1.5)) continue
    // Two arrows of a street with fewer lanes here than it has would be a blot.
    if (drawn.some((d) => Math.abs(d.b - lane.b) < 1 && Math.abs(d.a - a) < 2.6)) continue
    drawn.push({ a, b: lane.b })
    const go = lane.way || way
    for (const s of shapes)
      face(
        s.map(([t, q]) => [a + go * t, lane.b - go * q] as Point),
        white,
        0.036
      )
  }
}
