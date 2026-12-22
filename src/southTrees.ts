import flat from './data/southTrees.json'
import { inAvenue } from './avenuePlan'
import type { City } from './city'
import { blocks, center, isSoco } from './socoPlan'
import { curbAt } from './southStreet'
import { isDrive } from './southCongress'
import { inLane } from './clearance'
import type { World } from './world'

export type Surveyed = [x: number, z: number, height: number, radius: number, flag: number]
// Everything below this line is planted from the 2017 lidar crowns rather
// than from the inferred boulevard rows. See pipeline/south_trees.py.
export const southernLine = 1690

export function southTrees(world: World, city: City): Surveyed[] {
  if (!world.buildings.some((b) => isSoco(b.id))) return []
  const out: Surveyed[] = []
  for (let i = 0; i < flat.length; i += 4) {
    const [x, z, h, r] = flat.slice(i, i + 4).map((n) => n / 10)
    if (city.blocked(x, z, 0.6) || isDrive(x, z, 0.6) || inLane(world, x, z)) continue
    if (city.access.some((a) => (a.door.x - x) ** 2 + (a.door.z - z) ** 2 < 12)) continue
    const [u, v] = inAvenue(x, z),
      side = Math.sign(u - center(v)),
      d = Math.abs(u - center(v))
    // Nothing grows in the stalls, nor in the way of a drive.
    if (blocks.some((b) => b.side === side && v > b.from && v < b.to)) {
      if (d < curbAt(side, v) + 0.5) continue
      if (d < 21 && blocks.some((b) => b.side === side && b.gaps.some(([a, z]) => v > a - 1 && v < z + 1))) continue
    }
    out.push([x, z, h, r, 0])
  }
  return out
}
