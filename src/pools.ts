import * as T from 'three'
import { lampSites } from './lampSites'
import type { World } from './world'
// Bake street lamp footprints into a single-channel map once, in the same
// frame as the solar maps. This avoids thousands of dynamic point lights.
export function pools(world: World) {
  const width = 1800,
    height = 2325,
    bytes = new Uint8Array(width * height)
  for (const road of world.roads) {
    for (let i = 1; i < road.p.length; i++) {
      const [x, z] = road.p[i - 1],
        [X, Z] = road.p[i],
        len = Math.hypot(X - x, Z - z)
      if (len <= 0) continue
      const u = (X - x) / len,
        v = (Z - z) / len
      lampSites(world, road, i, (a, b, side, reach) => {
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
  const tex = new T.DataTexture(bytes, width, height, T.RedFormat)
  tex.magFilter = tex.minFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}
