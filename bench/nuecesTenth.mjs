// ATX_BUILD_DIR=dist node bench/nuecesTenth.mjs [output directory] [Low|Medium]
// Walk-height comparison from each end of every surrounding City street segment.
// Rio Grande to Nueces between West Tenth and West Eleventh.
import { pathToFileURL } from 'node:url'
import { runViews } from './congress.mjs'

export function nuecesTenthCameras() {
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
  for (const i of [50, 100, 838, 992]) {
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
    ['tower', -602, 342, -633, 321, 19, 78],
    ['south', -639, 346, -636, 320, 26, 83],
    ['nueces', -600, 307, -637, 326, 18, 78],
    ['eastgate', -606.3, 321, -643, 320, 3, 79],
    ['westgate', -653, 338.62, -652, 313, 4, 82],
    ['terrace', -651, 298.8, -632, 319, 19, 81],
    ['north', -672, 232.5, -664, 259, 8, 77],
    ['corner', -714, 234, -681, 257, 6, 79],
    ['regency', -603, 240, -639, 260, 7, 78],
    ['lower', -604, 271, -622, 269, 10, 84],
    ['covered', -630, 241, -629, 275, 4, 75],
    ['courtyard', -668, 277, -646, 266, 6, 82],
    ['pool', -641, 288, -651, 277, -2, 83],
    ['west', -711, 273, -671, 256, 5, 78],
    ['sampson', -685, 336, -685, 312, 13, 80],
    ['carriage', -662, 336, -659, 311, 7, 73],
    ['cottage', -678, 298, -666, 292, 7, 83],
    ['rio', -706, 313, -689, 308, 11, 77],
    ['circle', -721, 347, -688, 316, 6, 78],
    ['gardens', -664.5, 328, -680, 308, 11, 74],
  ])
    add(id, pos(u, v), pos(U, V), pitch, fov)
  return shots
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(nuecesTenthCameras, 'nuecesTenth', 4502)
