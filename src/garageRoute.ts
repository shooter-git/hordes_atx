import { inBed } from './sanAntonioPlan'
import type { Pos } from './sim'
import {
  countyGarage,
  driveCuts,
  eastTurn,
  flightFar,
  flightNear,
  flightRise,
  garageWalk as standing,
  garageInterior,
  garagePoint,
  halfLength,
  halfWidth,
  inGarage,
  inStairWell,
  levelAt,
  padY,
  split,
  stairBase,
  stairDoor,
  stairWell,
  storey,
  turn,
  upperEdge,
} from './garagePlan'

// How the infected find their way through the county garage: along the ramps
// and turns, up and down the northeast stair, and in and out at the four
// driveways and the stair's street door. Each region is a stretch where a
// straight line serves; the points below join one region to the next.
type Ground = (x: number, z: number) => number
type Spot = { x: number; z: number; y: number; roof: string }
type Node = { u: number; v: number; regions: string[] }
const west = 29.22,
  east = 30.5
const mouths = [
  ...driveCuts.map(({ north, a, b }) => ({ north, a, b })),
  { north: false, a: stairDoor.a + 0.2, b: stairDoor.b },
]

function regions(u: number, v: number, y: number, indoors: boolean): string[] {
  const out: string[] = []
  mouths.forEach((d, i) => {
    const along = d.north ? u : v,
      depth = d.north ? v + halfLength : halfWidth - u
    if (
      along > d.a + 0.4 &&
      along < d.b - 0.4 &&
      depth > -3 &&
      depth < 7 &&
      (!indoors || onLevel(i, u, v, y))
    )
      out.push('drive' + i)
  })
  if (!indoors) {
    if (u > halfWidth) {
      // The planted bed on San Antonio opens only toward the sidewalk.
      // Its end walls slant, and each side keeps a body's width off them.
      if (u < 32.9) out.push('walk')
      if (u > 33.25 ? inBed(u, v) : v > -16 && v < -5.2) out.push('lawn')
      if (u > 37.2) out.push('curb')
      if (v > -4.35 - 0.378 * (u - 33.25)) out.push('east south')
      if (v < -16.93 + 0.865 * (u - 33.25)) out.push('east north')
      // Brushing along a wall, follow it to the nearer end.
      if (!out.length) out.push(v > -9.7 ? 'east south' : 'east north')
    }
    if (u < -halfWidth) out.push('west side')
    if (v < -halfLength) out.push('north side')
    if (v > halfLength) out.push('south side')
    return out
  }
  if (inStairWell(u, v)) {
    const climb = (y - stairBase) / storey
    const onWest = Math.abs(u - west) < 0.3,
      onEast = Math.abs(u - east) < 0.3
    if (v >= flightNear) {
      const i = Math.round(climb)
      out.push('landing' + i)
      if (onWest) out.push('up' + i)
      if (onEast) out.push('over' + (i - 1))
    } else if (v <= flightFar) {
      const i = Math.round(climb - flightRise / storey)
      out.push('half' + i)
      if (onWest) out.push('up' + i)
      if (onEast) out.push('over' + i)
    } else out.push((u < 29.9 ? 'up' : 'over') + Math.max(0, Math.floor(climb - 0.02)))
    return out
  }
  const south = v >= split,
    level = levelAt(u, south, y),
    pad = !south && u > upperEdge && v > stairWell.s && y > padY - 1.5
  if (v < -9.8 && u > 28.85 && u < 30.4) out.push('landing' + (pad ? 4 : 3 - level))
  if ((pad || (south && level === 0)) && Math.abs(u - 29.95) < 0.6 && Math.abs(v - split) < 1.6)
    out.push('gap')
  if (pad) return [...out, 'pad']
  out.push((south ? 'south' : 'north') + level)
  if (u < turn - 0.6) out.push('west' + level)
  if (u > eastTurn + 0.6) out.push('east' + (south ? level : level + 1))
  return out
}
const driveLevel = [6, 5, 3, 4, 3]
function onLevel(i: number, u: number, v: number, y: number) {
  // The Tenth Street thresholds slope between the street and the deck.
  return levelAt(u, v >= split, y) === driveLevel[i] || (mouths[i].north && v < -halfLength + 4.2)
}

let nodes: Node[] | undefined
let table: Float64Array
function build() {
  const list: Node[] = []
  const add = (u: number, v: number, y: number, indoors = true) =>
    list.push({ u, v, regions: regions(u, v, y, indoors) })
  for (let k = 0; k <= 6; k++) {
    add(-24, -6, 41.29 - storey * k)
    add(-24, 8, 41.29 - storey * k)
    add(23.5, 8, 42.77 - storey * k)
    if (k < 6) add(23.5, -6, 39.77 - storey * k)
  }
  for (let i = 0; i <= 4; i++) {
    const y = stairBase + storey * i
    add(29.6, -10.35, y)
    if (i < 4) {
      add(west, -12.1, y)
      add(west, -16.7, y + flightRise)
      add(east, -16.7, y + flightRise)
    }
    if (i > 0) add(east, -12.1, y)
  }
  add(29.95, -0.2, padY)
  add(29.95, 2.6, padY)
  mouths.forEach((d, i) => {
    const t = (d.a + d.b) / 2
    const y = (d.north ? 40.6 : i === 3 ? 42.77 : 39.77) - storey * driveLevel[i]
    if (d.north) {
      add(t, -14, y)
      add(t, -21.8, y, false)
    } else {
      add(28, t, y)
      add(33.2, t, y, false)
    }
  })
  for (const u of [-34, 34]) for (const v of [-22.3, 22.3]) add(u, v, 0, false)
  for (const [u, v] of [
    [32.6, -3.9],
    [37.7, -3.9],
    [32.6, -8],
    [32.6, -17.7],
    [37.7, -17.2],
  ])
    add(u, v, 0, false)
  const n = list.length
  table = new Float64Array(n * n).fill(Infinity)
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++)
      if (i === j) table[i * n + j] = 0
      else if (list[i].regions.some((r) => list[j].regions.includes(r)))
        table[i * n + j] = Math.hypot(list[i].u - list[j].u, list[i].v - list[j].v)
  for (let k = 0; k < n; k++)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        table[i * n + j] = Math.min(table[i * n + j], table[i * n + k] + table[k * n + j])
  return list
}

// Where a body heading for another should walk next, or nothing when a
// straight line is as good.
export function garagePursuit(from: Spot, to: Spot): [number, number] | undefined {
  nodes ??= build()
  const [u, v] = inGarage(from.x, from.z),
    [U, V] = inGarage(to.x, to.z)
  const here = regions(u, v, from.y, from.roof === countyGarage),
    there = regions(U, V, to.y, to.roof === countyGarage)
  if (here.some((r) => there.includes(r))) return
  const n = nodes.length
  let best = Infinity,
    next: Node | undefined
  const ends = nodes.map((b) =>
    b.regions.some((r) => there.includes(r)) ? Math.hypot(b.u - U, b.v - V) : Infinity
  )
  nodes.forEach((a, i) => {
    if (!a.regions.some((r) => here.includes(r))) return
    const start = Math.hypot(a.u - u, a.v - v)
    for (let j = 0; j < n; j++) {
      const d = start + table[i * n + j] + ends[j]
      if (d < best - 1e-9) {
        best = d
        next = a
      }
    }
  })
  return next && garagePoint(next.u, next.v)
}

// The nearest place to stand for a body a save left in a wall, in the slot
// between the flights, or on the ground under the decks.
export function garageRecover(x: number, z: number, y: number, ground: Ground): Pos {
  for (let r = 0; r < 6; r += 0.3)
    for (let k = 0; k < (r ? 16 : 1); k++) {
      const X = x + r * Math.cos((k * Math.PI) / 8),
        Z = z + r * Math.sin((k * Math.PI) / 8)
      const floor = garageInterior(X, Z) ? standing(X, Z, y, ground) : undefined
      if (floor !== undefined && Math.abs(floor - y) < 1.6) return { x: X, z: Z, y: floor }
    }
  const [X, Z] = garagePoint(29.6, -10.35)
  return { x: X, z: Z, y: standing(X, Z, stairBase, ground)! }
}
