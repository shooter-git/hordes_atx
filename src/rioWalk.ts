import { sevenWells } from './sideWalk'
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

// Fill the recessed walk from sidewalk 552706 to the tower and carry
// the two separate driveway aprons through to their garage thresholds.
export function sevenForecourt(g: Batch, grade: PavingGrade) {
  function surface(u: number, v: number, U: number, V: number, h: number, shade: number) {
    const nx = Math.ceil((U - u) / 1.1),
      nz = Math.ceil((V - v) / 1.1)
    const base = g.pos.length / 3
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const a = u + ((U - u) * i) / nx,
          b = v + ((V - v) * j) / nz
        const [x, z] = avenue(a, b)
        g.vertex(x, grade(x, z) + h, z, shade, a * 0.72, (443 - b) * 0.53)
        if (i && j) {
          const p = base + j * (nx + 1) + i
          g.idx.push(p - nx - 2, p - 1, p, p - nx - 2, p, p - nx - 1)
        }
      }
  }
  surface(-702.12, 681.56, -659.33, 686.52, 0.061, 0xc2b39b)
  surface(-702.12, 686.52, -699.37, 718.12, 0.061, 0xc2b39b)
  surface(-656.65, 675.6, -649.38, 684.15, 0.08, 0xaba699)
  surface(-707.49, 705.2, -699.38, 712.88, 0.08, 0xaba699)
  for (const [u, v] of sevenWells) {
    const a = v < 680 ? 1.03 : 0.84,
      b = v < 680 ? 0.84 : 0.68
    surface(u - a, v - b, u + a, v + b, 0.158, 0x473f35)
    for (const side of [-1, 1]) {
      const x = side < 0 ? u - a : u + a - 0.078,
        z = side < 0 ? v - b : v + b - 0.078
      surface(x, v - b, x + 0.078, v + b, 0.173, 0x6d6352)
      surface(u - a + 0.078, z, u + a - 0.078, z + 0.078, 0.173, 0x6d6352)
    }
  }
}
