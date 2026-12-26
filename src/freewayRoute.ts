import data from './data/freewayRoutes.json'
import { freewayDecks, freewayFloor } from './freeway'
import { freewayStops } from './freewayWalk'
import { creekWays } from './creekWay'
import { byLamar, lamarWay } from './lamarPlan'
import { yardWay } from './substationPlan'
import { terraceWay } from './lbjPlan'
import { parkWay } from './waterlooWay'
import { confluenceDeck } from './confluencePlan'
import { confluenceWay } from './confluenceRoute'
import { siteWay } from './siteWay'
import { unionWay } from './unionWay'
import { springsWay } from './springsWay'
import { stadiumWay } from './stadiumRoute'

// The way round for the infected. Everywhere else they walk straight at what
// they hunt. At I-35 a straight line can end at a retaining wall or under the
// deck a player stands on, so there they follow a field of five-metre steps
// laid out from the player's place, over the ramps, streets and bridges that
// really join. pipeline/freeway-routes.mjs walks every step once with the
// game's own rules and stores which of them can be made. Every answer depends
// only on the two places asked about: the maps below are memory, not state,
// so each player's copy of a run agrees.

type Place = { x: number; y: number; z: number }
export interface Footing {
  ground(x: number, z: number, level?: number): number
  blocked(x: number, z: number, r?: number): boolean
  wet(x: number, z: number): boolean
}
export const routeStep = 5,
  routeColumns = 320
const west = 100,
  top = -1540,
  reach = 9000
/** The eight steps, in the order the stored links use. */
export const routeTurns = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const
export const routeCell = (x: number, z: number) =>
  Math.floor((z - top) / routeStep) * routeColumns + Math.floor((x - west) / routeStep)
export const routeCentre = (cell: number) => ({
  x: west + ((cell % routeColumns) + 0.5) * routeStep,
  z: top + (Math.floor(cell / routeColumns) + 0.5) * routeStep,
})
/** The surfaces to stand on over a point, highest first. */
export function routeLevels(x: number, z: number) {
  const floor = freewayFloor(x, z)
  const levels = freewayDecks(x, z).map((d) => d.y)
  if (floor !== undefined) levels.push(floor)
  return levels.slice(0, 3)
}
/** Whether a walker gets from a to b in a straight line, keeping its footing. */
export function walkable(a: Place, b: Place, world: Footing, r = 0.32, stride = 0.3) {
  const l = Math.hypot(b.x - a.x, b.z - a.z),
    n = Math.max(1, Math.ceil(l / stride))
  let from = a
  for (let k = 1; k <= n; k++) {
    const x = a.x + ((b.x - a.x) * k) / n,
      z = a.z + ((b.z - a.z) * k) / n
    if (freewayStops(from, x, z, r) || world.blocked(x, z, r)) return false
    from = { x, z, y: world.ground(x, z, from.y) }
  }
  return Math.abs(from.y - b.y) < 0.7
}

const words = (s: string) => {
  const b = Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
  return new Uint16Array(b.buffer, 0, b.length >> 1)
}
// Each stored cell: the gap from the last one; then for each of its levels the
// eight steps, two bits each: 0 closed, else the level it leads to.
const first = new Map<number, number>()
const cells: number[] = [],
  links = words(data.links)
{
  const gaps = words(data.cells),
    counts = Uint8Array.from(atob(data.levels), (c) => c.charCodeAt(0))
  let cell = 0,
    node = 0
  for (let i = 0; i < gaps.length; i++) {
    cell += gaps[i]
    first.set(cell, node)
    for (let k = 0; k < counts[i]; k++) cells.push(cell)
    node += counts[i]
  }
}
export const routeNodes = cells.length
const heights = new Float32Array(cells.length).fill(NaN)
function place(n: number): Place {
  const cell = cells[n],
    { x, z } = routeCentre(cell)
  if (Number.isNaN(heights[n])) {
    const y = routeLevels(x, z),
      from = first.get(cell)!
    for (let k = 0; k < y.length && cells[from + k] === cell; k++) heights[from + k] = y[k]
  }
  return { x, z, y: heights[n] }
}
/** A field: for every node, how many steps lie before the goal; -1 is no way. */
const fields = new Map<number, Int32Array>()
function field(goal: number) {
  let f = fields.get(goal)
  if (!f) {
    f = new Int32Array(cells.length).fill(-1)
    f[goal] = 0
    const line = [goal]
    for (let i = 0; i < line.length && line.length < reach; i++) {
      const n = line[i],
        bits = links[n]
      for (let t = 0; t < 8; t++) {
        const level = (bits >> (t * 2)) & 3
        if (!level) continue
        const [di, dj] = routeTurns[t]
        const m = first.get(cells[n] + dj * routeColumns + di)! + level - 1
        if (f[m] >= 0) continue
        f[m] = f[n] + 1
        line.push(m)
      }
    }
    if (fields.size > 24) fields.delete(fields.keys().next().value!)
    fields.set(goal, f)
  }
  return f
}

export function freewayRoutes(world: Footing) {
  // The creek's bed under a street, also where a walk of the Confluence runs above it.
  const creeks = creekWays((x, z, level = 0) => {
    const y = world.ground(x, z, level),
      walk = confluenceDeck(x, z, level)
    return walk !== undefined && Math.abs(walk - y) < 0.01 ? world.ground(x, z, walk - 1.2) : y
  })
  const seen = new Map<number, boolean>()
  const straight = (a: number, b: number) => {
    const k = a * 65536 + b
    let v = seen.get(k)
    if (v === undefined) {
      if (seen.size > 60000) seen.clear()
      seen.set(k, (v = walkable(place(a), place(b), world)))
    }
    return v
  }
  // The stored step a body goes by: the nearest one it can walk to or, with a
  // field to follow, the one that leaves the shortest way.
  const locate = (p: Place, f?: Int32Array) => {
    const list: [number, number][] = []
    const here = routeCell(p.x, p.z)
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const cell = here + j * routeColumns + i,
          from = first.get(cell)
        if (from === undefined) continue
        for (let n = from; cells[n] === cell; n++) {
          const q = place(n)
          if (!links[n] || Math.abs(q.y - p.y) > 2.4 || (f && f[n] < 0)) continue
          list.push([
            n,
            Math.hypot(q.x - p.x, q.z - p.z) + Math.abs(q.y - p.y) * 1.5 + (f ? f[n] * routeStep : 0),
          ])
        }
      }
    list.sort((a, b) => a[1] - b[1] || a[0] - b[0])
    return list.find(([n]) => walkable(p, place(n), world))?.[0] ?? -1
  }
  const onward = (n: number, f: Int32Array) => {
    for (let t = 0; t < 8; t++) {
      const level = (links[n] >> (t * 2)) & 3
      if (!level) continue
      const m = first.get(cells[n] + routeTurns[t][1] * routeColumns + routeTurns[t][0])! + level - 1
      if (f[m] === f[n] - 1) return m
    }
    return n
  }
  /** The next corner to walk to, or nothing when the straight line serves. */
  return (m: Place, target: Place): [number, number] | undefined => {
    if (byLamar(m.x, m.z)) return lamarWay(m, target)
    const round = confluenceWay(m, target, world) ?? stadiumWay(m, target, world) ?? springsWay(m, target, world) ?? siteWay(m, target, world) ?? unionWay(m, target) ?? creeks(m, target) ?? yardWay(m, target) ?? terraceWay(m, target) ?? parkWay(m, target)
    if (round) return round
    if (Math.min(m.x, target.x) > 1700 || Math.max(m.x, target.x) < 100) return
    if (Math.min(m.z, target.z) > 3260 || Math.max(m.z, target.z) < -1540) return
    const far = Math.hypot(m.x - target.x, m.z - target.z)
    if (far > 220 || (far < 13 && walkable(m, target, world))) return
    const to = locate(target)
    if (to < 0) return
    const f = field(to),
      from = locate(m, f)
    if (from < 0) return
    // Cut the corner as far as the way ahead stays open, else go by the first
    // step: known to be good from the middle of the last, so go there first.
    const one = f[from] > 0 ? onward(from, f) : from
    let next = one
    for (let k = 0; k < 4 && f[next] > 0; k++) {
      const n = onward(next, f)
      if (!straight(from, n)) break
      next = n
    }
    if (!walkable(m, place(next), world)) {
      const q = place(from)
      next =
        Math.hypot(q.x - m.x, q.z - m.z) < 0.13 || (next !== one && walkable(m, place(one), world))
          ? one
          : from
    }
    const { x, z } = place(next)
    return [x, z]
  }
}
