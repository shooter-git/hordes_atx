import { firstAt, firstRoadHalf, firstRoadY, firstWalkY } from './firstPlan'

// Approximate concrete bent positions from lake views. The southern pair
// sit landward, with the final row kept north of the Butler Trail crossing.
export const firstPiers = [-1.93, 35, 80.72, 125, 163, 190]
export const firstColumns = [-11.05, -5.525, 0, 5.525, 11.05]

// Light support centers, not individual globes. USGS 3DEP 3097433c3
// returns pick out the ~30-foot rhythm along both outside rails and
// the taller, independently spaced highway lamps just inside them.
export const firstLights = [-1, 1].flatMap((side) =>
  Array.from({ length: 24 }, (_, i) => {
    const s = (side < 0 ? 3.29 : 2.86) + i * 9.145
    return { s, side, d: side * (firstAt(s).w * 0.5 + 0.54), y: firstWalkY(s, side) + 3.04 }
  })
)

export const firstStreetLights = [-1, 1].flatMap((side) =>
  (side < 0 ? [-3.5, 42.2, 88, 133.9, 177.6, 225.9] : [-4.2, 41.9, 87.4, 133.3, 179.7, 225.4]).map(
    (s) => {
      const d = side * (firstRoadHalf(s) + 0.35)
      return { s, side, d, y: firstRoadY(s, d) + 12.3 }
    }
  )
)
