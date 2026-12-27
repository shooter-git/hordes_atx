import { clearOfBays } from './avenueBays'
import { avenue } from './avenuePlan'
import { inLane } from './clearance'
import { pavers } from './congressStreet'
import type { Batch } from './mesh'
import type { World } from './world'

export const apronRise = (u: number, v: number) =>
  0.107 + 0.018 * Math.cos(0.19 * u) - 0.014 * Math.sin(0.16 * v)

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
        const tint = brick
          ? pavers[(i + j) % 2]
          : (i + j * 3) % 5 === 1
            ? 0xc2b8aa
            : 0xcac0ae
        const scale = brick ? 4.2 : 1
        for (const piece of clearOfBays(points.map(({ u, v }) => [u, v]))) {
          const first = walk.pos.length / 3
          for (const [u, v] of piece) {
            const [x, z] = avenue(u, v)
            // Negative V selects paving in curbs.ts. Stay below the centre of the existing paved footpath.
            walk.vertex(x, ground(x, z) + apronRise(u, v), z, tint, scale * u, scale * (v - 460))
          }
          for (let k = 2; k < piece.length; k++) walk.idx.push(first, first + k, first + k - 1)
        }
      }
  }
  switch (id) {
    case '734453':
      apron(-26.08, 296.41, -23.85, 341.89, true)
      apron(-23.85, 296.41, -14.91, 341.89, true)
      apron(-14.91, 294.78, 34.31, 298.05)
      apron(-14.91, 336.62, 34.31, 341.89)
      break
    case '593966':
      // The bus stop, bin and bench occupy the southern walk at Eleventh.
      apron(-81.2, 249.48, -43.12, 255.28)
      apron(-54, 309.79, -46.83, 316.1, true)
      apron(-65.83, 316.1, -46.83, 335.71, true)
      apron(-66.1, 335.71, -43.32, 339.92, true)
      break
    case '505265':
      apron(-25.8, 354.5, -13.9, 452.23, true)
      apron(-13.9, 445.3, 30.85, 452.23)
      apron(-13.9, 354.5, 32.38, 361.72)
      break
    case '548575':
      apron(-54.15, 353.85, -43.85, 449.85, true)
      apron(-100.5, 443.65, -54.15, 449.85)
      apron(-98.35, 353.85, -54.15, 361.92)
  }
}

// Fill the narrow margin left between the end of a clipped curb and
// the intersecting road. Extend below the asphalt so either grade wins
// cleanly at the boundary, including through the slope of the crossing.
export function cornerBase(g: Batch, ground: (x: number, z: number) => number) {
  for (const [u, v, half] of [
    [-33.05, 348, 7.9],
    [-33.3, 457.7, 7.5],
    [-32.9, 238.3, 10.25],
  ]) {
    for (const dx of [-1, 1])
      for (const dz of [-1, 1]) {
        if (v === 238.3 && dz === -1) continue
        for (let i = 0; i < 10; i++)
          for (let j = 0; j < 4; j++) {
            const start = g.pos.length / 3
            for (const [a, b] of [
              [0, 0],
              [0, 1],
              [1, 1],
              [1, 0],
            ]) {
              const U = u + dx * (9.6 + i + a),
                V = v + dz * (half - 0.5 + j + b)
              const [x, z] = avenue(U, V)
              g.vertex(x, ground(x, z) + 0.022, z, 0xb9afa0, U, V - 500)
            }
            if (dx * dz > 0) g.idx.push(start, start + 1, start + 2, start, start + 2, start + 3)
            else g.idx.push(start, start + 2, start + 1, start, start + 3, start + 2)
          }
      }
  }
}
