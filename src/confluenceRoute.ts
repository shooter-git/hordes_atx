import data from './data/confluenceRoutes.json'
import type { Point } from './world'
import { shoalBarrier } from './shoalSpans'
import { latticeRail } from './lattice'
import { freewayStops } from './freewayWalk'

// The way for the infected about the Confluence, where walks with rails run
// over and beside the creek and under two streets. A net of short steps covers
// both banks, the bed, the walks and the bridges. pipeline/confluence-routes.mjs
// tries every step with the rules below. Every answer depends only on the two
// places asked about, so each player's copy of a run agrees.
type Place = { x: number; y: number; z: number }
export interface Footing {
  ground(x: number, z: number, level?: number): number
  blocked(x: number, z: number, r?: number): boolean
}
const stride = 0.25,
  climb = 0.85
/** The height come to by walking there in a straight line, or nothing if something stops it. */
export function footing(a: Place, X: number, Z: number, world: Footing, r = 0.34) {
  const n = Math.max(1, Math.ceil(Math.hypot(X - a.x, Z - a.z) / stride))
  let from = a
  for (let k = 1; k <= n; k++) {
    const x = a.x + ((X - a.x) * k) / n,
      z = a.z + ((Z - a.z) * k) / n
    if (shoalBarrier(x, z, from.y, r) || latticeRail(x, z, from.y, r) || freewayStops(from, x, z, r) || world.blocked(x, z, r)) return
    const y = world.ground(x, z, from.y)
    if (Math.abs(y - from.y) > climb) return
    from = { x, z, y }
  }
  return from.y
}
export const reaches = (a: Place, b: Place, world: Footing, r?: number) => {
  const y = footing(a, b.x, b.z, world, r)
  return y !== undefined && Math.abs(y - b.y) < 0.6
}

const net = data as unknown as {
  /** Place and height in tenths of a metre. */
  p: number[]
  /** For each, how many steps lead on to a later one, and by how many it is later. */
  l: number[]
  /** Those at the rim, from which one goes on straight. */
  rim: number[]
}
export const nodes: Place[] = []
for (let i = 0; i < net.p.length; i += 3) nodes.push({ x: net.p[i] / 10, z: net.p[i + 1] / 10, y: net.p[i + 2] / 10 })
export const links: number[][] = nodes.map(() => [])
for (let i = 0, k = 0; i < nodes.length; i++)
  for (let n = net.l[k++]; n > 0; n--) {
    const j = i + net.l[k++]
    links[i].push(j)
    links[j].push(i)
  }
const square = 8,
  key = (x: number, z: number) => Math.floor(x / square) * 4096 + Math.floor(z / square),
  squares = new Map<number, number[]>()
nodes.forEach((q, i) => {
  const k = key(q.x, q.z)
  squares.set(k, [...(squares.get(k) ?? []), i])
})
const apart = (a: number, b: number) => Math.hypot(nodes[a].x - nodes[b].x, nodes[a].z - nodes[b].z, nodes[a].y - nodes[b].y)

const fields = new Map<string, Float32Array>()
/** How far it is from everywhere to the goal: one of the places, or somewhere beyond the rim. */
function field(goal: number, to: Place) {
  const [X, Z] = [Math.round(to.x / 8) * 8, Math.round(to.z / 8) * 8],
    id = goal < 0 ? `${X},${Z}` : `${goal}`
  let f = fields.get(id)
  if (f) return f
  f = new Float32Array(nodes.length).fill(Infinity)
  // A heap of places by their distance.
  const heap: [number, number][] = []
  const push = (d: number, n: number) => {
    let i = heap.length
    heap.push([d, n])
    while (i) {
      const p = (i - 1) >> 1
      if (heap[p][0] <= heap[i][0]) break
      ;[heap[p], heap[i]] = [heap[i], heap[p]]
      i = p
    }
  }
  const pop = () => {
    const top = heap[0],
      end = heap.pop()!
    if (heap.length) {
      heap[0] = end
      for (let i = 0; ; ) {
        let c = 2 * i + 1
        if (c >= heap.length) break
        if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++
        if (heap[i][0] <= heap[c][0]) break
        ;[heap[c], heap[i]] = [heap[i], heap[c]]
        i = c
      }
    }
    return top
  }
  if (goal >= 0) push((f[goal] = 0), goal)
  else for (const n of net.rim) push((f[n] = Math.fround(Math.hypot(nodes[n].x - X, nodes[n].z - Z))), n)
  while (heap.length) {
    const [d, n] = pop()
    if (d > f[n] + 1e-3) continue
    for (const m of links[n]) {
      const e = Math.fround(d + apart(n, m))
      if (e < f[m] - 1e-3) push((f[m] = e), m)
    }
  }
  if (fields.size > 24) fields.delete(fields.keys().next().value!)
  fields.set(id, f)
  return f
}
/** The place a body goes by: the nearest one it can walk to or, on its way, the one that leaves the least to go. */
function locate(p: Place, world: Footing, f?: Float32Array) {
  const list: [number, number][] = []
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++)
      for (const n of squares.get(key(p.x + i * square, p.z + j * square)) ?? []) {
        const q = nodes[n],
          l = Math.hypot(q.x - p.x, q.z - p.z)
        if (l > 11 || Math.abs(q.y - p.y) > 5 || (f && f[n] === Infinity)) continue
        list.push([n, l + Math.abs(q.y - p.y) + (f ? f[n] : 0)])
      }
  list.sort((a, b) => a[1] - b[1] || a[0] - b[0])
  return list.find(([n]) => reaches(p, nodes[n], world, 0.33))?.[0] ?? -1
}
/** The next corner to walk to, or nothing when the straight line serves or the park is not in the way. */
export function confluenceWay(m: Place, target: Place, world: Footing): Point | undefined {
  if (!squares.has(key(m.x, m.z))) return
  const far = Math.hypot(m.x - target.x, m.z - target.z)
  if (far > 220 || (far < 13 && reaches(m, target, world, 0.33))) return
  const to = squares.has(key(target.x, target.z)) ? locate(target, world) : -1,
    f = field(to, target),
    from = locate(m, world, f)
  if (from < 0) return
  const onward = (n: number) => {
    let best = n
    for (const q of links[n]) if (f[q] + apart(n, q) < f[best] + (best === n ? 0 : apart(n, best)) + 1e-2 && f[q] < f[n]) best = q
    return best
  }
  // Beyond the last place the straight line leads on.
  if (from === onward(from) && Math.hypot(nodes[from].x - m.x, nodes[from].z - m.z) < 1.2) return
  // As far along as the way stays open, else to the first place itself.
  let next = from
  for (let k = 0, n = from; k < 4; k++) {
    const q = onward(n)
    if (q === n || !reaches(m, nodes[q], world, 0.4)) break
    next = n = q
  }
  if (next === from && Math.hypot(nodes[from].x - m.x, nodes[from].z - m.z) < 0.3) next = onward(from)
  return [nodes[next].x, nodes[next].z]
}
