// ATX_BUILD_DIR=dist node bench/westNinth.mjs [output directory] [Low|Medium]
// Walk-height comparison from each end of every surrounding City street segment.
// West Avenue to Rio Grande between West Ninth and West Tenth.
import { pathToFileURL } from 'node:url'
import { runViews } from './congress.mjs'

export function westNinthCameras() {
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
  for (const i of [163, 828, 1273, 466]) {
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
    ['house', -795.5, 347, -798, 366, 12, 74],
    ['gate', -815, 354, -796, 377, 11, 76],
    ['west', -818, 369, -798, 370, 14, 74],
    ['annex', -818, 390, -803, 390, 8, 73],
    ['lawn', -794, 392.2, -799, 373, 5, 84],
    ['tables', -788, 384, -801, 383, 3, 84],
    ['lot', -772, 354, -775, 392, 4, 76],
    ['peak', -755, 346, -755, 361, 8, 73],
    ['ramp', -773, 358, -755, 369, 8, 78],
    ['prairie', -715, 366, -733, 365, 13, 73],
    ['circle', -719, 352, -734, 368, 12, 76],
    ['duet', -712, 386, -730, 387, 9, 75],
    ['shelter', -759, 396, -758, 387, 5, 88],
    ['lane-east', -815, 396.42, -717, 396.45, 3, 80],
    ['lane-west', -721, 396.54, -809, 396.47, 5, 78],
    ['miller', -712, 441, -730, 426, 10, 75],
    ['porch', -712, 428, -728, 427, 9, 73],
    ['rio', -714, 410, -733, 410, 9, 73],
    ['yard', -758, 420, -734, 419, 7, 72],
    ['hip', -779.8, 445, -778, 423, 9, 73],
    ['terrace', -818, 434, -795, 427, 11, 80],
    ['bungalow', -818, 408, -798, 406, 10, 75],
    ['ninth', -796, 446, -796, 427, 11, 77],
    ['parking', -756, 398, -765, 428, 7, 80],
  ])
    add(id, pos(u, v), pos(U, V), pitch, fov)
  return shots
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(westNinthCameras, 'westNinth', 4524)
