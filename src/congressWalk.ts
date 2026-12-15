import { avenue } from './avenuePlan'
import { inLane } from './clearance'
import type { Batch } from './mesh'
import type { World } from './world'

// Extend the municipal sidewalk ribbons into the recesses and toward
// the ground floor walls. Keep the cross-street slabs clear of traffic.
export function congressWalk(
  id: string,
  walk: Batch,
  ground: (x: number, z: number) => number,
  world: World
) {
  function apron(left: number, north: number, right: number, south: number, brick = false) {
    const count = Math.ceil((right - left) / 1.74),
      rows = Math.ceil((south - north) / 1.59)
    for (let i = 0; i < count; i++)
      for (let j = 0; j < rows; j++) {
        const points = [
          [i, j],
          [i + 1, j],
          [i + 1, j + 1],
          [i, j + 1],
        ].map(([a, b]) => {
          const u = left + ((right - left) * a) / count,
            v = north + ((south - north) * b) / rows
          const [x, z] = avenue(u, v)
          return { x, z, u, v }
        })
        if (points.some(({ x, z }) => inLane(world, x, z))) continue
        const first = walk.pos.length / 3
        const tint = brick
          ? j % 3 === 1
            ? 0xaa795e
            : 0xa97a64
          : (i + j * 3) % 5 === 1
            ? 0xc2b8aa
            : 0xcac0ae
        for (const { x, z, u, v } of points) {
          const scale = brick ? 4.2 : 1
          // Negative V selects paving in curbs.ts. Stay below the centre of the existing paved footpath.
          const lift = 0.107 + 0.018 * Math.cos(0.19 * u) - 0.014 * Math.sin(0.16 * v)
          walk.vertex(x, ground(x, z) + lift, z, tint, scale * u, scale * (v - 460))
        }
        walk.idx.push(first, first + 2, first + 1, first, first + 3, first + 2)
      }
  }
  switch (id) {
    case '734453':
      apron(-26.08, 296.41, -23.85, 341.89, true)
      apron(-23.85, 296.41, -14.91, 341.89)
      apron(-14.91, 336.62, 34.31, 341.89)
      break
    case '593966':
      apron(-54, 309.79, -46.83, 316.1)
      apron(-65.83, 316.1, -46.83, 335.71, true)
      break
    case '505265':
      apron(-25.8, 354.5, -13.9, 452.23)
      apron(-13.9, 445.3, 30.85, 452.23)
      apron(-13.9, 354.5, 32.38, 361.72)
      break
    case '548575':
      apron(-54.15, 353.85, -43.85, 449.85)
      apron(-100.5, 443.65, -54.15, 449.85)
      apron(-98.35, 353.85, -54.15, 361.92)
  }
}
