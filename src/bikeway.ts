import type { Batch } from './mesh'
import type { Building, Road, World } from './world'

export const bikewayBuilding = '528656'

// Waller Creek to IH 35. City LAB 2305 has a 40 m chord through 528656.
// OSM cycleway 1030793338 v3 (© OpenStreetMap contributors, ODbL) bends
// north between that footprint and the parallel rail line 762568634.
// Keep both City joins and the eastern continuation. Move the two inner
// bends ~1 m farther north so the full 3.5 m strip clears the north wall.
function eastTrail(r: Road): Road {
  if (
    !r.foot ||
    r.name !== 'LAB' ||
    r.p[0]?.[0] !== 346.5 ||
    r.p[0][1] !== 1175 ||
    r.p[1]?.[0] !== 385.1 ||
    r.p[1][1] !== 1186.9
  )
    return r
  return {
    ...r,
    p: [
      r.p[0],
      [366.15, 1181.35],
      [370.24, 1182.46],
      [375.5, 1182.45],
      [379.06, 1181.86],
      [386.65, 1184.24],
      [390.75, 1186.73],
      [392.97, 1187.62],
      [395.01, 1188.8],
      [396.33, 1189.61],
      ...r.p.slice(6),
    ],
  }
}

// Sidewalk 180559131 repeats the obsolete straight line across both the
// bridge and this block. End it at the west landing. Preserve array slots
// for the City's other indexed sidewalk edits and leave the input intact.
export function resolveBikeway(world: World): World {
  if (!world.buildings.some((b) => b.id === bikewayBuilding)) return world
  const roads = world.roads.map(eastTrail)
  if (!roads.some((r, i) => r !== world.roads[i])) return world
  const sidewalks = world.sidewalks?.map((r): Road => {
    if (r.p[0]?.[0] !== 301 || r.p[0][1] !== 1161.4 || r.p[1]?.[0] !== 398.1 || r.p[1][1] !== 1192.8)
      return r
    return { ...r, p: [r.p[0], [316.9, 1165.2]] }
  })
  return { ...world, roads, sidewalks }
}

// City pavement polygons 488692 and 691416 share the building edges.
// All 57 USGS 2017 returns inside the rectangle are ground. That earlier
// scan cannot establish a roof opening or the building's function.
// Use its registered outline and 9.144 ft height. Panel finish is inferred.
export function bikewayExterior(g: Batch, b: Building, base: number) {
  const top = base + b.h
  g.cap(b.p, top, 0x96968d)
  for (let j = 0; j < b.p.length; j++) {
    const [x, z] = b.p[j],
      [X, Z] = b.p[(j + 1) % b.p.length]
    const len = Math.hypot(X - x, Z - z)
    const u = (X - x) / len,
      v = (Z - z) / len
    const panel = (color: number, from: number, to: number, lo: number, hi: number, inset = 0) => {
      const mid = (from + to) / 2,
        depth = 0.065
      // Clockwise in the x,z plane. All trim stays within the collision outline.
      g.box(
        color,
        x + mid * u + v * (depth / 2 + inset),
        (lo + hi) / 2,
        z + mid * v - u * (depth / 2 + inset),
        to - from,
        hi - lo,
        depth,
        -Math.atan2(v, u)
      )
    }
    panel(0x85837a, 0, len, base - 0.45, base + 0.19)
    panel(0x656665, 0, len, base + 0.19, top - 0.08, 0.034)
    panel(0xd1cec1, 0, len, top - 0.08, top)
    const n = Math.round(len / 0.65)
    for (let k = 0; k < n; k++) {
      panel(
        k % 3 === 0 ? 0xbdbeb5 : 0xc1c1b7,
        (k * len) / n + 0.009,
        ((k + 1) * len) / n - 0.009,
        base + 0.23,
        top - 0.13
      )
    }
  }
}
