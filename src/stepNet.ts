import { shoalBarrier } from './shoalSpans'
import { latticeRail } from './lattice'
import { freewayStops } from './freewayWalk'
import type { Point } from './world'

// A net of short steps, laid by one of the scripts in pipeline/ that try every
// step with the rules below, and the way through it for the infected. Every
// answer depends only on the two places asked about, so each player's copy of
// a run agrees.
export type Place = { x: number; y: number; z: number }
export interface Footing {
  ground(x: number, z: number, level?: number): number
  blocked(x: number, z: number, r?: number): boolean
}
const stride = 0.25,
  climb = 0.85
/**
 * The height come to by walking there in a straight line, or nothing if
 * something stops it. It is tried at even distances from the far end, so that
 * a line once found open stays so all along it.
 */
export function footing(a: Place, X: number, Z: number, world: Footing, wide = 0.33) {
  const l = Math.hypot(X - a.x, Z - a.z)
  let from = a
  for (let k = Math.ceil(l / stride) - 1; k >= 0; k--) {
    const t = (k * stride) / l,
      x = X + (a.x - X) * t,
      z = Z + (a.z - Z) * t,
      // One who leans on a rail or a corner may step away from it.
      r = l - k * stride < 0.6 ? Math.min(wide, 0.3) : wide
    if (shoalBarrier(x, z, from.y, r) || latticeRail(x, z, from.y, r) || freewayStops(from, x, z, r) || world.blocked(x, z, r)) return
    const y = world.ground(x, z, from.y)
    // Nor may what it comes down to be shut, as in the simulation's own steps.
    if (Math.abs(y - from.y) > climb || (y < from.y && shoalBarrier(x, z, y, r))) return
    from = { x, z, y }
  }
  return from.y
}
export const reaches = (a: Place, b: Place, world: Footing, r?: number) => {
  const y = footing(a, b.x, b.z, world, r)
  return y !== undefined && Math.abs(y - b.y) < 0.6
}

export type Net = {
  /** Place and height in tenths of a metre. */
  p: number[]
  /** For each, how many steps lead on to a later one, and by how many it is later. */
  l: number[]
  /** Those at the rim, from which one goes on straight. */
  rim: number[]
}
/** `deck` tells the walks of the place from the ground outside, where one at the rim goes straight on. */
export function stepNet(net: Net, deck: (x: number, z: number, level?: number) => number | undefined) {
  const nodes: Place[] = []
  for (let i = 0; i < net.p.length; i += 3) nodes.push({ x: net.p[i] / 10, z: net.p[i + 1] / 10, y: net.p[i + 2] / 10 })
  const links: number[][] = nodes.map(() => [])
  for (let i = 0, k = 0; i < nodes.length; i++)
    for (let n = net.l[k++]; n > 0; n--) {
      const j = i + net.l[k++]
      links[i].push(j)
      links[j].push(i)
    }
  const rim = new Set(net.rim)
  const square = 8,
    key = (x: number, z: number) => Math.floor(x / square) * 4096 + Math.floor(z / square),
    squares = new Map<number, number[]>()
  nodes.forEach((q, i) => {
    const k = key(q.x, q.z)
    squares.set(k, [...(squares.get(k) ?? []), i])
  })
  /** Where the net is near enough to matter: its squares and those beside them. */
  const about = new Set<number>()
  for (const { x, z } of nodes) for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) about.add(key(x + i * square, z + j * square))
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
  /**
   * The place a body goes by, of those it can walk straight to: the nearest or,
   * on its way, the one that leaves the least to go. What is left shrinks with
   * every step towards it, so nobody turns back halfway.
   */
  function locate(p: Place, world: Footing, f?: Float32Array) {
    const list: [number, number][] = []
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (const n of squares.get(key(p.x + i * square, p.z + j * square)) ?? []) {
          const q = nodes[n],
            l = Math.hypot(q.x - p.x, q.z - p.z),
            h = Math.abs(q.y - p.y)
          if (l > 9 || h > 1 + 1.4 * l || (f && f[n] === Infinity)) continue
          list.push([n, Math.hypot(l, h) + (f ? f[n] : 0)])
        }
    list.sort((a, b) => a[1] - b[1] || a[0] - b[0])
    for (const [n] of list) if (reaches(p, nodes[n], world)) return n
    // Somebody hunted may be in the air or on a car: the nearest place will do.
    return f || !list.length ? -1 : list[0][0]
  }
  /** The next corner to walk to, or nothing when the straight line serves or the net is not in the way. */
  function way(m: Place, target: Place, world: Footing): Point | undefined {
    if (!about.has(key(m.x, m.z))) return
    const far = Math.hypot(m.x - target.x, m.z - target.z)
    if (far > 600 || (far < 13 && reaches(m, target, world))) return
    const goal = about.has(key(target.x, target.z)) ? locate(target, world) : -1,
      f = field(goal, target)
    let n = locate(m, world, f)
    if (n < 0) return
    const off = Math.hypot(nodes[n].x - m.x, nodes[n].z - m.z)
    if (off < 0.4) {
      let next = n
      for (const q of links[n]) if (f[q] + apart(n, q) < f[n] + 0.01 && (next === n || f[q] + apart(n, q) < f[next] + apart(n, next))) next = q
      // At the goal, or at the rim: the straight line leads on.
      if (next === n) return
      // Round a tight corner only from the very place the step was tried from.
      if (off < 0.12 || reaches(m, nodes[next], world)) n = next
    }
    // Past the rim it goes on straight, and does not turn back for the last place.
    if (goal < 0 && rim.has(n) && (nodes[n].x - m.x) * (target.x - m.x) + (nodes[n].z - m.z) * (target.z - m.z) < 0) {
      const walk = deck(m.x, m.z, m.y)
      if (walk === undefined || Math.abs(walk - m.y) > 0.4) return
    }
    return [nodes[n].x, nodes[n].z]
  }
  return { nodes, links, way }
}
