import type { Planting } from './trees'
import type { Ground } from './lavacaDetails'
import { avenue } from './avenuePlan'
import { upper, lower, pair, craft } from './westSeventhHillNorthPlan'
import { groundPoint, walls, mcneal, craft as southCraft } from './westSeventhHillSouthPlan'

// The district photographs show broad informal clumps in front of the
// West Avenue porches and a clipped hedge either side of the McNeal stairs.
// Keep the leaves out of the walk and reuse the chunk's instanced foliage.
export function hillGardens(id: string, plants: Planting, ground: Ground) {
  const add = (u: number, v: number, r: number, h: number) => {
    const [x, z] = id === mcneal || id === southCraft ? groundPoint(id, u, v) : avenue(u, v)
    plants.shrub([x, ground(x, z) + 0.08, z], r, h)
  }
  if (id === upper || id === lower) {
    const center = id === upper ? 581.925 : 604.53
    for (const side of [-1, 1])
      for (let j = 0; j < 8; j++) {
        const t = side * (2.07 + j * 0.604)
        const r = 0.544 + 0.131 * Math.sin(t * 1.61)
        const h = (id === upper ? 1.78 : 1.41) + 0.264 * Math.sin(1.7 * t) + 0.073 * j
        add((id === upper ? -808.32 : -808.03) + 0.185 * Math.cos(t * 2.3), center + t, r, h)
        if (j % 2 === 0) add(id === upper ? -808.98 : -808.64, center + t, 0.483, h * 0.53)
      }
  } else if (id === craft) {
    for (const side of [-1, 1])
      for (let j = 0; j < 5; j++)
        add(
          -729.34 - 0.171 * Math.sin(j),
          577.37 + side * (1.983 + j * 0.475),
          0.451,
          0.713 + 0.232 * Math.sin(0.71 * j)
        )
  } else if (id === pair) {
    for (let j = 0; j < 8; j++)
      add(-770.66 + 0.621 * j, 574.83 + 0.159 * Math.sin(j), 0.55, 1.367 + 0.44 * Math.sin(0.68 * j))
  } else if (id === mcneal || id === southCraft) {
    for (const [, n, e, s] of walls[id]) {
      const count = Math.ceil((s - n) / 0.41)
      for (let i = 0; i < count; i++)
        add(
          e - 0.094,
          n + ((i + 0.5) * (s - n)) / count,
          0.323,
          (id === mcneal ? 1.783 : 0.594) + 0.062 * Math.cos(i * 2.2)
        )
    }
  }
}
