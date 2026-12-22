import { freewayCell, freewayDecks, freewayFloor } from './freeway'
import { freewayStops } from './freewayWalk'

// The way round for the infected. Everywhere else they walk straight at what
// they hunt. At I-35 a straight line can end at a retaining wall or under the
// deck a player stands on, so there they follow a field of 4 m steps laid out
// from the player's place, over the ramps, streets and bridges that really
// join. Every answer depends only on the two places asked about: the maps
// below are memory, not state, so each player's copy of a run agrees.

type Place = { x: number; y: number; z: number }
interface Ground {
  ground(x: number, z: number, level?: number): number
  blocked(x: number, z: number, r?: number): boolean
  wet(x: number, z: number): boolean
}
const step = 4
const reach = 2600 // places searched from a player, about 100 m of open ground
interface Node extends Place {
  id: number
  i: number
  j: number
  links?: Node[]
}
export function freewayRoutes(world: Ground) {
  const nodes = new Map<number, Node[]>()
  let count = 0
  const square = (i: number, j: number) => (i + 1024) * 8192 + j + 2048
  const centre = (n: number) => (n + 0.5) * step

  function at(i: number, j: number): Node[] {
    const k = square(i, j)
    let list = nodes.get(k)
    if (!list) {
      const x = centre(i),
        z = centre(j)
      list = []
      if (!world.blocked(x, z, 0.3)) {
        const floor = freewayFloor(x, z)
        const heights = [...freewayDecks(x, z).map((d) => d.y), ...(floor === undefined ? [] : [floor])]
        if (!heights.length) heights.push(world.ground(x, z))
        for (const y of heights) if (y > 0 || !world.wet(x, z)) list.push({ id: count++, i, j, x, y, z })
      }
      nodes.set(k, list)
    }
    return list
  }
  /** Whether a walker gets from a to b in a straight line, keeping its footing. */
  function open(a: Place, b: Place) {
    const l = Math.hypot(b.x - a.x, b.z - a.z),
      n = Math.max(1, Math.ceil(l / 0.8))
    let from = a
    for (let k = 1; k <= n; k++) {
      const x = a.x + ((b.x - a.x) * k) / n,
        z = a.z + ((b.z - a.z) * k) / n
      if (freewayStops(from, x, z, 0.32) || world.blocked(x, z, 0.3)) return false
      from = { x, z, y: world.ground(x, z, from.y) }
    }
    return Math.abs(from.y - b.y) < 0.7
  }
  function links(n: Node): Node[] {
    if (n.links) return n.links
    n.links = []
    for (const [di, dj] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ])
      for (const m of at(n.i + di, n.j + dj))
        if (Math.abs(m.y - n.y) < 4 && open(n, m) && open(m, n)) n.links.push(m)
    return n.links
  }
  // Asked from the middle of a one-metre square, so that the answer is shared.
  const places = new Map<string, Node | undefined>()
  function locate(spot: Place) {
    const x = Math.floor(spot.x) + 0.5,
      z = Math.floor(spot.z) + 0.5,
      p = { x, z, y: world.ground(x, z, spot.y) }
    const k = x + '/' + z + '/' + Math.round(p.y * 4)
    if (!places.has(k)) {
      if (places.size > 60000) places.clear()
      places.set(k, search(p))
    }
    return places.get(k)
  }
  function search(p: Place) {
    const i = Math.floor(p.x / step),
      j = Math.floor(p.z / step)
    let best: Node | undefined,
      near = Infinity
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        for (const n of at(i + a, j + b)) {
          if (Math.abs(n.y - p.y) > 1.9) continue
          const d = Math.hypot(n.x - p.x, n.z - p.z) + Math.abs(n.y - p.y) * 1.5
          if (d < near && open(p, n)) {
            near = d
            best = n
          }
        }
    return best
  }
  const fields = new Map<Node, Map<Node, Node>>()
  function field(goal: Node) {
    let f = fields.get(goal)
    if (!f) {
      f = new Map([[goal, goal]])
      const line = [goal]
      for (let k = 0; k < line.length && line.length < reach; k++)
        for (const m of links(line[k]))
          if (!f.has(m)) {
            f.set(m, line[k])
            line.push(m)
          }
      if (fields.size > 48) fields.delete(fields.keys().next().value!)
      fields.set(goal, f)
    }
    return f
  }
  const clear = new Map<string, boolean>()
  function straight(a: Node, b: Node) {
    const k = a.id + '/' + b.id
    let v = clear.get(k)
    if (v === undefined) {
      if (clear.size > 60000) clear.clear()
      clear.set(k, (v = open(a, b)))
    }
    return v
  }
  const byCorridor = (p: Place) =>
    freewayCell(Math.floor((p.x + 2500) / 10), Math.floor((p.z + 2400) / 10)) ||
    freewayDecks(p.x, p.z).length > 0

  /** The next corner to walk to, or nothing when the straight line serves. */
  return function pursuit(m: Place, target: Place): [number, number] | undefined {
    if (Math.min(m.x, target.x) > 1690 || Math.max(m.x, target.x) < 110) return
    if (Math.hypot(m.x - target.x, m.z - target.z) > 95) return
    if (!byCorridor(m) && !byCorridor(target)) return
    const from = locate(m),
      to = locate(target)
    if (!from || !to || from === to || straight(from, to)) return
    const f = field(to)
    const first = f.get(from)
    if (!first) return
    let next: Node = first
    // Cut the corner as far as the way ahead stays open.
    for (let k = 0; k < 5; k++) {
      const on: Node = f.get(next)!
      if (on === next || !straight(from, on)) break
      next = on
    }
    return [next.x, next.z]
  }
}
