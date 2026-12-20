import { avenue } from './avenuePlan'
import survey from './data/nuecesNinthPaving.json'
import type { Ground } from './lavacaDetails'
import type { Batch } from './mesh'
import { pavingSheets, type PavingGrade } from './sidePaving'

// Retain the continuations beyond the four corner returns. The north and
// east edges meet earlier sheets for the same walks on Tenth and Nueces.
export const nuecesNinthWalks = [
  [-708, -608, 346, 446],
  [-721.9, -716, 354, 445.7],
  [-731, -718, 351, 355],
]

export function nuecesNinthStreet(walk: Batch, parking: Batch, grade: PavingGrade) {
  pavingSheets([{ id: '484770' }], walk, parking, grade, survey, 355)
}

export function nuecesNinthStripes(g: Batch, ground: Ground) {
  function mark(u: number, v: number, width: number, depth: number, h: number, color: number) {
    const cols = Math.ceil(width / 0.53),
      rows = Math.ceil(depth / 0.53)
    const base = g.pos.length / 3
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const [x, z] = avenue(u + (width * i) / cols, v + (depth * j) / rows)
        const k = base + j * (cols + 1) + i
        g.vertex(x, ground(x, z) + h, z, color)
        if (i && j) g.idx.push(k - cols - 2, k - 1, k, k - cols - 2, k, k - cols - 1)
      }
  }
  // North leg of Ninth and Rio Grande. Keep the crosswalk and stop
  // bar clear of the W Ninth stripes and of the two opposing drives.
  for (let i = 0; i < 5; i++) mark(-715.6 + i * 2.01, 441.16, 0.51, 2.51, 0.109, 0xd9d4c6)
  mark(-716.35, 440.36, 4.78, 0.31, 0.109, 0xd9d4c6)
  // Worn bars flanking the south splitter of the Tenth Street circle.
  mark(-715.09, 362.73, 2.71, 0.47, 0.093, 0xcac6b9)
  mark(-710.31, 362.56, 2.46, 0.48, 0.093, 0xcac6b9)
  // The parked cars and traces of dividers follow the rear lane. The
  // small western forecourt remains bare concrete.
  for (const [u, v, n, pitch, depth] of [
    [-664.18, 386.46, 6, 2.8, 4.55],
    [-699.14, 405.59, 10, 2.68, 4.46],
    [-669.98, 406.06, 5, 2.63, 4.55],
  ])
    for (let i = 0; i <= n; i++) mark(u + i * pitch, v, 0.08, depth, 0.081, 0xb6b3a2)
  // Long panel joints across the lighter lot behind the Rio Grande houses.
  for (let i = 1; i <= 5; i++) mark(-687.05 + i * 3.4, 389.07, 0.028, 5.9, 0.072, 0x88847a)
}
