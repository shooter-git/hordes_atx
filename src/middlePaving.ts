import { clipWalks, pavingSheets, type PavingGrade } from './sidePaving'
import type { Batch } from './mesh'
import type { Building, Road } from './world'
import { avenue } from './avenuePlan'
import returns from './data/middleReturns.json'
import sheets from './data/middlePaving.json'

// Surveyed curb returns at the outside corners. Keep each small patch
// with the block that owns its approach, even across a stream boundary.
const landings: Record<string, { p: number[]; i: number[] }> = returns

// Match the two previously fitted blocks along their common boundaries.
// Through sidewalks on Guadalupe and Trinity continue beyond this strip.
export function middleWalks(walks: Road[]) {
  return clipWalks(walks, [
    [-389, -278, 237, 892],
    [-391, -281, 892, 1325],
    [208, 315, 240, 895],
    [206, 315, 895, 1328],
  ])
}
export function middlePaving(
  buildings: ReadonlyArray<Pick<Building, 'id'>>,
  walk: Batch,
  parking: Batch,
  grade: PavingGrade
) {
  pavingSheets(buildings, walk, parking, grade, sheets, 237)
  for (const { id } of buildings) {
    const patch = landings[id]
    if (!patch) continue
    // These surfaces overlap the walk and lane by 4 cm in plan. Keep
    // them below both lips and follow the crown in one-metre sections.
    const base = walk.pos.length / 3
    for (let j = 0; j < patch.p.length; j += 2) {
      const u = patch.p[j] / 100,
        v = patch.p[j + 1] / 100
      const [x, z] = avenue(u, v)
      walk.vertex(x, grade(x, z) + 0.021, z, 0xb5afa2, u * 0.72, (237 - v) * 0.53)
    }
    for (const i of patch.i) walk.idx.push(base + i)
  }
}
