import { courtsPoint } from './civilCourtsPlan'
import { policePoint } from './policeHqPlan'
import type { Point, Road, World } from './world'

const same = ([x, z]: Point, [a, b]: Point) => Math.abs(x - a) < 0.06 && Math.abs(z - b) < 0.06
// Two City centrelines run beside their streets, on the wrong side of the
// kerb. West 17th cut across the courthouse's south walk to meet the offset
// block beyond San Antonio; between the mapped sidewalks its middle is seven
// metres further south. The southbound frontage road past headquarters was
// one lane wide of its kerb and four lanes were drawn as two. Both ends keep
// the junctions they had, and the simulation keeps the City's lines.
const fits = [
  {
    name: 'W 17TH ST',
    from: [-220.8, -559.5],
    to: [-326.0, -597.9],
    w: 11,
    via: () => [courtsPoint(-18, 20.6), courtsPoint(-78, 20.6)],
  },
  {
    name: 'N IH 35 SVRD SB',
    from: [512.4, 873.8],
    to: [547.7, 773.5],
    w: 13.2,
    via: () => [policePoint(34.4, 67), policePoint(34.4, 14)],
  },
] as { name: string; from: Point; to: Point; w: number; via: () => Point[] }[]
export function guardedStreets(w: World): World {
  let changed = false
  const roads = w.roads.map((road: Road) => {
    const fit = fits.find(
      (f) => f.name === road.name && road.p.length === 2 && same(road.p[0], f.from) && same(road.p[1], f.to)
    )
    if (!fit) return road
    changed = true
    return { ...road, w: fit.w, p: [road.p[0], ...fit.via(), road.p[1]] }
  })
  return changed ? { ...w, roads } : w
}
