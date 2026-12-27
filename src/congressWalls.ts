import { blanton, museumCore, museumOutlines, museumWall } from './blantonPlan'
import { northPlan } from './northPlan'
import type { Batch } from './mesh'
import { ninthPlates, ninthWest } from './ninthPlan'
import { bakery, offices, rect, tenthPlates } from './tenthPlan'
import { policeGarage } from './policeHqPlan'
import { isStand } from './sportsPlan'
import { bowl, solids, southEnd } from './stadiumPlan'
import type { Building, Point } from './world'

// Retain the occlusion and effect surfaces of replaced procedural walls.
// Only closed ground volumes belong here. Canopies, the open gallery,
// roof plant, and individual ornamental trim cannot hide a city block.
export function congressWalls(b: Building, g: Batch) {
  const shell = (p: Point[], top: number, foot = -3) => {
    for (let j = 0; j < p.length; j++) {
      const [x, z] = p[j],
        [X, Z] = p[(j + 1) % p.length]
      // From under the lake up: the lower streets lie far below Congress.
      g.quad([x, foot, z], [X, foot, Z], [X, top, Z], [x, top, z], 0xffffff)
    }
  }
  // One looks through under the seats of a stand, and between the police garage's decks.
  if (isStand(b.id) || b.id === policeGarage) return
  // Nor do the stadium's decks hide the field. Its towers and closed blocks do.
  if (b.id === southEnd) return
  if (b.id === bowl) return solids.forEach((s) => shell(s.p, s.hi - 0.04))
  // Through the museum's arches one sees its inner wall and the ceiling, so the
  // inner wall hides the city up to the eaves. The outer one is there to be hit.
  if (Object.hasOwn(museumOutlines, b.id)) {
    shell(museumCore(b), blanton.eave - 0.04)
    shell(museumWall(b), blanton.eave - 0.04, blanton.head)
  }
  const plates = northPlan(b.id)
  if (plates) {
    for (const [p, base, top] of plates(b)) if (base === null) shell(p, top - 0.04)
  } else if (b.id === '505265') {
    // Recessed west windows and the south gallery project beyond these
    // solid cores. Stop the tower before the triangular roof.
    shell(rect(-12.55, 361.5, 30, 389.9), 80.91)
    shell(rect(-16.54, 392.9, 30, 432.6), 33.3)
    shell(rect(-14.24, 433.1, 30, 445.95), 46.3)
  } else if (b.id === ninthWest || b.id === offices || b.id === bakery) {
    const lots = b.id === ninthWest ? ninthPlates(b) : tenthPlates(b)
    for (const [ring, base, top] of lots) if (base === null) shell(ring, top - 0.04)
  }
}
