import table from './data/streetWidths.json'
import { inLane } from './clearance'
import { congressBlock } from './congressStreet'
import { crossStreet } from './northStreets'
import { paving as fittedRoad } from './pavedEdges'
import { socoRoad } from './socoPlan'
import { driveways, isRiverside } from './southCongress'
import { match as sixth } from './streetProfiles'
import { westEighthBounds } from './westEighthRoad'
import { westTenthBounds } from './westTenthRoad'
import type { Point, Road, World } from './world'

// Kerb-to-kerb widths of the streets, and the line through their middle, from
// the City's paving survey of early 2025: see pipeline/street_widths.py. The
// map gave every street the width of its class. Only what is drawn changes,
// with the lamps, trees and kerbs that stand by it.
const { count, streets } = table as unknown as { count: number; streets: Record<string, number[]> }

/** Ties each street of the first map to its measure. Copies made for display keep the tie. */
export function measureStreets(world: World) {
  if (world.roads.length !== count) return
  for (const [n, [w, ...line]] of Object.entries(streets)) {
    const r = world.roads[+n],
      p: Point[] = []
    for (let k = 0; k < line.length; k += 2) p.push([line[k] / 10, line[k + 1] / 10])
    // Junctions are found by the very numbers of the first map.
    p[0] = r.p[0]
    p[p.length - 1] = r.p[r.p.length - 1]
    r.measured ??= { was: r.p, before: r.w, p, w: w / 10 }
  }
}

/** Whether a street was drawn by hand to a survey of its own. */
export const isFitted = (r: Road) =>
  crossStreet(r) ||
  fittedRoad(r) ||
  congressBlock(r) ||
  socoRoad(r) ||
  sixth(r) ||
  westEighthBounds(r) ||
  westTenthBounds(r) ||
  isRiverside(r) ||
  driveways(r, 1).length ||
  // Split by a planted island, one record to each side.
  (r.name === 'W 12TH ST' && r.w < 9)

/** Gives every street that nothing else has fitted its measured shape. */
export function measuredStreets(display: World): World {
  const changed: Road[] = []
  const roads = display.roads.map((r) => {
    const m = r.measured
    // A street already cut, moved or widened has a plan of its own.
    if (!m || r.p !== m.was || r.w !== m.before || r.meet || r.bridge != null) return r
    if (isFitted(r)) return r
    const copy = { ...r, p: m.p, w: m.w }
    changed.push(copy)
    return copy
  })
  if (!changed.length) return display
  const wide = { ...display, roads: changed.map((r) => ({ ...r, w: r.w + 0.7 })) }
  return { ...display, roads, trees: display.trees?.filter(([x, z]) => !inLane(wide, x, z)) }
}
