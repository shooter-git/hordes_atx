import { westAvenueReturn } from './westSeventhHillStreet'
import { avenue } from './avenuePlan'
import survey from './data/westSixthHillPaving.json'
import type { Ground } from './lavacaDetails'
import type { Batch, V } from './mesh'
import { pavingSheets, type PavingGrade } from './sidePaving'

export const westSixthHillWalks = [
  [-818.5, -718.5, 673, 770],
  [-839, -828, 676, 794],
  [-819, -718, 784, 794],
]
const owner = [{ id: '1328995' }]

export function westSixthHillStreet(walk: Batch, parking: Batch, grade: PavingGrade) {
  pavingSheets(owner, walk, parking, grade, survey.sheets, 676)
  pavingSheets(owner, walk, parking, westAvenueReturn(grade), survey.joins, 676)
}

export function westSixthHillStripes(g: Batch, ground: Ground) {
  function mark(u: number, v: number, w: number, d: number, y = 0.076, c = 0xbab8ac) {
    const n = Math.ceil(w / 0.58),
      m = Math.ceil(d / 0.58)
    const point = (a: number, b: number): V => {
      const [x, z] = avenue(u + (a * w) / n, v + (b * d) / m)
      return [x, ground(x, z) + y, z]
    }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++)
        g.quad(point(i, j), point(i, j + 1), point(i + 1, j + 1), point(i + 1, j), c)
  }
  // Faded bay markings along the alley. Keep the private entrance
  // routes and the oak well free of paint.
  function rows(start: number, v: number, count: number, pitch: number, depth: number) {
    for (let i = 0; i <= count; i++) mark(start + i * pitch, v, 0.082, depth)
  }
  rows(-760.41, 716.18, 6, 2.71, 4.85)
  rows(-760.61, 702.66, 6, 2.78, 4.63)
  rows(-748.74, 681.65, 5, 2.68, 4.84)
  rows(-809.96, 728.71, 4, 2.71, 4.93)
  for (let i = 0; i <= 4; i++) mark(-798.53, 705.24 + i * 2.8, 5.04, 0.078)
  for (let i = 0; i <= 3; i++) mark(-810.66, 711.72 + i * 2.84, 4.69, 0.078)
  for (let i = 0; i <= 4; i++) mark(-791.72, 703.67 + i * 2.82, 4.93, 0.078)
  // The alley itself is a narrow through route, with concrete joints.
  for (let j = 0; j <= 18; j++) {
    const v = 721.64 + j * 0.011
    mark(-809.66 + j * 4.66, v, 0.035, 3.21 + j * 0.042, 0.069, 0x847f75)
  }
}
