// ATX_BUILD_DIR=dist node bench/westTenth.mjs [output directory] [Low|Medium]
// Walk-height comparison from each end of every surrounding City street segment.
// West Avenue to Rio Grande between West Tenth and West Eleventh.
import { pathToFileURL } from 'node:url'
import { runViews } from './congress.mjs'

export function westTenthCameras() {
  const { sim } = atx
  const shots = []
  const c = Math.cos(0.306),
    s = Math.sin(0.306)
  const pos = (u, v) => [u * c - v * s, u * s + v * c]
  function add(id, [x, z], [a, b], pitch, fov = 74, profile = {}) {
    if (sim.blocked(x, z, 0.34) || sim.wet(x, z)) throw Error('Obstructed camera ' + id)
    const y = sim.ground(x, z) + 1.62,
      range = Math.hypot(a - x, b - z)
    if (!Number.isFinite(y) || !range) throw Error(id)
    shots.push({
      id,
      x,
      z,
      y,
      range,
      yaw: Math.atan2(a - x, z - b),
      pitch: (pitch * Math.PI) / 180,
      fov,
      ...profile,
    })
  }
  for (const i of [50, 254, 1273, 1313]) {
    for (const reverse of [false, true]) {
      const path = sim.world.roads[i].p.slice()
      if (reverse) path.reverse()
      const lengths = [0]
      for (let j = 1; j < path.length; j++) {
        lengths.push(
          lengths[j - 1] + Math.hypot(path[j][0] - path[j - 1][0], path[j][1] - path[j - 1][1])
        )
      }
      const distance = lengths.at(-1)
      const at = (d) => {
        let j = 1
        while (lengths[j] < d && j < path.length - 1) j++
        const f = (d - lengths[j - 1]) / (lengths[j] - lengths[j - 1])
        return path[j - 1].map((p, k) => p + (path[j][k] - p) * f)
      }
      const along = Array.from({ length: 11 }, (_, k) => sim.ground(...at((distance * k) / 10)))
      const [x, z] = path[0],
        [a, b] = path.at(-1)
      const direction =
        Math.abs(a - x) > Math.abs(b - z) ? (a > x ? 'east' : 'west') : b > z ? 'south' : 'north'
      add(i + '-' + direction, at(distance * 0.032), path.at(-1), 5, 79, { along, distance })
    }
  }
  for (const [id, u, v, U, V, pitch, fov] of [
    ['708', -795, 340, -795, 322, 15, 76],
    ['lower', -794, 333.82, -793.5, 322, 16, 84],
    ['west', -817, 319, -794, 314, 10, 76],
    ['corner', -818, 344, -790, 316, 8, 73],
    ['lot', -775.5, 339, -765, 310, 6, 70],
    ['702', -738, 339, -737, 319, 14, 76],
    ['circle', -703, 351, -727, 324, 5, 76],
    ['rio', -714, 318, -744, 310, 9, 74],
    ['1002', -717, 301, -739, 300, 10, 76],
    ['lane', -717, 287.75, -760, 288, 7, 72],
    ['1010', -714, 273, -740, 278, 9, 74],
    ['1012', -716, 252, -737, 256, 10, 76],
    ['north', -743, 237, -756, 259, 9, 78],
    ['703', -775, 235, -774, 259, 9, 78],
    ['1007', -813, 237, -796, 257, 9, 75],
    ['1005', -818, 278, -793, 275, 10, 70],
    ['passage', -819, 291, -756, 289, 6, 78],
  ])
    add(id, pos(u, v), pos(U, V), pitch, fov)
  return shots
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(westTenthCameras, 'westTenth', 4502)
