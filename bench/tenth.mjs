// ATX_BUILD_DIR=dist node bench/tenth.mjs [output directory] [Low|Medium]
// Walk both sides of the studio block and compare the cathedral from Tenth and Brazos.
import { pathToFileURL } from 'node:url'
import { runViews } from './congress.mjs'
export function tenthCameras() {
  const { sim } = atx,
    shots = []
  const add = (id, x, z, a, b, pitch, fov = 74) => {
    if (sim.blocked(x, z, 0.3)) throw Error('Obstructed camera ' + id)
    const y = sim.ground(x, z) + 1.62,
      range = Math.hypot(a - x, b - z)
    if (!Number.isFinite(y) || !range) throw Error(id)
    const along = Array.from({ length: 11 }, (_, j) =>
      sim.ground(x + ((a - x) * j) / 10, z + ((b - z) * j) / 10)
    )
    shots.push({
      id,
      x,
      z,
      y,
      range,
      along,
      yaw: Math.atan2(a - x, z - b),
      pitch: (pitch * Math.PI) / 180,
      fov,
    })
  }
  const c = Math.cos(0.306),
    s = Math.sin(0.306)
  const pos = (u, v) => [u * c - v * s, u * s + v * c]
  add('tower', ...pos(121.73, 330.8), ...pos(121.73, 363.46), 21.1, 64)
  add('corner', ...pos(96.1, 340.7), ...pos(122.2, 364.85), 22, 62)
  add('studio', ...pos(94, 346), ...pos(60, 366), 9, 73)
  add('west', ...pos(93.35, 355.1), ...pos(48, 348.4), -8, 70)
  add('alley', ...pos(37.2, 346), ...pos(37.2, 299), 3, 75)
  add('east', ...pos(24.85, 345.5), ...pos(98.5, 351), 4, 67)
  add('steps', ...pos(117.25, 352.8), ...pos(121.73, 361.8), 7, 70)
  add('aisle', ...pos(37.2, 353), ...pos(37.2, 408), -3, 79)
  return shots
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(tenthCameras, 'tenth', 4399)
