import type { Building, Point } from './world'
import type { Plates } from './lavacaDetails'

export const isLavacaOffice = (id: string) => id === '465780'
// Measured from the west end of the north wall, x along W 12th
// and z down Lavaca. Use the original City perimeter for the walls.
export const join = 47.95,
  landing = 19.8,
  officeRoof = 62.49,
  upperRoof = 71.04
export function localOffice(b: Building) {
  const [x, z] = b.p[0],
    [X, Z] = b.p[5],
    w = Math.hypot(X - x, Z - z)
  const dx = (X - x) / w,
    dz = (Z - z) / w
  const point = (u: number, v: number): Point => [x + dx * u - dz * v, z + dz * u + dx * v]
  const rect = (a: number, c: number, A: number, C: number) => [
    point(a, c),
    point(a, C),
    point(A, C),
    point(A, c),
  ]
  return { point, rect, w }
}
// The upper garage deck has two halves with opposite cross-falls
// towards a low point south of the middle barrier. Heights in lake datum.
export function garageSurface(x: number, z: number, north: boolean) {
  const center = Math.max(0, 1 - Math.abs(x - 23.65) / 22)
  return north
    ? 57.4 + center * (0.085 + 0.051 * z)
    : 56.69 - center * Math.max(0, (35.18 - z) * 0.057)
}
export const cols = [0, 8, 16, 23.65, 32, 40, join],
  rows = [0, 9.5, landing, 27, 33, 37.43]
export function lavacaOfficePlates(b: Building): Plates {
  if (!isLavacaOffice(b.id)) return []
  const { point, rect } = localOffice(b),
    p = b.p
  const north = point(join, 0)
  const t = (join - 28.47) / (84.92 - 28.47)
  const south: Point = [p[3][0] + t * (p[4][0] - p[3][0]), p[3][1] + t * (p[4][1] - p[3][1])]
  const granger = [p[0], p[1], p[2], p[3], south, north]
  const office = [north, south, p[4], p[5]]
  // Both strips 1150 and 1151 trace the diagonal upper facade.
  const shoulder = [point(join, 43.1), south, p[4], point(84.9, 30.59), point(79.86, 30.59)]
  const result: Plates = [
    [granger, null, 55.77],
    [office, null, officeRoof],
    [shoulder, officeRoof, upperRoof],
    [rect(0.8, 32.26, 3.86, 37.36), 56.68, 59.34],
    [rect(43.14, 43.65, join, 48.55), 56.69, 64.55],
    [rect(48.18, 4.98, 52.27, 15.56), officeRoof, 63.6],
    [rect(49.88, 18.45, 52.04, 23.41), officeRoof, 63.61],
    [rect(52.25, 13.8, 56.48, 15.65), officeRoof, 63.68],
    [rect(48.18, 43.21, 51.35, 45.21), upperRoof, 72.26],
    [rect(54.13, 43.12, 58.03, 47.96), upperRoof, 72.65],
    [rect(64.84, 44.03, 69.99, 47.21), upperRoof, 75.94],
    [rect(64.84, 44.03, 69.99, 44.34), 75.94, 76.8],
    [rect(64.84, 46.94, 69.99, 47.21), 75.94, 76.8],
  ]
  for (let j = 1; j < rows.length; j++)
    for (let i = 1; i < cols.length; i++) {
      const a = cols[i - 1],
        A = cols[i],
        c = rows[j - 1],
        C = rows[j]
      result.push([
        rect(a, c, A, C),
        55.77,
        garageSurface((a + A) * 0.5, (c + C) * 0.5, C <= landing),
      ])
    }
  result.push([rect(28.47, 37.43, join, 48.55), 55.77, 56.69])
  // Parapets and the high edge of the open ramp.
  result.push(
    [rect(0, 0, join, 0.21), 57.36, 58.44],
    [rect(0.1, 19.62, join, 19.94), 56.54, 58.63],
    [rect(join, 0, 84.88, 0.31), officeRoof, 63.6],
    [rect(join, 0.31, join + 0.32, 43.12), officeRoof, 63.6],
    [rect(84.6, 0, 84.89, 30.59), officeRoof, 63.6],
    [rect(84.62, 30.59, 84.89, 48.55), upperRoof, 72.11],
    [rect(join, 48.26, 84.89, 48.55), upperRoof, 72.11],
    [rect(join, 43.1, join + 0.31, 48.26), upperRoof, 72.27],
    [rect(79.86, 30.59, 84.62, 30.93), upperRoof, 72.1],
    [[shoulder[0], point(join, 43.57), point(79.86, 31.06), shoulder[4]], upperRoof, 72.26]
  )
  return result
}
