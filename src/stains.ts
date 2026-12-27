// Where each district's crowd stands, for the map to stain red: one round patch,
// or several where it is strung out along a street or across a park.
type Spot = { x: number; z: number }
export type Patch = Spot & { reach: number }

// Most of a patch, in metres from its middle, before it is two.
const widest = 260
/** The patches a crowd falls into, each reaching to four in five of its own. */
export function patches(crowd: readonly Spot[], cuts = 3): Patch[] {
  if (!crowd.length) return []
  const mean = (f: (m: Spot) => number) => crowd.reduce((n, m) => n + f(m), 0) / crowd.length,
    x = mean((m) => m.x),
    z = mean((m) => m.z),
    reach = crowd.map((m) => Math.hypot(m.x - x, m.z - z)).sort((a, b) => a - b)[Math.floor(crowd.length * 0.8)]
  if (reach < widest || !cuts || crowd.length < 8) return [{ x, z, reach }]
  // In two across the way it runs.
  const [k, at] = mean((m) => (m.x - x) ** 2) > mean((m) => (m.z - z) ** 2) ? (['x', x] as const) : (['z', z] as const)
  return [crowd.filter((m) => m[k] < at), crowd.filter((m) => m[k] >= at)].flatMap((half) => patches(half, cuts - 1))
}
/** Everyone by the nearest district's middle; those indoors stand at their `doors`. The drowned keep to the lake, and count for none. */
export function byDistrict(sectors: readonly Spot[], everyone: readonly (Spot & { hp: number; kind: string; inside: string })[], doors: ReadonlyMap<string, Spot>) {
  const all = sectors.map(() => [] as Spot[])
  for (const m of everyone) {
    if (m.hp <= 0 || m.kind === 'drowned') continue
    const at = doors.get(m.inside) ?? m
    let best = Infinity,
      i = 0
    for (let k = 0; k < sectors.length; k++) {
      const d = (sectors[k].x - at.x) ** 2 + (sectors[k].z - at.z) ** 2
      if (d < best) [best, i] = [d, k]
    }
    all[i]?.push(at)
  }
  return all
}
