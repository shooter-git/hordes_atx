// ATX_BUILD_DIR=dist node bench/pease.mjs [output directory] [Low|Medium]
// Walk-height comparison from each end of every surrounding City street segment.
// West Avenue to Rio Grande between West Eleventh and West Twelfth.
import { pathToFileURL } from 'node:url'
import { runViews } from './congress.mjs'

export function peaseCameras() {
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
  for (const i of [210, 211, 1313, 1278, 1053]) {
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
    ['front', -709, 169.4, -737, 169.4, 10, 70],
    ['steps', -720, 169.4, -737, 169.4, 9, 78],
    ['entry', -712, 153, -733, 169, 8, 74],
    ['southeast', -711, 235, -739, 195, 8, 75],
    ['swings', -758, 221, -758, 185, 6, 73],
    ['south', -743, 206, -759, 177, 10, 71],
    ['drive', -774, 235, -776, 201, 7, 70],
    ['southwest', -820, 235, -800, 204, 6, 75],
    ['parking', -799, 207, -791, 161, 8, 72],
    ['rear', -799, 170, -780, 170, 12, 76],
    ['gym', -818, 155, -794, 133, 11, 76],
    ['northwest', -821, 102, -794, 130, 8, 77],
    ['twelfth', -785, 103, -785, 131, 8, 73],
    ['court', -754, 118, -754, 160, 6, 76],
    ['north', -750, 147, -758, 166, 16, 78],
    ['northeast', -710, 101, -743, 127, 8, 75],
    ['east', -710, 130, -733, 151, 7, 76],
  ])
    add(id, pos(u, v), pos(U, V), pitch, fov)
  return shots
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(peaseCameras, 'pease', 4501)
