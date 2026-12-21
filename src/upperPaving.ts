import { avenue } from './avenuePlan'
import type { Batch, V } from './mesh'
import { clipWalks, pavingSheets, type PavingGrade } from './sidePaving'
import type { Building, Road } from './world'
import sheets from './data/upperPaving.json'

// Match the limits of the older panels at Fifth Street exactly. Leave
// through lines on the neighboring strips intact in both directions.
export function upperWalks(walks: Road[]): Road[] {
  return clipWalks(walks, [
    [-278, -168, 237, 892],
    [99, 208, 240, 895],
  ])
}

export function upperPaving(
  buildings: ReadonlyArray<Pick<Building, 'id'>>,
  walk: Batch,
  parking: Batch,
  paint: Batch,
  grade: PavingGrade
) {
  // Positive UVs above 20 select grass in the walk shader.
  pavingSheets(buildings, walk, parking, grade, sheets, 237)
  // Bay divisions are inferred. Keep the center drive and the northern
  // alley mouth open on the Colorado side. Tuck inside the lot edges.
  function stripe(u: number, v: number, across: boolean) {
    const mark = (distance: number, width: number): V => {
      const [x, z] = avenue(u + (across ? distance : width), v + (across ? -width : distance))
      return [x, grade(x, z) + 0.077, z]
    }
    for (let j = 0; j < 3; j++) {
      const a = j * 1.56,
        b = (j + 1) * 1.56
      paint.quad(mark(a, 0), mark(b, 0), mark(b, 0.087), mark(a, 0.087), 0xc7c3ad)
    }
  }
  for (const { id } of buildings) {
    if (id === '734968') {
      for (const v of [405.12, 418.86, 423.54, 437.98]) {
        for (let i = 0; i <= 6; i++) stripe(-221.71 + 2.62 * i, v, false)
        for (let i = 0; i <= 7; i++) stripe(-199.84 + 2.62 * i, v, false)
      }
    }
    if (id === '465188') for (let i = 0; i <= 12; i++) stripe(111.44, 409.51 + 2.76 * i, true)
    if (id === '612995') {
      for (let i = 0; i <= 9; i++) stripe(141.57, 473.17 + 2.76 * i, true)
      for (let i = 0; i <= 12; i++) stripe(163.38, 474.38 + 2.76 * i, true)
    }
  }
}
