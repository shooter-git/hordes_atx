import { clipWalks, pavingSheets, type PavingGrade } from './sidePaving'
import type { Batch } from './mesh'
import type { Building, Road } from './world'
import sheets from './data/middlePaving.json'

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
}
