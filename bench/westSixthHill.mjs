// ATX_BUILD_DIR=dist node bench/westSixthHill.mjs [output directory] [Low|Medium]
// Walk-height comparison from each end of every surrounding City street segment.
// West Avenue to Rio Grande between West Sixth and West Seventh.
import { pathToFileURL } from 'node:url'
import { runViews } from './congress.mjs'

export function westSixthHillCameras() {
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
  for (const i of [359, 474, 974, 475]) {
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
          (i === 474 && direction === 'north') || (i === 974 && direction === 'west')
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
    ['office', -802, 668, -801, 684, 11, 75],
    ['front', -801, 676, -802, 685, 18, 81],
    ['west', -824, 679, -803, 690, 9, 77],
    ['row', -773, 668, -766, 689, 9, 80],
    ['east', -735, 668, -741, 688, 10, 82],
    ['alley', -820, 723.16, -730, 723.76, 6, 78],
    ['west-alley', -714, 723.86, -810, 723.23, 4, 75],
    ['rear', -791, 715, -801, 697, 10, 76],
    ['south', -778, 713, -781, 734, 8, 84],
    ['west-corner', -825, 778, -802, 759, 10, 74],
    ['terrace', -822, 749, -805, 753, 10, 73],
    ['patio', -803, 779, -802, 762, 13, 77],
    ['music', -790, 778, -786, 762, 16, 79],
    ['canopy', -773, 777, -776, 759, 17, 80],
    ['end', -752, 779, -761, 761, 15, 79],
    ['clock', -714, 780, -739, 755, 14, 74],
  ])
    add(id, pos(u, v), pos(U, V), pitch, fov)
  return shots
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(westSixthHillCameras, 'westSixthHill', 4554)
