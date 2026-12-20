import { avenue } from './avenuePlan'
import survey from './data/westEighthPaving.json'
import type { Ground } from './lavacaDetails'
import type { Batch, V } from './mesh'
import { pavingSheets, type PavingGrade } from './sidePaving'

// Keep the opposite dry walk running south into the next block.
export const westEighthWalks = [
  [-816, -718, 457, 555],
  [-835, -826, 455, 560],
  [-815, -720, 566, 571],
]
const owner = [{ id: '485447' }]

export function westEighthStreet(walk: Batch, parking: Batch, grade: PavingGrade) {
  pavingSheets(owner, walk, parking, grade, survey.sheets, 464)
  // Four exterior returns. The splitter islands use the taller median curb.
  pavingSheets(owner, walk, parking, (x, z) => grade(x, z) - 0.046, { '485447': [survey.lips] }, 464)
  // Raise the planted core to the inner edge of the paver apron.
  pavingSheets(owner, walk, parking, (x, z) => grade(x, z) + 0.16, { '485447': [survey.planter] }, 464)
  const { p, i, rim } = survey.apron
  const base = walk.pos.length / 3
  function point(j: number, h: number): V {
    const [x, z] = avenue(p[j * 2] / 100, p[j * 2 + 1] / 100)
    return [x, grade(x, z) + h, z]
  }
  for (let j = 0; j < p.length; j += 2)
    walk.vertex(...point(j / 2, 0.226), 0xa48e78, p[j] / 58, -p[j + 1] / 38)
  for (const k of i) walk.idx.push(base + k)
  for (let j = 0; j < rim.length; j += 2) {
    const a = rim[j],
      b = rim[j + 1]
    walk.quad(point(b, 0.008), point(a, 0.008), point(a, 0.226), point(b, 0.226), 0x918777)
  }
}

export function westEighthStripes(g: Batch, ground: Ground) {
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
  // The east leg of West Avenue has four surviving zebra bars.
  for (let j = 0; j < 4; j++) mark(-811.73, 555.43 + j * 1.77, 2.58, 0.55, 0xd4d0c2, 0.109)
  mark(-808.36, 555.07, 0.35, 4.54, 0xd4d0c2, 0.109)
  // Bars on the two sides of the refuge south of the north splitter.
  for (const u of [-716.89, -715.12, -713.35, -711.58, -709.81, -708.04])
    mark(u, 545.11, 0.49, 1.51, 0xcfcabe, 0.089)
  for (const u of [-731.18, -728.92]) {
    mark(u, 556.17, 0.16, 4.01, 0xc9c3b7, 0.089)
    mark(u, 562.05, 0.16, 4.9, 0xc9c3b7, 0.089)
  }
  // Pavement joints on the feeder from West, at the garage court.
  for (let i = 0; i < 6; i++) mark(-812.74 + i * 3.33, 508.71, 0.045, 3.22, 0x76726b, 0.074)
  // Narrow edge bands bound the radial joints of the brick apron.
  const rim = (theta: number, r: number, h: number) =>
    point(-712.78 + Math.cos(theta) * r, 561.26 + Math.sin(theta) * r, h)
  const count = 108
  for (let i = 0; i < count; i++) {
    const a = (i * 2 * Math.PI) / count,
      b = ((i + 1) * 2 * Math.PI) / count
    for (const r of [4.31, 5.73])
      g.quad(
        rim(a, r, 0.246),
        rim(b, r, 0.246),
        rim(b, r + 0.093, 0.246),
        rim(a, r + 0.093, 0.246),
        0xc2ad91
      )
    g.quad(
      rim(a, 4.4, 0.242),
      rim(a + 0.0034, 4.4, 0.242),
      rim(a + 0.0034, 5.73, 0.242),
      rim(a, 5.73, 0.242),
      0x81746a
    )
  }
}
