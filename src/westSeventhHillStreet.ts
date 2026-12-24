import { apronGrade, gateFloor } from './parkingPlan'
import { parkingLocal, parkingSites } from './parkingSites'
import { avenue } from './avenuePlan'
import survey from './data/westSeventhHillPaving.json'
import type { Ground } from './lavacaDetails'
import type { Batch, V } from './mesh'
import { pavingSheets, type PavingGrade } from './sidePaving'

export const westSeventhHillWalks = [
  [-817, -718, 566, 664],
  [-836, -828, 567, 682],
  [-817, -719, 674, 684],
]
const owner = [{ id: '466199' }]

// Driveway 413708 spans two blocks. Use one sill and crossfall for both
// pieces so the natural uphill shoulder cannot break through the ramp.
const acrossWest = parkingSites.find((site) => site.id === '1329363')!
export function westAvenueReturn(grade: PavingGrade): PavingGrade {
  const sill = gateFloor(acrossWest, grade)
  return (x, z) => {
    const h = grade(x, z) - 0.008
    const [u, v] = parkingLocal(acrossWest, x, z)
    if (v < -2.8 || v > 0.01) return h
    return apronGrade(acrossWest, u, v, h, sill - 0.008)
  }
}

export function westSeventhHillStreet(walk: Batch, parking: Batch, grade: PavingGrade) {
  pavingSheets(owner, walk, parking, grade, survey.sheets, 576)
  pavingSheets(owner, walk, parking, westAvenueReturn(grade), survey.joins, 576)
}

export function westSeventhHillStripes(g: Batch, ground: Ground) {
  const mark = (u: number, v: number, w: number, d: number, y = 0.104, c = 0xd8d4c9) => {
    const n = Math.ceil(w / 0.54),
      m = Math.ceil(d / 0.54)
    const point = (a: number, b: number): V => {
      const [x, z] = avenue(u + (a * w) / n, v + (b * d) / m)
      return [x, ground(x, z) + y, z]
    }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++)
        g.quad(point(i, j), point(i, j + 1), point(i + 1, j + 1), point(i + 1, j), c)
  }
  // The crossing at the foot of West and the west, north and south
  // legs at Seventh and Rio Grande follow the surviving paint.
  for (let i = 0; i < 6; i++) {
    mark(-827.52 + 1.79 * i, 657.71, 0.54, 2.39)
    mark(-724.4, 664.39 + 1.73 * i, 2.56, 0.48)
    mark(-717.99 + i * 1.76, 660.35, 0.49, 2.4)
    mark(-717.51 + i * 1.76, 675.89, 0.49, 2.47)
  }
  mark(-828.57, 661.09, 5.12, 0.36)
  mark(-725.48, 669.15, 0.36, 5.14)
  mark(-717.92, 659.11, 5.25, 0.36)
  mark(-712.39, 679.34, 5.12, 0.36)
  // Paired entrance aprons and their expansion joints.
  for (const u of [-785.89, -782.96, -780.19, -777.12]) mark(u, 653.72, 0.053, 8.53, 0.077, 0x716e66)
  for (const v of [655.67, 659.12]) mark(-786.37, v, 9.84, 0.051, 0.077, 0x77746b)
}
