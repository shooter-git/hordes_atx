import type { Batch, V } from './mesh'
import type { Point, Road } from './world'

// The first map's streets that run on into Zilker Park. It draws a street as
// a strip of one width along a drawn line; the park shows the paving as the
// City surveyed it. So each street that crosses the seam is laid with the
// surveyed kerbs and middle line from its last junction on, past the seam,
// and there sinks into the picture of the same paving. pipeline/zilker.py
// measures them. Only what is drawn: the street the simulation knows is still
// the first map's. docs/zilker.md.

export interface Meet {
  name: string
  p: Point[]
  /** Metres along, then the left kerb, the middle line and the right kerb. */
  rows: [number, number, number, number][]
  /** Driveways (0) and the mouths of side streets (1): a side, from and to. */
  gaps: [number, number, number, number][]
  /** How far from the middle the park's lane lines run, 0 for none. Lamar keeps the first map's lines. */
  lanes?: number
}

/** The last metres, over which the strip and its kerbs go down into the ground. */
const fall = 5
const starts = new WeakMap<Point[], number[]>()
/** How far along the whole street each of its points lies. */
function reach(p: Point[]) {
  let at = starts.get(p)
  if (!at) {
    at = [0]
    for (let i = 1; i < p.length; i++) at.push(at[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]))
    starts.set(p, at)
  }
  return at
}
export function kerbs(m: Meet, s: number): [number, number, number] {
  const { rows } = m
  let i = 1
  while (i < rows.length - 1 && rows[i][0] < s) i++
  const a = rows[i - 1],
    b = rows[i],
    t = Math.max(0, Math.min(1, (s - a[0]) / (b[0] - a[0] || 1)))
  return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t]
}

export interface Fit {
  meet: Meet
  /** Where a place across the drawn strip lies across the real street. */
  across: (along: number, d: number) => number
  /** How much of the street is still to come. */
  left: (along: number) => number
  /** How far the strip has gone down, 0 to 1. */
  sunk: (along: number) => number
  /** The driveways over one kerb, or the breaks in it, in metres along this edge. */
  gaps: (side: number, open?: number) => [number, number][]
}
/** One edge of a street that crosses the seam. */
export function meeting(r: Road, i: number): Fit | undefined {
  const meet = r.meet
  if (!meet) return
  const from = reach(r.p)[i - 1],
    all = reach(r.p)[r.p.length - 1],
    half = r.w / 2
  return {
    meet,
    across(along, d) {
      const [l, c, right] = kerbs(meet, from + along),
        side = d < 0 ? -1 : 1,
        off = Math.abs(d),
        edge = d < 0 ? l : right
      // The pair of lines in the middle and all by the kerb keep their size.
      if (off <= 0.3) return c + d
      if (off >= half - 0.5) return edge + d - side * half
      const t = (off - 0.3) / (half - 0.8)
      return (c + side * 0.3) * (1 - t) + (edge - side * 0.5) * t
    },
    left: (along) => all - from - along,
    sunk: (along) => Math.max(0, Math.min(1, 1 - (all - from - along) / fall)),
    gaps: (side, open = 0) => meet.gaps.filter((g) => g[0] === side && g[3] === open).map(([, a, b]) => [a - from, b - from]),
  }
}

/** Whether a place lies on such a street, with a margin. */
export function onMeeting(r: Road, i: number, along: number, d: number, margin: number) {
  const [l, , right] = kerbs(r.meet!, reach(r.p)[i - 1] + along)
  return d > l - margin && d < right + margin
}

/** The lines the park draws on this street, carried on to the junction. */
export function meetLines(b: Batch, r: Road, i: number, start: number, at: (along: number, d: number, up: number) => V) {
  const { lanes = 0 } = r.meet!,
    from = reach(r.p)[i - 1],
    to = reach(r.p)[i],
    all = reach(r.p)[r.p.length - 1]
  const line = (s: number, e: number, off: number, tone: number) => {
    const p = (along: number, d: number) => at(along - from, kerbs(r.meet!, along)[1] + d, 0.026)
    b.quad(p(s, off - 0.055), p(e, off - 0.055), p(e, off + 0.055), p(s, off + 0.055), tone)
  }
  // Counted back from the park's end, where its own begin.
  for (let k = Math.floor((all - to) / 3); all - k * 3 > from + start; k++) {
    const s = Math.max(from + start, all - (k + 1) * 3),
      e = Math.min(to, all - k * 3)
    if (e - s < 0.05) continue
    for (const side of [-1, 1]) {
      line(s, e, side * 0.16, 0xb08a35)
      if (lanes && k % 4 === 1) line(s, e, side * lanes, 0xb9b8b0)
    }
  }
}

/** Puts the streets that cross the seam in place of what the park left of them. */
export function meetStreets(roads: Road[], meets: Meet[]) {
  return roads.map((r) => {
    const meet = find(r, meets)
    return meet ? { ...r, p: meet.p, meet } : r
  })
}
const find = (r: Road, meets: Meet[]) =>
  meets.find((m) => m.name === r.name && r.p[0][0] === m.p[0][0] && r.p[0][1] === m.p[0][1] && Math.abs(r.p[1][0] - m.p[1][0]) < 20)
