import type { Point, Building } from './world'
export const capitol = '533822'
export const northAxis = -0.24
export const datum = 36.418920975
export const capitolAngle = 0.32
const c = Math.cos(capitolAngle),
  s = Math.sin(capitolAngle)
export function capitolPoint(u: number, v: number): Point {
  return [-33.155 + c * u - s * v, 1.845 + s * u + c * v]
}
export function statePoint(x: number, z: number): Point {
  const a = x + 33.155,
    b = z - 1.845
  return [c * a + s * b, c * b - s * a]
}
// The source ring includes the south stair. Leave a clear approach
// from the central walk up to the recessed entrance.
export function facadeWalls(b: Building): Building {
  const wall = b.p.filter(([x, z]) => statePoint(x, z)[1] < 39.1)
  // Delineate the portico separately from the main wall, so the
  // three vaulted openings are accessible between their stone piers.
  return {
    ...b,
    p: wall
      .filter(([x, z]) => statePoint(x, z)[1] > -47.8)
      .map(([x, z]) => {
        const [u, v] = statePoint(x, z)
        return v < -46 ? capitolPoint(u, -46.43) : [x, z]
      }),
  }
}
export const frontStep = (v: number) => Math.min(1, Math.max(0, (47.1 - v) / 7.8))
export function frontGrade(x: number, z: number, y: number) {
  const [u, v] = statePoint(x, z)
  if (v < -46 && v > -57 && Math.abs(u - northAxis) < 9.7) {
    const t = Math.min(1, (v + 57) / 4.64, Math.max(0, (9.7 - Math.abs(u - northAxis)) / 0.91))
    const floor = 37.15 + 0.83 * Math.max(0, Math.min(1, (v + 52.36) / 1.71))
    return y + (floor - y) * t
  }
  if (v < 38 || v > 47.1 || Math.abs(u) > 5.36) return y
  return y + frontStep(v) * 1.38 * Math.min(1, (5.36 - Math.abs(u)) / 0.49)
}
export const wingDeck = 64.68
export const wingRidge = (v: number) => 64.43 - 0.231 * Math.abs(v - 0.96)
export const domeProfile = [
  [15.22, 89.17],
  [14.46, 90.48],
  [11.75, 97.21],
  [10.25, 99.56],
  [9.5, 103.27],
  [8, 106.66],
  [6.5, 108.5],
  [5, 109.73],
  [4.25, 110.19],
  [3.5, 111.84],
  [2.75, 119.09],
  [2, 121.08],
  [1.25, 122.22],
]
export function capitolHeight(x: number, z: number) {
  const [u, v] = statePoint(x, z)
  const r = Math.hypot(u - 0.29, v - 1.33)
  if (r <= 1.25) return 128.649
  if (r <= 15.22) {
    for (let i = 1; i < domeProfile.length; i++) {
      const [a, h] = domeProfile[i - 1],
        [b, k] = domeProfile[i]
      if (r >= b) return h + ((k - h) * (a - r)) / (a - b)
    }
  }
  if (Math.abs(u) < 10 && v > 35) return 75.095 - 0.404 * Math.abs(u - 0.54)
  if (Math.abs(u) < 10 && v < -43.65) return 74.315 - 0.403 * Math.abs(u + 0.18)
  if (Math.abs(u) < 8.4 && v < -26.8 && v > -37.5) return 73.06
  if (Math.abs(u) < 19.6 && v < -16.4)
    return Math.max(66.6, Math.min(72.45 - 0.292 * Math.abs(u + 0.054), 70.3 - 0.282 * Math.abs(v + 32)))
  if (Math.abs(u) < 19.6) return 71.21 - 0.279 * Math.abs(u)
  if (Math.abs(x + 7.155) <= 4.51 && Math.abs(z - 10.845) <= 4.51) return wingDeck
  if (Math.abs(u) > 55 && Math.abs(v) > 10) return Math.max(60, 67.15 - 0.68 * Math.abs(Math.abs(v) - 18))
  return Math.max(58.84, Math.min(wingRidge(v), 64.28 - 0.235 * (Math.abs(u) - 70)))
}

export const cheeks: Building[] = [-1, 1].map((side) => ({
  id: 'capitol-stone',
  h: 2,
  p: [
    [4.96, 38.14],
    [4.96, 47.14],
    [5.69, 47.14],
    [5.69, 38.14],
  ].map(([u, v]) => capitolPoint(side * u, v)),
}))
function block(u: number, v: number, w: number, d: number, h: number) {
  cheeks.push({
    id: 'capitol-stone',
    h,
    p: [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([a, b]) => capitolPoint(u + (a * w) / 2, v + (b * d) / 2)),
  })
}
for (const side of [-1, 1]) {
  block(0.12 + side * 7.86, 39.315, 4.66, 2.29, 7.31)
  block(northAxis + side * 8.87, -49.43, 1.21, 6.04, 2.44)
  block(northAxis + side * 9.61, -46.76, 1.39, 0.68, 7.31)
}
for (const u of [-7.77, -2.59, 2.59, 7.77]) block(northAxis + u, -50.22, 2.11, 1.87, 7.25)
