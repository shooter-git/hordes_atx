import { clamp, type SkyGrid } from './city'

// Course finding for an aircraft flying itself across the city: the
// shortest way from one point to another at a given height, going around
// every roof in the grid that rises above it.
export type Waypoint = [number, number]

// Column and row offsets of the eight neighbours, and the step to each.
const dcs = [1, -1, 0, 0, 1, 1, -1, -1],
  drs = [0, 0, 1, -1, 1, -1, 1, -1],
  steps = [1, 1, 1, 1, Math.SQRT2, Math.SQRT2, Math.SQRT2, Math.SQRT2]

const cellAt = (g: SkyGrid, x: number, z: number) =>
  clamp(Math.floor((z - g.z) / g.cell), 0, g.rows - 1) * g.cols + clamp(Math.floor((x - g.x) / g.cell), 0, g.cols - 1)

// The turning points of the shortest course from a to b whose cells all
// lie at or under ceiling, ending at b; undefined when there is none. The
// cells holding a and b are always open: the aircraft rises and lets down
// there vertically.
export function detour(g: SkyGrid, a: Waypoint, b: Waypoint, ceiling: number) {
  const work = searching(g, a, b, ceiling)
  for (;;) {
    const r = work.next()
    if (r.done) return r.value
  }
}

// The same search, pausing every few thousand cells so a caller can spread
// it over frames.
export function* searching(g: SkyGrid, a: Waypoint, b: Waypoint, ceiling: number): Generator<undefined, Waypoint[] | undefined> {
  const { cols, rows, cell, top } = g
  const start = cellAt(g, ...a),
    goal = cellAt(g, ...b)
  const open = (i: number) => top[i] <= ceiling || i === start || i === goal
  const n = cols * rows,
    cost = new Float64Array(n).fill(Infinity),
    from = new Int32Array(n).fill(-1),
    done = new Uint8Array(n)
  const gc = goal % cols,
    gr = (goal / cols) | 0
  const guess = (i: number) => {
    const dc = Math.abs((i % cols) - gc),
      dr = Math.abs(((i / cols) | 0) - gr)
    return Math.max(dc, dr) + (Math.SQRT2 - 1) * Math.min(dc, dr)
  }
  // Binary heap of cells by estimated total length.
  let size = 0,
    heap = new Int32Array(1024),
    rank = new Float64Array(1024)
  const push = (i: number, f: number) => {
    if (size === heap.length) {
      const h = new Int32Array(size * 2),
        r = new Float64Array(size * 2)
      h.set(heap)
      r.set(rank)
      heap = h
      rank = r
    }
    let k = size++
    while (k > 0) {
      const p = (k - 1) >> 1
      if (rank[p] <= f) break
      heap[k] = heap[p]
      rank[k] = rank[p]
      k = p
    }
    heap[k] = i
    rank[k] = f
  }
  const pop = () => {
    const i = heap[0],
      li = heap[--size],
      lf = rank[size]
    let k = 0
    for (;;) {
      let c = 2 * k + 1
      if (c >= size) break
      if (c + 1 < size && rank[c + 1] < rank[c]) c++
      if (rank[c] >= lf) break
      heap[k] = heap[c]
      rank[k] = rank[c]
      k = c
    }
    heap[k] = li
    rank[k] = lf
    return i
  }
  cost[start] = 0
  push(start, guess(start))
  let visits = 0
  while (size) {
    if (++visits % 3000 === 0) yield
    const i = pop()
    if (done[i]) continue
    done[i] = 1
    if (i === goal) break
    const c = i % cols,
      r = (i / cols) | 0
    for (let m = 0; m < 8; m++) {
      const dc = dcs[m],
        dr = drs[m],
        nc = c + dc,
        nr = r + dr
      if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue
      const j = nr * cols + nc
      // No cutting a roof's corner on a diagonal.
      if (done[j] || !open(j) || (dc && dr && (!open(r * cols + nc) || !open(nr * cols + c)))) continue
      const t = cost[i] + steps[m]
      if (t < cost[j]) {
        cost[j] = t
        from[j] = i
        push(j, t + guess(j))
      }
    }
  }
  if (!done[goal]) return
  const cells: number[] = []
  for (let i = goal; i !== -1; i = from[i]) cells.push(i)
  cells.reverse()
  const centre = (i: number): Waypoint => [g.x + ((i % cols) + 0.5) * cell, g.z + (((i / cols) | 0) + 0.5) * cell]
  const points: Waypoint[] = cells.map(centre)
  points[0] = a
  points[points.length - 1] = b
  // Pull the stepped cell path straight: from each turning point, run to
  // the farthest later point in clear sight.
  const clear = (p: Waypoint, q: Waypoint) => {
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]),
      m = Math.ceil(d / (cell / 3))
    for (let k = 1; k < m; k++) if (!open(cellAt(g, p[0] + ((q[0] - p[0]) * k) / m, p[1] + ((q[1] - p[1]) * k) / m))) return false
    return true
  }
  const out: Waypoint[] = []
  let at = 0
  while (at < points.length - 1) {
    let next = at + 1
    while (next + 1 < points.length && clear(points[at], points[next + 1])) next++
    out.push(points[next])
    at = next
  }
  return out
}

// The highest cell along a course, from a through each turning point.
export function courseTop(g: SkyGrid, a: Waypoint, path: Waypoint[]) {
  let high = -Infinity,
    p = a
  for (const q of path) {
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]),
      m = Math.max(1, Math.ceil(d / (g.cell / 3)))
    for (let k = 0; k <= m; k++) high = Math.max(high, g.top[cellAt(g, p[0] + ((q[0] - p[0]) * k) / m, p[1] + ((q[1] - p[1]) * k) / m)])
    p = q
  }
  return high
}
