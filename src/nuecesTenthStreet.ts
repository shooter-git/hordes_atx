import { avenue } from './avenuePlan'
import survey from './data/nuecesTenthPaving.json'
import type { Ground } from './lavacaDetails'
import type { Batch, V } from './mesh'
import { pavingSheets, type PavingGrade } from './sidePaving'

// The southwest walk and north apron at the circle are shared with block 0218.
export const nuecesTenthWalks = [[-707, -608, 238, 341]]
const owner = [{ id: '502964' }]

export function nuecesTenthStreet(walk: Batch, parking: Batch, grade: PavingGrade) {
  pavingSheets(owner, walk, parking, grade, survey, 245)
}

export function nuecesTenthStripes(g: Batch, ground: Ground) {
  const point = (u: number, v: number, h: number): V => {
    const [x, z] = avenue(u, v)
    return [x, ground(x, z) + h, z]
  }
  function mark(u: number, v: number, w: number, d: number, h = 0.108, color = 0xd1cdbe) {
    const n = Math.ceil(w / 0.53),
      m = Math.ceil(d / 0.53)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const at = (x: number, y: number) => point(u + ((x + i) * w) / n, v + ((y + j) * d) / m, h)
        g.quad(at(0, 0), at(0, 1), at(1, 1), at(1, 0), atColor(i, j))
      }
    function atColor(i: number, j: number) {
      return (i + j) % 7 === 2 && color === 0xd1cdbe ? 0xcac6ba : color
    }
  }
  // The east end of Eleventh and both west arms at Nueces. Crossings
  // along Nueces already have their own striping in countyPaint.
  for (const [u, v, stop] of [
    [-702.56, 229.53, -699.47],
    [-613.27, 230.18, -614.12],
    [-611.85, 339.32, -612.71],
  ]) {
    for (let i = 0; i < 5; i++) mark(u, v + 2.09 * i, 2.46, 0.54)
    mark(stop, v + (stop < u ? 4.82 : 0), 0.34, 4.55)
  }
  // Worn bars flanking the east splitter. Leave its raised surface clear.
  mark(-693.07, 340.14, 2.21, 0.43, 0.091)
  mark(-693.32, 346.31, 2.32, 0.41, 0.091)
  // Short surviving stall marks on the west lot and north edge of Tenth.
  for (const u of [-693.73, -691.12, -688.51, -685.9]) mark(u, 300.39, 0.078, 3.69, 0.079, 0xbebaa7)
  for (const u of [-647.7, -641.3, -634.9, -628.5, -622.1]) {
    const v = 340.6 + (u + 647.7) * 0.014
    mark(u, v, 0.079, 0.55, 0.102, 0xaaa594)
    mark(u - 0.38, v + 0.47, 0.84, 0.077, 0.102, 0xaaa594)
  }
}
