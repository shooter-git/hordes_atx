import type { Building, Point, Road } from './world'
import type { NowRow } from './nowPlan'
import { inside } from './siteFrame'
import { yard } from './substationPlan'
import data from './data/sports.json'
import { parkGround } from './waterlooGround'

// Playing fields, courts, greens and stands: pipeline/sports.py and
// docs/sports.md. Nothing here may import the renderer.
type Named = [string, ...number[]]
const drawn = data as unknown as {
  /** Kind, middle, half length, half width and heading of a rectangle. */
  rects: Named[]
  /** Kind and outline. */
  areas: Named[]
  /** Kind, width and centre line. */
  strips: Named[]
  /** Height and line. */
  fences: number[][]
  /** Kind, place, height and the way the lamps look. */
  poles: Named[]
  pins: number[]
  /** A rectangle of seats, with its low side: 1 to the right of its heading, -1 to the left. */
  benches: number[][]
  /** Height and outline. */
  ledges: number[][]
  /** Home plate, mound, reach of the dirt, length of a base line. */
  diamonds: number[][]
  board: number[]
  /** Squares of ground on a 2.5 m raster, as src/creekBeds.ts has them. */
  bed: { cells: number[]; cuts: number[] }
  stands: Building[]
  /** Middle of the front edge, heading, half length, depth, foot, two points of the rake, and an end cut back. */
  frames: Record<string, number[]>
  /** Rows, then the front and the back edge of the seats that lie on a slope one can walk. */
  bank: number[]
  outlines: Record<string, Point[]>
  rows: Record<string, NowRow>
}
export const pairs = (q: readonly number[]): Point[] => Array.from({ length: q.length / 2 }, (_, i) => [q[2 * i], q[2 * i + 1]])

/** The lobby of the garage behind the west stand of Myers Stadium, and how far it moved with its wall. */
export const lobby = { id: '463679', by: [-5.8, -0.8, -1.46] }
export const isStand = (id: string) => Object.hasOwn(drawn.frames, id)

/** The press box of House Park in the frame of its stand, and its roof. */
export const pressBox = [-6.5, 6.9, 14.4, 17.5, 27.2]
/** A stand in its frame: how far it reaches to either side, and the height of its rows. */
export function standPlan(id: string) {
  const [x, z, turn, half, deep, foot, , low, top, high, way = 1, bend = 0, , back = 0, rest = 0] = drawn.frames[id]
  const cut = (v: number) => (rest && v > bend ? half + ((rest - half) * Math.min(1, (v - bend) / (back - bend))) : half)
  const rows = Math.round(top / 0.79)
  return {
    x, z, turn, half, deep, foot, low, top, high, rows, bend: rest ? bend : 0,
    lo: (v: number) => (way < 0 ? -cut(v) : -half),
    hi: (v: number) => (way > 0 ? cut(v) : half),
    rise: (v: number) => low + ((high - low) * Math.min(v, top)) / top,
  }
}
/** Its rows as the solid levels that a visitor stands on. */
function levels(id: string): NowRow {
  const { x, z, turn, deep, foot, top, rows, bend, lo, hi, rise } = standPlan(id),
    [c, s] = [Math.cos(turn), Math.sin(turn)]
  const at = (u: number, v: number): Point => [x + u * c - v * s, z + u * s + v * c]
  const t: NowRow['t'] = []
  for (let k = 0; k < rows; k++) {
    const v = (k * top) / rows,
      edges = v < bend ? [v, bend, deep] : [v, deep]
    t.push([rise(v + top / rows), k ? [...edges.map((e) => at(hi(e), e)), ...edges.reverse().map((e) => at(lo(e), e))] : null])
  }
  if (id === 'now-1301') {
    const [u, U, v, V, y] = pressBox
    t.push([y, [at(u, v), at(U, v), at(U, V), at(u, V)]])
  }
  return { y: foot, t }
}
export const sports = {
  ...drawn,
  // The ground of Waterloo Park goes into the same layer of the raster.
  bed: { cells: [...drawn.bed.cells, ...parkGround.cells], cuts: [...drawn.bed.cuts, ...parkGround.cuts] },
  rows: { ...drawn.rows, ...Object.fromEntries(drawn.stands.map((b) => [b.id, levels(b.id)])) },
}

/** The outline of the seats on the slope. */
function bankRing() {
  const p = pairs(drawn.bank.slice(1))
  return [...p.slice(0, p.length / 2), ...p.slice(p.length / 2).reverse()]
}

/** Where nothing may grow, each with its bounds. */
const bare = [
  ...sports.areas.filter(([kind]) => kind !== 'fairway').map(([, ...q]) => pairs(q)),
  ...sports.rects.map(([, x, z, l, w, turn]) => corners(x, z, l + 1.5, w + 1.5, turn)),
  ...sports.strips.flatMap(([, wide, ...q]) => {
    const p = pairs(q)
    return p.slice(1).map((b, i) => {
      const a = p[i],
        l = Math.hypot(b[0] - a[0], b[1] - a[1])
      return corners((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, l / 2, wide / 2, Math.atan2(b[1] - a[1], b[0] - a[0]))
    })
  }),
  ...sports.stands.map((b) => b.p),
  bankRing(),
  yard,
  // Nor before the scoreboard, which looks north over the field.
  corners(drawn.board[0], drawn.board[1] - 6, 6, 8, 0),
].map((p) => ({ p, x: Math.min(...p.map((a) => a[0])), z: Math.min(...p.map((a) => a[1])), X: Math.max(...p.map((a) => a[0])), Z: Math.max(...p.map((a) => a[1])) }))
export function corners(x: number, z: number, l: number, w: number, turn: number): Point[] {
  const c = Math.cos(turn),
    s = Math.sin(turn)
  return ([[-l, -w], [l, -w], [l, w], [-l, w]] as Point[]).map(([u, v]) => [x + u * c - v * s, z + u * s + v * c])
}
/** Whether a tree there would stand on a pitch, a court, a track, a stand or in the substation. */
export const onPlay = (x: number, z: number) => bare.some((a) => x > a.x && x < a.X && z > a.z && z < a.Z && inside(x, z, a.p))

/** A path without the stretches that a pitch or a court has taken since. */
export function offPlay(r: Road, on = onPlay): Road[] {
  const out: Point[][] = [[]]
  let cut = false
  r.p.forEach((b, i) => {
    const a = r.p[i ? i - 1 : 0],
      n = i ? Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))) : 1
    for (let k = i ? 1 : 0; k <= (i ? n : 0); k++) {
      const q: Point = k === n && i ? b : [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n],
        run = out[out.length - 1]
      if (on(...q)) {
        cut = true
        if (run.length) out.push([])
      } else if (k === n || !i || !run.length || on(a[0] + ((b[0] - a[0]) * (k + 1)) / n, a[1] + ((b[1] - a[1]) * (k + 1)) / n)) run.push(q)
    }
  })
  return cut ? out.filter((p) => p.length > 1).map((p) => ({ ...r, p })) : [r]
}

/** Masts, goals, hoops, benches and ledges, for the simulation's list of posts. */
export function sportPosts() {
  const out: { x: number; z: number; r: number }[] = []
  const row = ([a, b]: Point, [c, d]: Point, r: number) => {
    const l = Math.hypot(c - a, d - b),
      n = Math.max(1, Math.round(l / (1.7 * r)))
    for (let k = 0; k < n; k++) out.push({ x: a + ((c - a) * (k + 0.5)) / n, z: b + ((d - b) * (k + 0.5)) / n, r })
  }
  // A mast that rises through a stand or a garage has nobody beside it.
  const solid = [...sports.stands.map((b) => b.p), ...Object.values(sports.outlines)]
  for (const [kind, x, z] of sports.poles) if (!solid.some((p) => inside(x, z, p))) out.push({ x, z, r: kind === 'mast' ? 0.36 : 0.13 })
  for (const [kind, x, z, l, w, turn] of sports.rects) {
    const at = (u: number, v: number) => out.push({ x: x + u * Math.cos(turn) - v * Math.sin(turn), z: z + u * Math.sin(turn) + v * Math.cos(turn), r: 0.1 })
    if (kind === 'football') for (const s of [-1, 1]) at(s * (l + goalBack), 0)
    if (kind.startsWith('hoop')) for (const s of [-1, 1]) at(s * (l + 0.9), 0)
    if (kind === 'tennis') for (const s of [-1, 1]) at(0, s * (w + 0.9))
    if (kind === 'sand') for (const s of [-1, 1]) at(0, s * (w - 0.6))
  }
  for (const [x, z, l, , turn] of sports.benches) {
    const [c, s] = [Math.cos(turn) * l, Math.sin(turn) * l]
    row([x - c, z - s], [x + c, z + s], 0.85)
  }
  for (const [, ...q] of sports.ledges) {
    // Along the middle of each ledge.
    const [a, b, c, d] = pairs(q),
      half = (p: Point, r: Point): Point => [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2],
      long = Math.hypot(b[0] - a[0], b[1] - a[1]) > Math.hypot(c[0] - b[0], c[1] - b[1])
    if (long) row(half(a, d), half(b, c), 0.4)
    else row(half(a, b), half(d, c), 0.4)
  }
  const [x, z, wide] = sports.board
  for (const s of [-0.36, 0.36]) out.push({ x: x + s * wide, z, r: 0.2 })
  return out
}
/** How far a football goal's post stands behind the end of the field. */
export const goalBack = 1.4
