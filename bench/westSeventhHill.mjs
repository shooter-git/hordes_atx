// ATX_BUILD_DIR=dist node bench/westSeventhHill.mjs [output directory] [Low|Medium]
// Walk-height comparison from each end of every surrounding City street segment.
// West Avenue to Rio Grande between West Seventh and West Eighth.
import { pathToFileURL } from 'node:url'
import { runViews } from './congress.mjs'

export function westSeventhHillCameras() {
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
  for (const i of [699, 243, 274, 974]) {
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
      add(
        i + '-' + direction,
        at(
          (i === 243 && direction === 'north') || (i === 274 && direction === 'west')
            ? 12
            : distance * 0.032
        ),
        path.at(-1),
        5,
        79,
        { along, distance }
      )
    }
  }
  for (const [id, u, v, U, V, pitch, fov] of [
    ['upper', -820, 580, -800, 582, 9, 74],
    ['lower', -820, 604, -800, 605, 9, 75],
    ['craft', -716, 581, -740, 576, 15, 74],
    ['duplex', -771, 560, -771, 585, 7, 74],
    ['mcneal', -715, 593, -739, 593, 8, 76],
    ['lights', -715, 607, -742, 610, 8, 75],
    ['mansard', -714, 632, -741, 625, 14, 74],
    ['prairie', -713, 647, -742, 647, 9, 76],
    ['north-drive', -816, 613.5, -786, 613, 5, 77],
    ['alley', -711, 642, -738, 640, 5, 76],
    ['ramp', -787, 666, -782, 626, 6, 79],
    ['aisle', -800, 648, -800, 620, 4, 82],
    ['covers', -815, 663, -789, 629, 6, 78],
    ['annex', -789, 561, -790, 578, 9, 75],
    ['gallery', -715, 617, -734, 628, 10, 79],
    ['corner', -728, 668, -741, 641, 9, 77],
  ])
    add(id, pos(u, v), pos(U, V), pitch, fov)
  return shots
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(westSeventhHillCameras, 'westSeventhHill', 4544)
