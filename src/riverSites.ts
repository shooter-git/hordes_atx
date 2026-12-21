import type { RiverPlan } from './riverPlan'

// Stations in metres from the City north node. The 2017 3DEP returns
// pick out the alternating highway lights on both bridges. Their bases
// line up with the main piers and end posts in the elevation views.
export function riverWalkSpan(p: RiverPlan) {
  return p.id === 'lamar' ? { from: p.start, to: 199 } : { from: p.deckStart, to: p.deckEnd }
}
export function riverSupports(p: RiverPlan) {
  // Lamar has five 5-foot piers separating six 105-foot clear arches.
  // Congress has seven interior bents and a slightly shorter end bay.
  return p.id === 'lamar'
    ? [p.deckStart, 18.4, 51.93, 85.46, 118.99, 152.52, p.deckEnd]
    : [88.3, 124.45, 160.75, 196.8, 233.2, 269.25, 305.7, 341.75, 376.1]
}
export function riverLamps(p: RiverPlan) {
  const lamar = p.id === 'lamar'
  return riverSupports(p).map((s, i) => ({
    s,
    d: (i % 2 ? -1 : 1) * (p.width / 2 + (lamar ? -0.15 : 0.15)),
    reach: lamar ? 2.21 : 2.62,
  }))
}
export function riverPiers(p: RiverPlan) {
  // Footprints follow the low waterline silhouette. The abutments are
  // on land, with the trail and road crossings inside the adjacent bays.
  const lamar = p.id === 'lamar'
  return riverSupports(p)
    .slice(1, -1)
    .map((s) => ({ s, d: 0, w: lamar ? 11.35 : 11.65, l: lamar ? 1.53 : 2.55 }))
}
