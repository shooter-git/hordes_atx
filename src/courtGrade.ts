import { campusAngle } from './mulvaPlan'
// Half-metre survey samples along the two courtyard approaches.
// Columns follow University Avenue, rows follow 21st. Blend back to
// the regular grid on the pavement and beneath the adjacent walls.
const east = [126, 131, 138, 142.8, 144.4, 146, 148.3, 152]
const south = [9, 10.9, 13.1, 16.62, 20, 23.84, 26.7, 29.39, 32.85, 34.3]
const levels = [
  [40.46, 40.41, 40.41, 40.4, 40.31, 40.3, 40.28, 40.24],
  [40.46, 40.41, 40.41, 40.4, 40.31, 40.3, 40.28, 40.24],
  [40.37, 40.59, 40.76, 40.82, 40.86, 41.6, 41.6, 41.6],
  [40.33, 40.57, 40.76, 40.82, 40.86, 41.6, 41.6, 41.6],
  [40.25, 40.56, 40.92, 41.16, 41.28, 41.56, 41.53, 41.43],
  [40.1, 40.49, 41.12, 41.4, 41.43, 41.52, 41.5, 41.37],
  [40, 42.73, 42.73, 42.73, 41.96, 41.57, 41.57, 41.45],
  [39.9, 42.73, 42.73, 42.73, 41.96, 41.57, 41.57, 41.45],
  [39.8, 42.68, 42.68, 42.68, 42.37, 42.14, 41.93, 41.82],
  [39.8, 42.68, 42.68, 42.68, 42.37, 42.14, 41.93, 41.82],
]
export const atCourt = (x: number, z: number) => x > 46 && x < 77 && z > -986 && z < -953
const c = Math.cos(campusAngle),
  s = Math.sin(campusAngle)
export function courtyard(x: number, z: number, dem: number) {
  const u = (x + 75.4) * c + (z + 1003.5) * s,
    v = (z + 1003.5) * c - (x + 75.4) * s
  if (u <= 126 || u >= 152 || v <= 9 || v >= 34.3) return dem
  const i = east.findIndex((k) => k >= u),
    j = south.findIndex((k) => k >= v)
  const t = (u - east[i - 1]) / (east[i] - east[i - 1]),
    r = (v - south[j - 1]) / (south[j] - south[j - 1])
  const along = (row: number) => levels[row][i - 1] * (1 - t) + levels[row][i] * t
  const weight = Math.min(1, (u - 126) / 3, (152 - u) / 2, (v - 9) / 1.9, (34.3 - v) / 1.45)
  return dem + weight * Math.max(0, along(j - 1) * (1 - r) + along(j) * r - dem)
}
