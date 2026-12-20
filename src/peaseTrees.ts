import { avenue as a, inAvenue } from './avenuePlan'
import { inLane } from './clearance'
import type { Point, World } from './world'

// Retain mapped well positions for the large oaks. Use the height
// of each return cluster above local grade and an estimated spread.
// Same decimetre encoding as canopy.json (height * 100 + radius).
const crowns = [
  [-737.91, 194.74, 14568],
  [-750.57, 217.09, 12262],
  [-782.11, 221.5, 12457],
  [-787.7, 160.97, 13749],
  [-789.71, 171.88, 11944],
  [-767.5, 191.4, 8943],
  [-778.25, 119.5, 9043],
  [-765.45, 123.53, 8741],
  [-727.01, 124.7, 10240],
  [-774.46, 149.44, 9241],
  [-740.21, 145.97, 9743],
]
const median: Point[] = [a(-776.75, 98.1), a(-754.35, 97.67)]
export function peaseCrown(p: Point) {
  if (p[0] > -705 || p[0] < -850 || p[1] < -180 || p[1] > 10) return
  const [u, v] = inAvenue(...p)
  return crowns.find(([x, z]) => Math.abs(x - u) < 0.015 && Math.abs(z - v) < 0.015)?.[2]
}
export function peaseTrees(trees: Point[], w: World) {
  // The west sidewalk lies below the wall. The 2025 aerial shows
  // two crowns by the gym, not the synthetic curb row or bank stems.
  const kept = trees.filter((p) => {
    const [u, v] = inAvenue(...p)
    if (u < -814 || u > -807.8 || v < 118 || v > 221) return true
    return (v > 133 && v < 135) || (v > 142 && v < 143)
  })
  for (const p of median)
    if (!inLane(w, ...p) && !kept.some(([x, z]) => Math.hypot(x - p[0], z - p[1]) < 2)) kept.push(p)
  return kept
}
