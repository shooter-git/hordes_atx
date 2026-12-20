import { avenue } from './avenuePlan'
import survey from './data/westTenthPaving.json'
import type { Ground } from './lavacaDetails'
import type { Batch, V } from './mesh'
import { pavingSheets, type PavingGrade } from './sidePaving'

// Retain the continuing walks on the south and east sides of the junction.
export const westTenthWalks = [
  [-818, -713, 236, 342],
  [-707, -701, 322, 336],
  [-731, -727, 346, 351],
]
const owner = [{ id: '507697' }]

export function westTenthStreet(walk: Batch, parking: Batch, grade: PavingGrade) {
  pavingSheets(owner, walk, parking, grade, survey.sheets, 244)
  // Four exterior returns. The splitter islands use the taller median curb.
  pavingSheets(owner, walk, parking, (x, z) => grade(x, z) - 0.046, { '507697': [survey.lips] }, 244)
  // Raise the planted core to the inner edge of the red paver apron.
  pavingSheets(owner, walk, parking, (x, z) => grade(x, z) + 0.16, { '507697': [survey.planter] }, 244)
  const { p, i, rim } = survey.apron
  const base = walk.pos.length / 3
  function point(j: number, h: number): V {
    const [x, z] = avenue(p[j * 2] / 100, p[j * 2 + 1] / 100)
    return [x, grade(x, z) + h, z]
  }
  for (let j = 0; j < p.length; j += 2)
    walk.vertex(...point(j / 2, 0.226), 0xa76d58, p[j] / 58, -p[j + 1] / 38)
  for (const k of i) walk.idx.push(base + k)
  for (let j = 0; j < rim.length; j += 2) {
    const a = rim[j],
      b = rim[j + 1]
    walk.quad(point(b, 0.008), point(a, 0.008), point(a, 0.226), point(b, 0.226), 0x918777)
  }
}

export function westTenthStripes(g: Batch, ground: Ground) {
  const point = (u: number, v: number, h: number): V => {
    const [x, z] = avenue(u, v)
    return [x, ground(x, z) + h, z]
  }
  function mark(u: number, v: number, w: number, d: number, c: number, h: number) {
    const n = Math.ceil(w / 0.63),
      m = Math.ceil(d / 0.63)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const at = (x: number, y: number) => point(u + ((x + i) * w) / n, v + ((y + j) * d) / m, h)
        g.quad(at(0, 0), at(0, 1), at(1, 1), at(1, 0), c)
      }
  }
  // South legs of West Eleventh. The north legs belong to the school.
  for (const u of [-824.31, -714.95]) {
    for (let j = 0; j < 5; j++) mark(u + 1.98 * j, 243.61, 0.55, 2.52, 0xd4d0c2, 0.108)
    mark(u + 4.5, 246.83, 4.88, 0.34, 0xd4d0c2, 0.108)
  }
  // Short crossing bars by the sidewalk returns on each approach.
  mark(-729.34, 339.82, 0.42, 2.38, 0xccc8bb, 0.092)
  mark(-728.76, 344.29, 0.42, 2.35, 0xccc8bb, 0.092)
  mark(-715.21, 330.23, 2.78, 0.42, 0xccc8bb, 0.092)
  mark(-709.16, 329.96, 3.44, 0.42, 0xccc8bb, 0.092)
  // Two short rows of surviving paint inside the darker rear lot.
  for (const v of [292.38, 304.86])
    for (let j = 0; j < 7; j++) mark(-783.54 + j * 2.62, v, 0.087, 4.48, 0xcac4ac, 0.08)
  // Narrow edge bands bound the radial joints of the brick apron.
  const rim = (theta: number, r: number, h: number) =>
    point(-711.22 + Math.cos(theta) * r, 343.33 + Math.sin(theta) * r, h)
  const count = 108
  for (let i = 0; i < count; i++) {
    const a = (i * 2 * Math.PI) / count,
      b = ((i + 1) * 2 * Math.PI) / count
    for (const r of [4.43, 5.52])
      g.quad(
        rim(a, r, 0.246),
        rim(b, r, 0.246),
        rim(b, r + 0.093, 0.246),
        rim(a, r + 0.093, 0.246),
        0xc2ad91
      )
    g.quad(
      rim(a, 4.52, 0.242),
      rim(a + 0.0034, 4.52, 0.242),
      rim(a + 0.0034, 5.52, 0.242),
      rim(a, 5.52, 0.242),
      0x795a48
    )
  }
}
