// USGS 3097433c1 class 2 medians in county coordinates, metres above
// the lake. Rows under the overhead link and canopy use adjacent open
// ground on both sides. The eastern bank is smoothed across sparse rows.
const east = [0, 4, 8, 10, 12, 14, 16, 18, 20, 22, 24, 28, 32]
const south = [-22, -16, -11, -5, 1, 7, 13, 19]
const ground = [
  [29.5, 29.46, 29.5, 29.55, 29.62, 29.69, 30.16, 30.66, 31.35, 31.88, 31.92, 32.01, 32.32],
  [29.35, 29.28, 29.49, 29.61, 29.68, 29.71, 30.37, 30.84, 31.67, 32.09, 32.12, 32.08, 32.58],
  [29.2, 29.15, 29.46, 29.66, 30.04, 30.46, 30.96, 31.69, 32.26, 32.47, 32.5, 32.44, 32.64],
  [29.18, 29.15, 29.26, 29.75, 30.26, 30.87, 31.64, 32.3, 32.73, 32.94, 32.97, 33.07, 33.26],
  [29.26, 29.22, 29.24, 29.91, 30.58, 31.47, 32.36, 33.21, 33.27, 33.29, 33.3, 33.25, 33.39],
  [29.27, 29.24, 29.24, 29.78, 30.65, 31.52, 32.39, 33.23, 33.22, 33.25, 33.26, 33.23, 33.55],
  [29.27, 29.27, 29.21, 29.79, 30.66, 31.15, 31.58, 31.98, 32.33, 32.75, 32.87, 32.88, 33.2],
  [29.32, 29.32, 29.14, 29.39, 29.65, 30.07, 30.43, 30.92, 31.45, 32.21, 32.45, 32.53, 32.92],
]

function blend(x: number) {
  const t = Math.max(0, Math.min(1, x))
  return t * t * (3 - 2 * t)
}
function strip(x: number, knots: number[], row: number[]) {
  if (x <= knots[0]) return row[0]
  for (let i = 1; i < knots.length; i++) {
    if (x <= knots[i])
      return row[i - 1] + ((row[i] - row[i - 1]) * (x - knots[i - 1])) / (knots[i] - knots[i - 1])
  }
  return row[row.length - 1]
}

// The W Eleventh recess has a gentler crossfall than the road.
const recessU = [-56, -53, -50, -47, -44, -41]
const recessNorth = [23.7, 24.25, 24.5, 24.64, 24.65, 25.06]
const recessMiddle = [24.44, 24.47, 24.47, 24.56, 24.6, 24.74]
const recessSouth = [24.76, 24.67, 24.71, 24.6, 24.64, 24.71]
export function plazaGrade(u: number, v: number, base: number): number {
  if (u <= -60 || u >= 38 || v <= -39 || v >= 25) return base
  if (u < -35) {
    const w = blend(Math.min((u + 60) / 4, (-35 - u) / 6)) * blend(Math.min((v + 39) / 3, (-21 - v) / 5))
    if (!w) return base
    const y = strip(u, recessU, recessMiddle)
    const edge = strip(u, recessU, v < -29 ? recessNorth : recessSouth)
    const target = y + (edge - y) * Math.min(1, Math.abs(v + 29) / (v < -29 ? 7 : 3))
    return base + w * (target - base)
  }
  if (u <= -23 || v <= -30) return base
  // San Antonio and Woodmansee Plaza. Do not change the county
  // landing datum at the building's centre, even after a round trip.
  const start = -23 + 21 * blend((-v - 2) / 9)
  const w =
    blend(Math.min((u - start) / 5.5, (38 - u) / 6)) *
    blend(Math.min((v + 30) / 8, (25 - v) / 6)) *
    blend((u * u + v * v - 0.01) / 10)
  if (!w) return base
  let i = 1
  while (i < south.length - 1 && south[i] < v) i++
  const t = Math.max(0, Math.min(1, (v - south[i - 1]) / (south[i] - south[i - 1])))
  const y = strip(u, east, ground[i - 1])
  const target = y + (strip(u, east, ground[i]) - y) * t - 0.01 * Math.min(0, u)
  return base + w * (target - base)
}
