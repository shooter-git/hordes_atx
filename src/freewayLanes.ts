import strips from './data/freewayLanes.json'
import { freewayDecks, freewayFloor, freewayKind, groundKinds, structures } from './freeway'
import { along, freewayAt, freewayStation, medianAt, type Point3 } from './freewayPlan'
import type { Point, World } from './world'

// Lane lines on I-35 and on the streets that cross it: where each carriageway
// lies, how many lanes fit, and the paint that belongs to it. Widths are the
// surveyed pavement; the lane counts and the paint are inferred from them.

type Row = readonly [number, number, number]
const rows = strips as unknown as { name: string; kind: 'main' | 'ramp' | 'frontage'; rows: Row[] }[]
const lane = 3.6
const paved = (k: number | undefined) => k === groundKinds.main || k === groundKinds.road

/** The surface at a station nearest a height, and whether a deck carries it. */
export function surfaceAt(x: number, z: number, near: number) {
  let y = freewayFloor(x, z),
    deck: string | undefined
  for (const d of freewayDecks(x, z))
    if (y === undefined || Math.abs(d.y - near) < Math.abs(y - near)) {
      y = d.y
      deck = d.deck.id
    }
  return y === undefined ? undefined : { y, deck }
}

export interface Section {
  s: number
  /** Edge on the driver's left (yellow) and right (white), across the axis. */
  left: number
  right: number
  y: number
}
export interface Way {
  kind: 'main' | 'ramp' | 'frontage'
  /** 1 southbound, -1 northbound. */
  way: 1 | -1
  sections: Section[]
}

const pitch = 4
const inStrips = (kind: string, side: 1 | -1, s: number) =>
  rows
    .filter((r) => r.kind === kind && r.rows[0][0] <= s && r.rows[r.rows.length - 1][0] >= s)
    .map((r) => [
      along(
        r.rows.map((q) => [q[0], q[1]]),
        s
      ),
      along(
        r.rows.map((q) => [q[0], q[2]]),
        s
      ),
    ])
    .find(([a, b]) => Math.sign(a + b) === side)
const deckSpan = (id: string, s: number): [number, number] | undefined => {
  const d = structures.find((k) => k.id === id)!
  const at = (c: number) => {
    let best: number | undefined
    for (let r = 1; r < d.rows; r++) {
      const i = (r - 1) * d.cols + c,
        j = r * d.cols + c
      const a = stations(d)[i],
        b = stations(d)[j]
      if ((a[0] - s) * (b[0] - s) <= 0 && a[0] !== b[0])
        best = a[1] + ((b[1] - a[1]) * (s - a[0])) / (b[0] - a[0])
    }
    return best
  }
  const a = at(0),
    b = at(d.cols - 1)
  return a === undefined || b === undefined ? undefined : a < b ? [a, b] : [b, a]
}
const known = new Map<string, [number, number][]>()
function stations(d: (typeof structures)[number]) {
  let list = known.get(d.id)
  if (!list) {
    list = Array.from(d.x, (x, i) => {
      const q = freewayStation(x, d.z[i])!
      return [q.s, q.d] as [number, number]
    })
    known.set(d.id, list)
  }
  return list
}

/** From the median out to the last of the pavement on the same level. */
function mainEdges(side: 1 | -1, s: number, level: number) {
  const m = medianAt(s)
  let from: number
  if (m !== undefined) from = m + side * 0.45
  else {
    const strip = inStrips('main', side, s)
    if (strip) from = side < 0 ? strip[1] : strip[0]
    else {
      const id = ['holly-sb', 'holly-nb', 'chavez-nb'].find((k) => {
        const span = deckSpan(k, s)
        return span && Math.sign(span[0] + span[1]) === side
      })
      const span = id && deckSpan(id, s)
      if (!span) return
      from = side < 0 ? span[1] - 0.45 : span[0] + 0.45
    }
  }
  let last = from,
    y = level,
    first: number | undefined
  for (let k = 0.3; k < 34; k += 0.4) {
    const p = freewayAt(s, from + side * k),
      here = surfaceAt(p.x, p.z, y)
    if (!here || Math.abs(here.y - y) > (first === undefined ? 3 : 0.35)) break
    if (!here.deck && !paved(freewayKind(p.x, p.z))) break
    y = here.y
    first ??= y
    last = from + side * k
  }
  if (first === undefined || Math.abs(last - from) < 6) return
  return { s, left: from, right: last, y: first }
}

const ways: Way[] = []
function push(kind: Way['kind'], way: 1 | -1, sections: (Section | undefined)[]) {
  let run: Section[] = []
  for (const q of [...sections, undefined]) {
    if (q) run.push(q)
    else {
      if (run.length > 4) ways.push({ kind, way, sections: run })
      run = []
    }
  }
}
for (const side of [-1, 1] as const) {
  // Southbound runs on the west of the axis, northbound on the east.
  const way = side < 0 ? 1 : -1
  const out: (Section | undefined)[] = []
  let level = freewayFloor(freewayAt(2, side * 5).x, freewayAt(2, side * 5).z) ?? 57
  for (let s = 0; s < 4796; s += pitch) {
    const e = mainEdges(side, s, level)
    if (e) level = e.y
    else {
      const p = freewayAt(s, side * 6)
      level = surfaceAt(p.x, p.z, level)?.y ?? level
    }
    out.push(e)
  }
  push('main', way, out)
  // The upper decks, and the lanes that carry them down to join the others.
  const upper: (Section | undefined)[] = []
  for (let s = 0; s < (side < 0 ? 868 : 960); s += pitch) {
    const span =
      side < 0 ? (deckSpan('upper-sb', s) ?? deckSpan('upper-sb-main', s)) : deckSpan('upper-nb', s)
    if (span) {
      const p = freewayAt(s, (span[0] + span[1]) / 2)
      const y = freewayDecks(p.x, p.z)[0]?.y
      upper.push(
        y === undefined
          ? undefined
          : {
              s,
              y,
              left: side < 0 ? span[1] - 0.45 : span[0] + 0.45,
              right: side < 0 ? span[0] + 0.45 : span[1] - 0.45,
            }
      )
      continue
    }
    const strip = inStrips('main', side, s)
    const other = rows.find(
      (r) => r.name.endsWith(side < 0 ? 'from the upper deck' : 'to the upper deck') && r.kind === 'main'
    )!
    const [a, b] = [1, 2].map((k) =>
      along(
        other.rows.map((q) => [q[0], q[k]] as const),
        s
      )
    )
    const p = freewayAt(s, (a + b) / 2)
    upper.push(
      strip && { s, left: side < 0 ? b : a, right: side < 0 ? a : b, y: freewayFloor(p.x, p.z) ?? 0 }
    )
  }
  push('main', way, upper)
}
for (const r of rows) {
  if (r.kind === 'main') continue
  const mid = r.rows[r.rows.length >> 1],
    side = mid[1] + mid[2] < 0 ? -1 : 1
  const out: (Section | undefined)[] = []
  for (let s = r.rows[0][0]; s <= r.rows[r.rows.length - 1][0]; s += pitch) {
    const [a, b] = [1, 2].map((k) =>
      along(
        r.rows.map((q) => [q[0], q[k]] as const),
        s
      )
    )
    const p = freewayAt(s, (a + b) / 2),
      y = freewayFloor(p.x, p.z)
    out.push(
      y === undefined
        ? undefined
        : { s, left: side < 0 ? b - 0.3 : a + 0.3, right: side < 0 ? a + 0.3 : b - 0.3, y }
    )
  }
  push(r.kind, side < 0 ? 1 : -1, out)
}
for (const [id, kind] of [
  ['upper-sb-ramp', 'ramp'],
  ['twelfth-ramp', 'ramp'],
  ['fifteenth-ramp', 'ramp'],
  ['keeton-sb', 'frontage'],
  ['keeton-nb', 'frontage'],
  ['lake-sb', 'frontage'],
  ['lake-nb', 'frontage'],
] as const) {
  const out: (Section | undefined)[] = []
  const deck = structures.find((d) => d.id === id)!,
    all = stations(deck).map((q) => q[0])
  for (let s = Math.min(...all); s < Math.max(...all); s += pitch) {
    const span = deckSpan(id, s)
    if (!span) continue
    const p = freewayAt(s, (span[0] + span[1]) / 2),
      y = deck.top(p.x, p.z)
    const side = span[0] + span[1] < 0 ? -1 : 1
    out.push(
      y === undefined
        ? undefined
        : {
            s,
            y,
            left: side < 0 ? span[1] - 0.55 : span[0] + 0.55,
            right: side < 0 ? span[0] + 0.55 : span[1] - 0.55,
          }
    )
  }
  push(kind, deck.x[0] !== undefined && stations(deck)[0][1] < 0 ? 1 : -1, out)
}
export const carriageways = ways

export interface Line {
  points: Point3[]
  color: 'white' | 'yellow'
  width: number
}
export interface Crossing {
  name: string
  s: number
  half: number
  d: number
}
/** Where the City's street lines meet a frontage road, by station. */
export function crossings(world: World, way: Way): Crossing[] {
  const out: Crossing[] = []
  const line = way.sections.map((q) => freewayAt(q.s, (q.left + q.right) / 2))
  for (const r of world.roads) {
    if (r.foot || !r.name || /\b35\b/.test(r.name) || r.w < 8) continue
    for (let i = 1; i < r.p.length; i++) {
      const [a, b] = [r.p[i - 1], r.p[i]]
      if (Math.max(a[0], b[0]) < 100 || Math.min(a[0], b[0]) > 1700) continue
      for (let k = 1; k < line.length; k++) {
        const hit = meet(a, b, [line[k - 1].x, line[k - 1].z], [line[k].x, line[k].z])
        if (hit === undefined) continue
        const s = way.sections[k - 1].s + (way.sections[k].s - way.sections[k - 1].s) * hit
        if (!out.some((o) => Math.abs(o.s - s) < 12))
          out.push({ name: r.name, s, half: Math.max(r.w, 13) / 2, d: 0 })
      }
    }
  }
  return out
}
function meet(a: Point, b: Point, c: Point, d: Point) {
  const ux = b[0] - a[0],
    uz = b[1] - a[1],
    vx = d[0] - c[0],
    vz = d[1] - c[1],
    k = ux * vz - uz * vx
  if (Math.abs(k) < 1e-6) return
  const t = ((c[0] - a[0]) * vz - (c[1] - a[1]) * vx) / k,
    q = ((c[0] - a[0]) * uz - (c[1] - a[1]) * ux) / k
  return t >= 0 && t <= 1 && q >= 0 && q <= 1 ? q : undefined
}

function counted(way: Way) {
  // Lanes that fit, held steady so that a taper doesn't flicker.
  const inner = way.kind === 'main' ? 0.8 : 0.35,
    outer = way.kind === 'main' ? 1 : 0.35
  const n = way.sections.map((q) =>
    Math.max(
      1,
      Math.min(
        way.kind === 'ramp' ? 1 : way.kind === 'main' ? 5 : 4,
        Math.floor((Math.abs(q.right - q.left) - inner - outer + 0.5) / lane)
      )
    )
  )
  const calm = n.map((_, i) => {
    const w = n.slice(Math.max(0, i - 7), i + 8).sort((a, b) => a - b)
    return w[w.length >> 1]
  })
  return { inner, n: calm.map((k, i) => Math.min(k, n[i])) }
}

/** All the longitudinal paint, as lines that follow the surface. */
export function* laneLines(world: World): Generator<Line | undefined> {
  let out: Line[] = []
  for (const way of ways) {
    yield* out
    yield
    out = []
    const { inner, n } = counted(way)
    const out1 = way.way === 1 ? -1 : 1 // the right-hand side, across the axis
    const stops = way.kind === 'frontage' ? crossings(world, way) : []
    const closed = (s: number) => stops.some((c) => Math.abs(s - c.s) < c.half + 5.4)
    const point = (s: number, d: number, near: number): Point3 | undefined => {
      const p = freewayAt(s, d),
        h = surfaceAt(p.x, p.z, near)
      if (!h || Math.abs(h.y - near) > 0.9) return
      if (!h.deck && !paved(freewayKind(p.x, p.z))) return
      return [p.x, h.y, p.z]
    }
    const at = (s: number) => {
      const i = Math.min(
        way.sections.length - 2,
        Math.max(0, Math.floor((s - way.sections[0].s) / pitch))
      )
      const [a, b] = [way.sections[i], way.sections[i + 1]],
        t = (s - a.s) / (b.s - a.s || 1)
      return {
        left: a.left + (b.left - a.left) * t,
        right: a.right + (b.right - a.right) * t,
        y: a.y + (b.y - a.y) * t,
        n: n[i],
      }
    }
    const from = way.sections[0].s,
      to = way.sections[way.sections.length - 1].s
    // Beyond this edge lies more pavement: another carriageway joins or leaves.
    const shared = (s: number, d: number, y: number) => {
      const p = freewayAt(s, d),
        h = surfaceAt(p.x, p.z, y)
      return !!h && Math.abs(h.y - y) < 0.35 && !h.deck && paved(freewayKind(p.x, p.z))
    }
    const strip = (
      d: (s: number) => number | undefined,
      color: Line['color'],
      width: number,
      on: number,
      off: number,
      skip = (_: number) => false
    ) => {
      let line: Point3[] = []
      const flush = () => {
        if (line.length > 1) out.push({ points: line, color, width })
        line = []
      }
      const parts = Math.max(1, Math.round(on / 1.6)),
        cycle = on + off
      for (let k = 0; ; k++) {
        const s = off
          ? (Math.ceil(from / cycle) + Math.floor(k / (parts + 1))) * cycle +
            ((k % (parts + 1)) * on) / parts
          : from + k * pitch
        if (s > to) break
        if (off && k % (parts + 1) === 0) flush()
        const v = d(s),
          here = at(s)
        const p = v === undefined || skip(s) ? undefined : point(s, v, here.y)
        if (p) line.push(p)
        else flush()
      }
      flush()
    }
    const wide = way.kind === 'main' ? 0.15 : 0.12
    strip((s) => at(s).left + out1 * inner, 'yellow', wide, 0, 0, closed)
    // The right edge follows the last lane; dotted across a ramp's mouth.
    const edge = (s: number) => {
      const q = at(s),
        room = Math.abs(q.right - q.left)
      const d = way.kind === 'main' ? inner + q.n * lane : room - inner
      return q.left + out1 * Math.min(d, room - 0.3)
    }
    const mouth = (s: number) => {
      const q = at(s)
      return way.kind !== 'frontage' && shared(s, edge(s) + out1 * 2.6, q.y)
    }
    strip(edge, 'white', wide, 0, 0, (s) => closed(s) || mouth(s))
    strip(edge, 'white', wide * 1.4, 0.9, 2.7, (s) => closed(s) || !mouth(s))
    for (let k = 1; k < 5; k++)
      strip(
        (s) => {
          const q = at(s)
          if (k >= q.n) return
          const span = way.kind === 'main' ? lane : (Math.abs(q.right - q.left) - inner * 2) / q.n
          return q.left + out1 * (inner + k * span)
        },
        'white',
        0.12,
        3.05,
        9.15,
        closed
      )
    for (const c of stops) {
      const s = c.s - way.way * (c.half + 5),
        q = s > from && s < to ? at(s) : undefined
      if (!q) continue
      const across = (e: number, a: number, b: number) =>
        [a, (a + b) / 2, b].map((d) => point(e, d, q.y)).filter((p): p is Point3 => !!p)
      const line = across(s, q.left, q.right)
      if (line.length > 1) out.push({ points: line, color: 'white', width: 0.6 })
      // Crosswalk bars on both sides of the street.
      for (const side of [-1, 1]) {
        const e = c.s + side * (c.half + 2.2),
          h = e > from && e < to ? at(e) : undefined
        if (!h) continue
        const width = Math.abs(h.right - h.left)
        for (let d = 0.5; d < width - 0.3; d += 1.25) {
          const v = h.left + out1 * d
          const bar = [-1.3, 0, 1.3].map((k) => point(e + k, v, h.y)).filter((p): p is Point3 => !!p)
          if (bar.length === 3) out.push({ points: bar, color: 'white', width: 0.5 })
        }
      }
    }
  }
  // Streets that cross over or under: a double yellow line and one lane line.
  const frontage = ways.filter((w) => w.kind === 'frontage')
  const beside = (s: number, d: number) =>
    frontage.some((w) => {
      const i = Math.round((s - w.sections[0].s) / pitch),
        q = w.sections[i]
      return q && d > Math.min(q.left, q.right) - 3.5 && d < Math.max(q.left, q.right) + 3.5
    })
  for (const r of world.roads) {
    if (r.foot || !r.name || /\b35\b/.test(r.name) || r.w < 8) continue
    yield* out
    out = []
    const one = /^E [56]TH/.test(r.name)
    for (let i = 1; i < r.p.length; i++) {
      const [a, b] = [r.p[i - 1], r.p[i]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (l < 3 || Math.max(a[0], b[0]) < 100 || Math.min(a[0], b[0]) > 1700) continue
      const u = (b[0] - a[0]) / l,
        v = (b[1] - a[1]) / l
      const offsets: [number, Line['color'], boolean][] = one
        ? [
            [-1.8, 'white', true],
            [1.8, 'white', true],
          ]
        : [
            // The spacing the City's streets carry up to the sheet's edge.
            [-0.106, 'yellow', false],
            [0.106, 'yellow', false],
            ...(r.w >= 13
              ? ([
                  [-3.465, 'white', true],
                  [3.465, 'white', true],
                ] as [number, Line['color'], boolean][])
              : []),
          ]
      for (const [o, color, dashed] of offsets) {
        let line: Point3[] = []
        const flush = () => {
          if (line.length > 1) out.push({ points: line, color, width: color === 'white' ? 0.13 : 0.108 })
          line = []
        }
        for (let t = 0; t <= l; t += 1.5) {
          const x = a[0] + u * t - v * o,
            z = a[1] + v * t + u * o
          const q =
            freewayFloor(x, z) === undefined && !freewayDecks(x, z).length
              ? undefined
              : freewayStation(x, z)
          let y: number | undefined
          if (q && !beside(q.s, q.d) && (!dashed || t % 12 < 4)) {
            const street = freewayDecks(x, z).find((d) => !d.deck.freeway)
            if (street) y = street.y
            else if (paved(freewayKind(x, z))) y = freewayFloor(x, z)
          }
          if (y === undefined) flush()
          else line.push([x, y, z])
        }
        flush()
      }
    }
  }
  yield* out
}
