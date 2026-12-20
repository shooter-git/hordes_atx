import { avenue } from './avenuePlan'
import type { Batch, V } from './mesh'
import type { PavingGrade } from './sidePaving'

// Tree centers in street coordinates. Individual pit dimensions and
// the finish of the steel perimeter are estimates. The two sides of
// the tower follow different grades and the northern walk is steeper.
export const towerWells = [
  [-480.39, 769.56],
  [-470.71, 769.65],
  [-460.71, 769.12],
  [-450.88, 769.37],
  [-441.27, 769.58],
  [-432.04, 769.92],
  [-420.9, 769.96],
  [-411.16, 769.93],
  [-489.14, 767.09],
  [-485.8, 760.05],
  [-485.48, 747.47],
  [-488.12, 734.15],
  [-488.18, 720.32],
  [-487.09, 717.15],
  [-488.52, 711.31],
  [-488.23, 698.95],
  [-487.8, 685.7],
  [-455.75, 683.42],
] as const

// Grade each corner of each strip separately. A single horizontal
// plate can bury the downhill curb or clip through the uphill walk.
export function towerBeds(g: Batch, grade: PavingGrade) {
  for (const [u, v] of towerWells) {
    const across = v > 768 || u > -480
    const a = across ? 0.82 : 0.53,
      b = across ? 0.49 : 0.87
    function point(i: number, j: number, h: number): V {
      const [x, z] = avenue(u + i, v + j)
      return [x, grade(x, z) + h, z]
    }
    function strip(x: number, z: number, X: number, Z: number, h: number, color: number) {
      const p = point(x, z, h),
        q = point(x, Z, h),
        r = point(X, Z, h),
        s = point(X, z, h)
      g.quad(p, q, r, s, color, X - x, Z - z)
    }
    strip(-a, -b, a, b, 0.168, 0x473a2e)
    for (const side of [-1, 1]) {
      const k = side > 0 ? a - 0.07 : -a,
        l = side > 0 ? b - 0.07 : -b
      strip(k, -b, k + 0.07, b, 0.19, 0x57544f)
      strip(-a + 0.07, l, a - 0.07, l + 0.07, 0.19, 0x57544f)
      for (const [x, z, X, Z] of [
        [a * side, -b * side, a * side, b * side],
        [a * side, b * side, -a * side, b * side],
      ]) {
        g.quad(point(x, z, 0.19), point(X, Z, 0.19), point(X, Z, 0.015), point(x, z, 0.015), 0x433f3c)
      }
    }
    for (let i = -3; i <= 3; i++) {
      const f = i * 0.19
      for (const side of [-1, 1]) {
        const edge = side < 0 ? -0.49 : 0.23
        if (across) strip(f - 0.021, edge, f + 0.021, edge + 0.26, 0.182, 0x5f6060)
        else strip(edge, f - 0.021, edge + 0.26, f + 0.021, 0.182, 0x5f6060)
      }
    }
  }
}
