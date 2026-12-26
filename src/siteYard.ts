import { inside, over, Yard } from './stadiumKit'
import * as station from './railPlan'
import type { Point } from './world'
import * as works from './worksPlan'
import { cutting, floor, inSite, pit } from './worksPlan'

// The dig of the convention center and Downtown Station beside it as one place
// to walk in: see worksPlan.ts and railPlan.ts.
export const convention = '655736'
export const yard = new Yard([-108, 222, 1024, 1438], [...works.slabs, ...station.slabs], [...works.walls, ...station.walls], [...works.blocks, ...station.blocks])
/** What aircraft and shots meet. */
export const siteVolumes = yard.blocks.map(({ id, p, lo, hi, whole }) => ({ id, p, h: hi, ...(whole ? {} : { underside: lo }) }))
export const isSitePart = (id: string) => id.startsWith('site-')
export const bySite = (x: number, z: number) => yard.shelf(x, z) !== undefined
export const siteDeck = (x: number, z: number, level?: number) => yard.deck(x, z, level)
export const siteBarrier = (x: number, z: number, y: number, r: number) => yard.barrier(x, z, y, r)
/** Whether nothing can be set down here from above. */
export const siteShut = (x: number, z: number, y: number, r: number) => bySite(x, z) && yard.barrier(x, z, y, r)
/** Whether a place lies in the ground that was dug away. */
export const dug = (x: number, z: number) => x > -108 && x < 180 && z > 1060 && z < 1440 && (inside(x, z, pit) || inside(x, z, cutting))
/** The level of the bare floor or of a ramp, without what stands on it. */
export const earthAt = (x: number, z: number) => {
  let y = floor
  for (const s of yard.shelf(x, z)?.slabs ?? []) if (s.look === 'ramp' && inside(x, z, s.p)) y = Math.max(y, over(s, x, z))
  return y
}
/** On the broken rock of the dig's floor and ramps, not on its deck or a stair. */
export const onRock = (x: number, z: number, y: number) => dug(x, z) && Math.abs(y - earthAt(x, z)) < 0.3
export const frame = (p: readonly Point[]) => p.map(([x, z]) => inSite(x, z))
