import * as T from 'three'
import { free } from './free'
import { Batch } from './mesh'
import { parkMark, rockMark } from './parkSheet'
import { rtin } from './rtin'
import { poolBed, shapeAt, shapes } from './springsGround'
import { Row, stow } from './springsKit'
import { frame, oval, ovals, ribbon, stream, waterline, type Floor } from './springsPlan'
import type { Zilker } from './zilker'

// The ground of Barton Springs as it is drawn. Out on the lawns it is the
// park's own sheet, thinned the same way. Where a walk, a dam or the pool cuts
// through a square, the square is cut along that very line, and whatever stands
// higher there gets a face down to what is lower: kerbs, walls and steps come
// out of the plan by themselves.

type P2 = [number, number]
/** The part of a convex outline on either side of a line, or all of it on one. */
function split(p: P2[], [ax, az]: P2, [bx, bz]: P2): P2[][] {
  const side = p.map(([x, z]) => (bx - ax) * (z - az) - (bz - az) * (x - ax)),
    l = Math.hypot(bx - ax, bz - az)
  if (!side.some((s) => s > 1e-3 * l) || !side.some((s) => s < -1e-3 * l)) return [p]
  const out: [P2[], P2[]] = [[], []]
  p.forEach((q, i) => {
    const r = p[(i + 1) % p.length],
      [s, t] = [side[i], side[(i + 1) % p.length]]
    if (s >= 0) out[0].push(q)
    if (s <= 0) out[1].push(q)
    if (s * t < 0) {
      const k = s / (s - t),
        m: P2 = [q[0] + (r[0] - q[0]) * k, q[1] + (r[1] - q[1]) * k]
      out[0].push(m)
      out[1].push(m)
    }
  })
  return out.filter((q) => q.length > 2)
}
/** Whether a stretch goes through a convex outline, rather than past it. */
function through(p: P2[], a: P2, b: P2) {
  let [t0, t1] = [0, 1]
  const way = Math.sign(p.reduce((s, q, i) => s + q[0] * p[(i + 1) % p.length][1] - q[1] * p[(i + 1) % p.length][0], 0))
  for (let i = 0; i < p.length; i++) {
    const [ax, az] = p[i],
      [bx, bz] = p[(i + 1) % p.length],
      f = ([x, z]: P2) => way * ((bx - ax) * (z - az) - (bz - az) * (x - ax)),
      [s, t] = [f(a), f(b)]
    if (s <= 0 && t <= 0) return false
    if (s * t < 0) {
      const k = s / (s - t)
      if (s < 0) t0 = Math.max(t0, k)
      else t1 = Math.min(t1, k)
    }
  }
  return t1 - t0 > 1e-6
}

/** Tan concrete full of pebbles, and what else is underfoot. */
const tones: Record<Floor['kind'], number> = { walk: 0x9c8772, dam: 0x988772, step: 0xa28e78, floor: 0x978a78, rock: 0xffffff, bed: 0x6f6653 }
export const wallTone = 0x8f8370
/** Marks of the city's paint: aggregate in metres, and formed concrete. */
export const pebbles = 22000,
  formed = 11000

export type Sheet = { earth: T.BufferGeometry; made: Batch; water: T.BufferGeometry }
export function* springsSheet(park: Zilker): Generator<void, Sheet> {
  const { x: X, z: Z } = frame,
    step = 2.5,
    cols = (frame.X - X) / step,
    rows = (frame.Z - Z) / step
  const lawn = (x: number, z: number) => park.lawn(x, z)
  // Every line that goes through a square, by square.
  const lines: [P2, P2][][] = Array.from({ length: cols * rows }, () => [])
  for (const { p } of shapes)
    p.forEach((b, i) => {
      const a = p[(i + p.length - 1) % p.length]
      for (let r = Math.max(0, Math.floor((Math.min(a[1], b[1]) - Z) / step)); r <= Math.min(rows - 1, Math.floor((Math.max(a[1], b[1]) - Z) / step)); r++)
        for (let c = Math.max(0, Math.floor((Math.min(a[0], b[0]) - X) / step)); c <= Math.min(cols - 1, Math.floor((Math.max(a[0], b[0]) - X) / step)); c++) {
          const [x, z] = [X + c * step, Z + r * step]
          if (through([[x, z], [x + step, z], [x + step, z + step], [x, z + step]], a, b)) lines[r * cols + c].push([a, b])
        }
    })
  const whole = lines.map((l, i) => (l.length ? undefined : (shapeAt(X + ((i % cols) + 0.5) * step, Z + (Math.floor(i / cols) + 0.5) * step) ?? null)))

  const pos = new Row(new Float32Array(48000)),
    normal = new Row(new Float32Array(48000)),
    uv = new Row(new Float32Array(32000)),
    index = new Row(new Uint32Array(32000))
  const slope = (x: number, z: number) => {
    const u = (lawn(x - 1.25, z) - lawn(x + 1.25, z)) / 2.5,
      w = (lawn(x, z - 1.25) - lawn(x, z + 1.25)) / 2.5,
      k = Math.hypot(u, 1, w)
    return [u / k, 1 / k, w / k]
  }
  const put = (x: number, y: number, z: number, n: number[], mark: number, lean = 0) => {
    pos.push(x, y, z)
    normal.push(...n)
    uv.push((x + y * lean) / 8, (z + y * lean * 0.75) / 8 + mark)
    return pos.length / 3 - 1
  }
  // The lawns whole.
  const size = 256
  const plain = (c: number, r: number) => c < cols && r < rows && whole[r * cols + c] === null
  const net = rtin(
    size,
    (c, r) => (c <= cols && r <= rows ? lawn(X + c * step, Z + r * step) : 0),
    0.045,
    (c0, r0, c1, r1) => {
      if (c0 >= cols || r0 >= rows) return false
      const first = plain(c0, r0)
      for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) if (plain(c, r) !== first) return true
      // Along the rim every post is used, as by the sheet round it.
      return first && (c0 === 0 || r0 === 0 || c1 === cols || r1 === rows)
    }
  )
  yield
  /** Under the brink of the cliff no soil holds: there the ground is the limestone itself. */
  const stony = (x: number, z: number, cut = false) =>
    x > -3112 && x < -2986 && z > 1240 && z < 1262 && lawn(x, z) < 8.2 && (cut || z < 1258 + 1.6 * Math.sin(x * 0.7) + Math.sin(x * 0.23) || slope(x, z)[1] < 0.93)
  const known = new Map<number, number>()
  for (let i = 0; i < net.index.length; i += 3) {
    const v = [0, 1, 2].map((k) => net.index[i + k]),
      at = v.map((k) => [net.at[k * 2], net.at[k * 2 + 1]]),
      c = Math.floor((at[0][0] + at[1][0] + at[2][0]) / 3),
      r = Math.floor((at[0][1] + at[1][1] + at[2][1]) / 3)
    if (!plain(c, r)) continue
    const y = at.map(([a, b]) => lawn(X + a * step, Z + b * step))
    // The creek's bed is out of sight.
    if (Math.max(...y) < -0.25) continue
    const mark = stony(X + ((at[0][0] + at[1][0] + at[2][0]) / 3) * step, Z + ((at[0][1] + at[1][1] + at[2][1]) / 3) * step) ? rockMark : parkMark,
      own = mark === rockMark ? 1e6 : 0
    for (let k = 0; k < 3; k++) {
      let j = known.get(v[k] + own)
      if (j === undefined) {
        const [x, z] = [X + at[k][0] * step, Z + at[k][1] * step]
        known.set(v[k] + own, (j = put(x, y[k], z, slope(x, z), mark)))
      }
      index.push(j)
    }
  }
  yield

  const made = new Batch(),
    wet = { pos: new Row(new Float32Array(24000)), uv: new Row(new Float32Array(16000)), index: new Row(new Uint32Array(12000)) }
  type Piece = { p: P2[]; at: ReturnType<typeof shapeAt> }
  const under = (at: Piece['at'], x: number, z: number) => (!at ? lawn(x, z) : at.floor ? at.floor.y(x, z) : poolBed(x, z))
  const rocky = (at: Piece['at']) => !at || !at.floor || at.floor.kind === 'rock'
  /** From one shape's edge down to whatever lies lower against it, on the side that `u, v` points to. */
  const skirt = (at: Piece['at'], other: Piece['at'], a: P2, b: P2, hi: number[], u: number, v: number) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (other === at || l < 0.004) return
    const floor = other && !other.floor ? Math.min(waterline - 0.5, poolBed((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) : undefined,
      lo = [a, b].map(([x, z]) => floor ?? under(other, x, z))
    if (hi[0] - lo[0] < 0.015 && hi[1] - lo[1] < 0.015) return
    const low = lo.map((h, k) => Math.min(h - 0.04, hi[k]))
    if (rocky(at) && rocky(other)) {
      const n = [u, 0, v],
        [q, r, s, t] = [put(a[0], hi[0], a[1], n, rockMark, 1), put(b[0], hi[1], b[1], n, rockMark, 1), put(b[0], low[1], b[1], n, rockMark, 1), put(a[0], low[0], a[1], n, rockMark, 1)]
      index.push(q, r, s, q, s, t)
    } else {
      const m = made.pos.length / 3,
        w = formed + ((((a[0] - X) * -v + (a[1] - Z) * u) % 150) + 150) % 150
      made.vertex(a[0], hi[0], a[1], wallTone, w, hi[0])
      made.vertex(b[0], hi[1], b[1], wallTone, w + l, hi[1])
      made.vertex(b[0], low[1], b[1], wallTone, w + l, low[1], 0.78)
      made.vertex(a[0], low[0], a[1], wallTone, w, low[0], 0.78)
      made.triangle(m, m + 1, m + 2)
      made.triangle(m, m + 2, m + 3)
    }
  }
  const face = (piece: Piece) => {
    const { p, at } = piece,
      kind = at?.floor?.kind
    const y = p.map(([x, z]) => under(at, x, z))
    // Out of sight in the pool, but for the gravel at its shallow end.
    const drowned = at && !at.floor && Math.max(...y) < waterline - 0.35
    if (!drowned) {
      if (!at || !at.floor || kind === 'rock') {
        const first = p.map(([x, z], i) => put(x, y[i], z, at ? [0, 1, 0] : slope(x, z), at || stony(...centre(p), true) ? rockMark : parkMark))
        for (let i = 2; i < p.length; i++) index.push(first[0], first[i], first[i - 1])
      } else {
        const j = made.pos.length / 3,
          tone = tones[at.floor.kind]
        for (const [i, [x, z]] of p.entries()) made.vertex(x, y[i], z, tone, pebbles + x - X, z - Z)
        for (let i = 2; i < p.length; i++) made.triangle(j, j + i, j + i - 1)
      }
    }
    // Over the pool, and over the lower steps of the stairs that go down into it.
    if (at && (!at.floor || kind === 'step') && Math.min(...y) < waterline) {
      const j = wet.pos.length / 3
      for (const [i, [x, z]] of p.entries()) {
        wet.pos.push(x, waterline, z)
        wet.uv.push(1 + Math.max(0, waterline - y[i]), 0)
      }
      for (let i = 2; i < p.length; i++) wet.index.push(j, j + i, j + i - 1)
    }
    // Down to whatever is lower beside it.
    p.forEach((from, i) => {
      const to = p[(i + 1) % p.length],
        long = Math.hypot(to[0] - from[0], to[1] - from[1])
      if (long < 0.02) return
      let [u, v] = [(to[1] - from[1]) / long, -(to[0] - from[0]) / long]
      const spot = (t: number): P2 => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t],
        mid = spot(0.5)
      if (Math.hypot(mid[0] + u - centre(p)[0], mid[1] + v - centre(p)[1]) < Math.hypot(mid[0] - u - centre(p)[0], mid[1] - v - centre(p)[1])) [u, v] = [-u, -v]
      const beside = (t: number) => shapeAt(spot(t)[0] + u * 0.02, spot(t)[1] + v * 0.02),
        n = Math.ceil(long / 0.3)
      // One side of a square can lie against several floors.
      for (let k = 0, start = 0; k < n; k++) {
        const other = beside((k + 0.5) / n)
        let end = (k + 1) / n
        if (k + 1 < n) {
          if (beside((k + 1.5) / n) === other) continue
          let [lo, hi] = [(k + 0.5) / n, (k + 1.5) / n]
          for (let q = 0; q < 8; q++) {
            const t = (lo + hi) / 2
            if (beside(t) === other) lo = t
            else hi = t
          }
          end = lo
        }
        skirt(at, other, spot(start), spot(end), [start, end].map((t) => y[i] + (y[(i + 1) % p.length] - y[i]) * t), u, v)
        start = end
      }
    })
  }
  for (let r = 0; r < rows; r++) {
    if (r % 2) yield
    stow(made)
    for (let c = 0; c < cols; c++) {
      const at = whole[r * cols + c]
      if (at === null) continue
      const [x, z] = [X + c * step, Z + r * step],
        [nw, ne, se, sw]: P2[] = [[x, z], [x + step, z], [x + step, z + step], [x, z + step]]
      if (at) {
        face({ p: [nw, ne, se, sw], at })
        continue
      }
      // Along the two triangles the lawn is made of.
      let pieces: P2[][] = [[nw, ne, sw], [ne, se, sw]]
      for (const [a, b] of lines[r * cols + c]) pieces = pieces.flatMap((p) => (through(p, a, b) ? split(p, a, b) : [p]))
      for (const p of pieces) face({ p, at: shapeAt(...centre(p)) })
    }
  }
  // The water of Eliza Spring, of its stream, and of the pit where that goes under the walk.
  const still = (p: P2[], y: (i: number) => number, deep: number) => {
    const j = wet.pos.length / 3
    p.forEach(([x, z], i) => {
      wet.pos.push(x, y(i), z)
      wet.uv.push(1 + deep, 0)
    })
    return j
  }
  const fan = (p: P2[], y: number, deep: number) => {
    const j = still(p, () => y, deep)
    for (let i = 2; i < p.length; i++) wet.index.push(j, j + i, j + i - 1)
  }
  fan(oval(ovals[0][0] - 0.02, ovals[0][1] - 0.02), 2.6, 1.5)
  fan([[-2879, 1170], [-2871, 1170], [-2870.6, 1174.8], [-2878.6, 1176.6]], 1.5, 0.7)
  const banks = ribbon(stream, 0.98),
    n = stream.length,
    k = still(banks, (i) => stream[i < n ? i : 2 * n - 1 - i][2] + 0.24, 0.3)
  for (let i = 1; i < n; i++) wet.index.push(k + i - 1, k + i, k + 2 * n - 1 - i, k + i - 1, k + 2 * n - 1 - i, k + 2 * n - i)
  // Down from the rim, so that no gap shows between this sheet and the park's.
  for (const [n, at] of [[cols, (i: number) => [i, 0]], [cols, (i: number) => [i, rows]], [rows, (i: number) => [0, i]], [rows, (i: number) => [cols, i]]] as [number, (i: number) => P2][])
    for (let i = 0; i < n; i++) {
      const v = [at(i), at(i + 1)].map(([c, r]) => [X + c * step, Z + r * step] as P2),
        y = v.map(([x, z]) => lawn(x, z))
      const [a, b, d, e] = [0, 1, 1, 0].map((k, j) => put(v[k][0], y[k] - (j > 1 ? 1.6 : 0), v[k][1], slope(...v[k]), parkMark))
      // Seen from either side.
      index.push(a, b, d, a, d, e, a, d, b, a, e, d)
    }
  const lean = normal.done(),
    count = pos.length / 3,
    shortened = (row: Row<Uint32Array>, most: number) => {
      const list = row.done()
      if (most > 65535) return new T.BufferAttribute(list, 1)
      const short = new Uint16Array(list)
      free(list)
      return new T.BufferAttribute(short, 1)
    }
  const earth = new T.BufferGeometry()
  earth.setAttribute('position', new T.BufferAttribute(pos.done(), 3))
  earth.setAttribute('normal', new T.BufferAttribute(Int8Array.from({ length: count * 4 }, (_, i) => (i % 4 === 3 ? 0 : Math.round(lean[Math.floor(i / 4) * 3 + (i % 4)] * 127))), 4, true))
  free(lean)
  earth.setAttribute('uv', new T.BufferAttribute(uv.done(), 2))
  earth.setIndex(shortened(index, count))
  earth.computeBoundingSphere()
  const water = new T.BufferGeometry(),
    drops = wet.pos.length / 3
  water.setAttribute('position', new T.BufferAttribute(wet.pos.done(), 3))
  water.setAttribute('uv', new T.BufferAttribute(wet.uv.done(), 2))
  water.setAttribute('normal', new T.BufferAttribute(Float32Array.from({ length: drops * 3 }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3))
  water.setIndex(shortened(wet.index, drops))
  water.computeBoundingSphere()
  return { earth, made, water }
}
const centre = (p: P2[]): P2 => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]
