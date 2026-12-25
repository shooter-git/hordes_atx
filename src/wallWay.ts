import type { Point } from './world'

// The way round a few straight walls for whoever chases somebody behind them:
// corners a step off the walls, and the shortest way from each to each. It is
// worked out once, when somebody first needs it.
export type Wall = { a: Point; b: Point; gate?: boolean }
type Spot = { x: number; z: number }

const side = (p: Point, q: Point, r: Point) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
export const crosses = (a: Point, b: Point, c: Point, d: Point) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0
/** The square of a point's distance from a stretch. */
export function off(p: Point, q: Point, r: Point) {
  const x = q[0] - p[0],
    z = q[1] - p[1],
    t = Math.max(0, Math.min(1, ((r[0] - p[0]) * x + (r[1] - p[1]) * z) / (x * x + z * z || 1))),
    u = p[0] + x * t - r[0],
    v = p[1] + z * t - r[1]
  return u * u + v * v
}

type Options = {
  /** Metres from the walls within which a pursuer and a quarry count. */
  near: number
  far: number
  /** Half the walls' thickness. */
  wide?: number
  /** Places to walk by; without them, places round both ends of every wall. */
  at?: () => Point[]
}
/** Answers with the next corner to walk to, or nothing where the way is clear. */
export function wallWay(walls: Wall[], { near, far, wide = 0, at: corners }: Options) {
  const shut = walls.filter((w) => !w.gate)
  const through = (a: Point, b: Point) => shut.some((w) => crosses(a, b, w.a, w.b))
  /** Whether a straight line keeps its distance from the walls. */
  const clear = (a: Point, b: Point, room: number) =>
    !through(a, b) && !shut.some((w) => off(a, b, w.a) < room * room || off(a, b, w.b) < room * room || off(w.a, w.b, a) < room * room || off(w.a, w.b, b) < room * room)
  const ends = walls.flatMap((w) => [w.a, w.b])
  const [west, east, north, south] = [Math.min(...ends.map((p) => p[0])), Math.max(...ends.map((p) => p[0])), Math.min(...ends.map((p) => p[1])), Math.max(...ends.map((p) => p[1]))]
  const by = ({ x, z }: Spot, d: number) => x > west - d && x < east + d && z > north - d && z < south + d

  // Eight places round every end, as far as they stand clear of the walls.
  const round = () => {
    const out: Point[] = []
    for (const [x, z] of ends)
      for (let k = 0; k < 8; k++) {
        const p: Point = [x + (1.15 + wide) * Math.cos((k * Math.PI) / 4), z + (1.15 + wide) * Math.sin((k * Math.PI) / 4)]
        if (shut.every((w) => off(w.a, w.b, p) > (0.7 + wide) ** 2) && out.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.5)) out.push(p)
      }
    return out
  }
  let known: { at: Point[]; way: Float64Array } | undefined
  function plan() {
    const at = (corners ?? round)(),
      n = at.length,
      way = new Float64Array(n * n).fill(Infinity)
    for (let i = 0; i < n; i++)
      for (let j = 0; j <= i; j++) if (i === j || clear(at[i], at[j], 0.62 + wide)) way[i * n + j] = way[j * n + i] = Math.hypot(at[i][0] - at[j][0], at[i][1] - at[j][1])
    for (let k = 0; k < n; k++)
      for (let i = 0; i < n; i++) {
        const l = way[i * n + k]
        if (l < Infinity) for (let j = 0; j < n; j++) if (l + way[k * n + j] < way[i * n + j]) way[i * n + j] = l + way[k * n + j]
      }
    return { at, way }
  }
  return (m: Spot, target: Spot): Point | undefined => {
    if (!by(m, near) || !by(target, far)) return
    const from: Point = [m.x, m.z],
      to: Point = [target.x, target.z]
    if (clear(from, to, 0.28 + wide)) return
    const { at, way } = (known ??= plan()),
      n = at.length,
      last = at.map((p) => (through(p, to) ? Infinity : Math.hypot(p[0] - to[0], p[1] - to[1])))
    // One who hugs the wall may leave it at a slant, but nobody drifts closer.
    const gap = Math.sqrt(Math.min(...shut.map((w) => off(w.a, w.b, from)))),
      least = 0.34 + wide,
      room = gap > 0.5 + wide ? 0.5 + wide : gap > least ? least : Math.max(0.02, gap - 0.01)
    const list = at.map((p, i): [number, number] => {
      const l = Math.hypot(p[0] - from[0], p[1] - from[1])
      let rest = Infinity
      for (let j = 0; j < n; j++) rest = Math.min(rest, way[i * n + j] + last[j])
      return [l < 0.45 ? Infinity : l + rest, i]
    })
    const next = list.sort((a, b) => a[0] - b[0] || a[1] - b[1]).find(([l, i]) => l < Infinity && clear(from, at[i], room))?.[1] ?? -1
    return next < 0 ? undefined : at[next]
  }
}
