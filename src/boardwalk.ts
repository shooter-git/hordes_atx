import type { World } from './world'

// Cell coordinates share the 3x3 coarse grid used by TerrainBands.
// Include both sides of each turn, even if the centerline misses a cell.
export function boardwalkCells(w: World) {
  const t = w.terrain
  const cells = new Set<number>()
  const step = 3 * t.step
  for (const r of w.roads) {
    if (r.name !== 'Boardwalk Trail') continue
    for (let k = 1; k < r.p.length; k++) {
      const [x, z] = r.p[k - 1],
        [X, Z] = r.p[k]
      const pad = r.w / 2 + 0.5
      const i0 = Math.floor((Math.min(x, X) - pad - t.x) / step),
        i1 = Math.floor((Math.max(x, X) + pad - t.x) / step)
      const j0 = Math.floor((Math.min(z, Z) - pad - t.z) / step),
        j1 = Math.floor((Math.max(z, Z) + pad - t.z) / step)
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) cells.add(3 * (i + j * t.cols))
    }
  }
  return (i: number, j: number) => cells.has(i + j * t.cols)
}
const paths = new WeakMap<World, World['roads']>()
export function pierClear(w: World, x: number, z: number, radius: number) {
  let trails = paths.get(w)
  if (!trails) {
    trails = w.roads.filter((r) => r.name === 'Boardwalk Trail')
    paths.set(w, trails)
  }
  for (const r of trails) {
    const gap = radius + r.w * 0.5 + 0.32
    for (let i = 1; i < r.p.length; i++) {
      const a = r.p[i - 1],
        b = r.p[i]
      const dx = b[0] - a[0],
        dz = b[1] - a[1]
      const u = x - a[0],
        v = z - a[1]
      const f = Math.max(0, Math.min(1, (u * dx + v * dz) / (dx * dx + dz * dz || 1)))
      if ((u - dx * f) ** 2 + (v - dz * f) ** 2 < gap * gap) return false
    }
  }
  return true
}
