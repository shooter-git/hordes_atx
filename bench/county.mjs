import { pathToFileURL } from 'node:url'
import { runViews } from './congress.mjs'

// Match the same views in both quality presets. Positions relative to the
// county block, with ground-level heights following the grade at each lens.
export function countyViews() {
  const c = Math.cos(0.306),
    s = Math.sin(0.306)
  const pos = (u, v) => [-569.91 + c * u - s * v, 120.065 + s * u + c * v]
  return [
    ['woodmansee', 10.67, 52.47, 16.7, 43.22, 2, 63],
    ['plaque', 11.91, 45.53, 14.53, 43.79, -12, 46],
    ['seating', 9.12, 33.58, 18.21, 31.95, 0, 74],
    ['bend', 12, -30, 25, -13, 11, 65],
    ['under', 8.2, -9.61, 2.07, -16.11, 31, 76],
    ['link', 11, -35, 20, -15, -19, 75, 46],
    ['yard', 5, 46, -21, 25, -21, 47, 66],
    ['overlook', 66, -79, -42, 7, -6, 44, 63],
    ['tenth', 20, 69, -17, 36, 16, 67],
    ['plaza', 10, 7, -17, 7, 7, 66],
    ['san-antonio', 14, 26, -9, 32, 16, 76],
    ['nueces', -107, 58, -73, 0, 25, 73],
    ['eleventh', -101, -56, -53, -8, 24, 70],
    ['south', -51, 69, -48, 15, 26, 75],
    ['north', -22, -52, -45, -15, 19, 71],
    ['west', -107, 4, -75, 6, 28, 79],
    ['deck', -15, 29, -33, 21, 5, 83, 54.5],
    ['vaults', -6, -29, -63, 5, -10, 52, 89],
    ['span', 7, 3, 8, -17, 9, 69],
    ['glass', -6, 7, -17, 7, 6, 61],
    ['ribbon', 32, 86, -46, 24, 4, 51, 62],
    ['courts', 45, -44, -43, -7, 17, 55, 45],
  ].map(([id, u, v, a, b, angle, fov, h]) => {
    const [x, z] = pos(u, v),
      [X, Z] = pos(a, b)
    return {
      id,
      x,
      z,
      y: h ?? atx.sim.ground(x, z) + 1.62,
      range: Math.hypot(X - x, Z - z),
      yaw: Math.atan2(X - x, z - Z),
      pitch: (angle * Math.PI) / 180,
      fov,
    }
  })
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(countyViews, 'county', 4383)
