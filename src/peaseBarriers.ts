import { avenue as a } from './avenuePlan'
import type { Building } from './world'

export const runs = [
  [-727.65, 154.8, -734.86, 154.57],
  [-734.86, 154.57, -734.91, 151.2],
  [-722.98, 112.93, -722.98, 149.51],
  [-723.23, 186.21, -733.7, 185.34],
  [-768.19, 187.1, -767.09, 204.3],
  [-761.8, 200.04, -746.21, 199.66],
  [-760.56, 112.45, -735.13, 112.72],
] as const
export const terraces = [
  // high and low samples lie on opposite sides of the stone revetment
  [-810.42, 112.25, -782.5, 112.32, 0, -2.5],
  [-782.5, 112.32, -760.5, 112.55, 0, -2.5],
  [-810.42, 112.25, -811.48, 222, -1.55, 0],
  [-811.48, 222, -789.7, 222.21, 0, 3.4],
  [-789.38, 157.6, -789.07, 168.3, -2.6, 0],
  [-789.07, 172.11, -788.78, 179.48, -2.6, 0],
  [-772.38, 188.61, -770.91, 221.37, -2.5, 0],
  [-768.5, 222.04, -744.31, 222.41, 0, 3.5],
  [-744.4, 137.64, -744.33, 153.84, -1.42, 0],
] as const

// Sample both sides of the masonry separately. The steepest change
// occurs within its thickness. The metal gates stay open between runs.
export function peaseBarriers(): Building[] {
  const result: Building[] = []
  function span(x: number, z: number, X: number, Z: number, r: number, h: number) {
    const width = r / Math.hypot(X - x, Z - z)
    const du = (Z - z) * width,
      dv = (x - X) * width
    result.push({
      id: 'pease-yard',
      h,
      p: [a(x + du, z + dv), a(X + du, Z + dv), a(X - du, Z - dv), a(x - du, z - dv)],
    })
  }
  for (const [x, z, X, Z] of runs) span(x, z, X, Z, 0.04, 1.49)
  for (const [x, z, X, Z] of terraces) span(x, z, X, Z, 0.194, 0.33)
  return result
}
