// ATX_BUILD_DIR=dist node bench/nuecesNinth.mjs [output directory] [Low|Medium]
// Walk-height comparison from each end of every surrounding City street segment.
// Rio Grande to Nueces between West Ninth and West Tenth.
import { pathToFileURL } from 'node:url'
import { runViews } from './congress.mjs'

export function nuecesNinthCameras() {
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
  for (const i of [828, 463, 838, 962]) {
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
        i === 838 && direction === 'east' ? pos(-702, 345.46) : at(distance * 0.032),
        path.at(-1),
        5,
        79,
        { along, distance }
      )
    }
  }
  for (const [id, u, v, U, V, pitch, fov] of [
    ['court', -600, 343, -630, 375, 13, 77],
    ['gate', -607, 383, -640, 383, 4, 79],
    ['east', -602, 375, -618, 371, 14, 83],
    ['north', -639, 342, -624, 362, 15, 83],
    ['service', -647, 398, -629, 387, 17, 86],
    ['redbrick', -654, 347, -654, 364, 8, 75],
    ['oak', -668, 349, -651, 372, 7, 78],
    ['hood', -691, 347, -691, 366, 7, 75],
    ['gable', -674, 346, -674, 366, 7, 76],
    ['circle', -706.7, 349.7, -679, 363, 6, 78],
    ['rio', -707, 389, -685, 381, 8, 81],
    ['deck', -674, 392, -691, 381, 9, 77],
    ['shed', -657, 388, -671, 378, 6, 76],
    ['lane-east', -705, 397.6, -607, 397.5, 5, 80],
    ['lane-west', -609, 397.25, -709, 398, 6, 80],
    ['garage-flat', -604, 403, -616, 402, 11, 75],
    ['moore', -710, 445, -685, 429, 7, 78],
    ['gallery', -710, 425, -689, 433, 9, 79],
    ['duplex', -664, 450, -661, 430, 8, 77],
    ['boardman', -647, 450, -644, 427, 9, 75],
    ['bungalow', -623, 450, -626, 425, 7, 77],
    ['south', -601, 447, -632, 427, 8, 79],
    ['parking', -674, 398, -641, 419, 7, 74],
    ['corner', -612, 437, -643, 449, 4, 78],
  ])
    add(id, pos(u, v), pos(U, V), pitch, fov)
  return shots
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(nuecesNinthCameras, 'nuecesNinth', 4524)
