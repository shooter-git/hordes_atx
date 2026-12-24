import { dropAfterUpload } from './device'
import furniture from './data/furniture.json'
import * as T from 'three'
import { lampSites } from './lampSites'
import { policeId, policePoint, policePools } from './policeHqPlan'
import { atOnce } from './slices'
import { lampStreets } from './streetWidths'
import type { World } from './world'
// Bake street lamp footprints into a single-channel map once, in the same
// frame as the solar maps. This avoids thousands of dynamic point lights.
let ready: { world: World; map: T.DataTexture } | undefined
export const pools = (world: World) => (ready?.world === world ? ready.map : atOnce(pooling(world)))
/** The same a few streets at a time; pools() then has it at once. */
export function* pooling(world: World): Generator<void, T.DataTexture> {
  const width = 1800,
    height = 2325,
    bytes = new Uint8Array(width * height)
  const lit = lampStreets(world)
  for (const [n, road] of lit.roads.entries()) {
    if (n % 100 === 99) yield
    for (let i = 1; i < road.p.length; i++) {
      const [x, z] = road.p[i - 1],
        [X, Z] = road.p[i],
        len = Math.hypot(X - x, Z - z)
      if (len <= 0) continue
      const u = (X - x) / len,
        v = (Z - z) / len
      lampSites(lit, road, i, (a, b, side, reach) => {
        const cx = (x + u * a + v * (b - reach * side) + 2100) / 2,
          cy = (z + v * a - u * (b - reach * side) + 1500) / 2
        for (let y = Math.floor(cy) - 6; y < cy + 7; y++)
          for (let xx = Math.floor(cx) - 6; xx < cx + 7; xx++) {
            if (xx < 0 || xx >= width || y < 0 || y >= height) continue
            const p = xx + y * width
            bytes[p] = Math.min(255, bytes[p] + 240 * Math.exp(-((xx - cx) ** 2 + (y - cy) ** 2) / 10))
          }
      })
    }
  }
  // Pedestrian fixtures have lower heads and tighter pools than road lights.
  if (world.buildings.some((b) => b.id === '505265'))
    for (const [x, z] of furniture.lamp) {
      const u = (x + 2100) / 2,
        v = (z + 1500) / 2
      for (let j = Math.floor(v) - 5; j <= v + 5; j++)
        for (let i = Math.floor(u) - 5; i <= u + 5; i++) {
          if (i < 0 || i >= width || j < 0 || j >= height) continue
          const k = j * width + i
          bytes[k] = Math.min(255, bytes[k] + 193 * Math.exp(-((i - u) ** 2 + (j - v) ** 2) / 3.1))
        }
    }
  if (world.buildings.some((b) => b.id === policeId))
    for (const [a, b, strength, spread] of policePools) {
      const [x, z] = policePoint(a, b),
        u = (x + 2100) / 2,
        v = (z + 1500) / 2
      for (let j = Math.floor(v) - 8; j <= v + 8; j++)
        for (let i = Math.floor(u) - 8; i <= u + 8; i++) {
          if (i < 0 || i >= width || j < 0 || j >= height) continue
          const k = j * width + i
          bytes[k] = Math.min(
            255,
            bytes[k] + strength * Math.exp(-((i - u) ** 2 + (j - v) ** 2) / spread)
          )
        }
    }
  const tex = new T.DataTexture(bytes, width, height, T.RedFormat)
  tex.magFilter = tex.minFilter = T.LinearFilter
  tex.needsUpdate = true
  ready = { world, map: tex }
  return dropAfterUpload(tex)
}
