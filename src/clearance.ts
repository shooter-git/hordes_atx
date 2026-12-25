import { besideZilker } from './zilker'
import { byViaduct, passesUnder } from './creekStreets'
import { meetStreets, onMeeting } from './seamStreets'
import { resolveBikeway } from './bikeway'
import {avenue} from './avenuePlan'
import { westEighthBounds } from './westEighthRoad'
import { westTenthBounds } from './westTenthRoad'
import { paving as fittedRoad } from './pavedEdges'
import type { Point, Road, World } from './world'
import clearance from './data/clearance.json'

type DisplayMap = World & { trees?: Point[], sidewalks?: Road[] }
type Segment = { road: Road, x: number, z: number, dx: number, dz: number, l2: number, r: number, k: number, profile: ReturnType<typeof fittedRoad> }
const cells = new WeakMap<World, Map<number, Segment[]>>()
const key = (i: number, j: number) => i * 4096 + j
const cell = (v: number) => Math.floor(v / 32)

// Road coordinates do not move. Build the spatial index lazily on the first
// light-pole test, then only examine nearby segments while creating each tile.
function index(world: World) {
  const grid = new Map<number, Segment[]>()
  cells.set(world, grid)
  for (const road of world.roads) {
    if ((road as Road & { foot?: boolean }).foot) continue
    const profile = fittedRoad(road)
    const r = road.w / 2 + .24, pad = profile ? 13 : road.meet ? 17 : r
    for (let k = 1; k < road.p.length; k++) {
      const [x, z] = road.p[k - 1], [bx, bz] = road.p[k]
      const dx = bx - x, dz = bz - z, l2 = dx * dx + dz * dz
      if (!l2) continue
      const segment = { road, x, z, dx, dz, l2, r, k, profile }
      for (let i = cell(Math.min(x, bx) - pad); i <= cell(Math.max(x, bx) + pad); i++) {
        for (let j = cell(Math.min(z, bz) - pad); j <= cell(Math.max(z, bz) + pad); j++) {
          const id = key(i, j)
          if (!grid.has(id)) grid.set(id, [])
          grid.get(id)!.push(segment)
        }
      }
    }
  }
  return grid
}

const garden=avenue(-712.78,561.26)
const center=avenue(-711.27,343.34)
export function inLane(world: World, x: number, z: number, ownRoad?: Road) {
  const grid = cells.get(world) ?? index(world)
  // Beneath a viaduct a street has nothing to do with the one above.
  const level = ownRoad && byViaduct(x, z) ? passesUnder(ownRoad) : undefined
  for (const a of grid.get(key(cell(x), cell(z))) ?? []) {
    if (a.road === ownRoad || (level !== undefined && passesUnder(a.road) !== level)) continue
    // The four original centerlines converge inside a landscaped disk.
    if ((x-center[0])**2+(z-center[1])**2<4.2**2 && westTenthBounds(a.road))continue
    if ((x-garden[0])**2+(z-garden[1])**2<4.12**2 && westEighthBounds(a.road))continue
    const u = x - a.x, v = z - a.z
    const t = Math.min(1, Math.max(0, (u * a.dx + v * a.dz) / a.l2))
    if (a.profile && t > 0 && t < 1) {
      const len = Math.sqrt(a.l2), s = t * len, d = (u * a.dz - v * a.dx) / len
      if (d >= a.profile.offset(s, -a.r+.24) - .24 && d <= a.profile.offset(s, a.r-.24) + .24) return true
      continue
    }
    if (a.road.meet && t > 0 && t < 1) {
      const len = Math.sqrt(a.l2)
      if (onMeeting(a.road, a.k, t * len, (u * a.dz - v * a.dx) / len, .24)) return true
      continue
    }
    if ((u - t * a.dx) ** 2 + (v - t * a.dz) ** 2 <= a.r ** 2) return true
  }
  return false
}

export function clearRoads(world: DisplayMap): DisplayMap {
  // The edits below count along the first map's own lists.
  const park = world.zilker
  // They're the lists as they came, so what the city mends in them comes first.
  if (park?.first) {
    const left = besideZilker(clearRoads(resolveBikeway(park.first)), park)
    return { ...world, ...left, roads: meetStreets(left.roads, park.joins) }
  }
  const [roads, trees, sidewalks] = clearance.counts
  if (world.roads.length !== roads || world.trees?.length !== trees ||
      world.sidewalks?.length !== sidewalks) return { ...world }
  const removed = new Set(clearance.trees)
  return {
    ...world,
    trees: world.trees.filter((_, i) => !removed.has(i)),
    sidewalks: world.sidewalks.flatMap((road, i) => {
      const parts = (clearance.walks as unknown as Record<number, Point[][]>)[i]
      return parts ? parts.map(p => ({ ...road, p, cut: i })) : [road]
    })
  }
}
/** What the class widths of the streets cost the map: walks cut short, trees left out, by number. */
export const cutWalks = Object.keys(clearance.walks).map(Number)
export const cutTrees = clearance.trees

