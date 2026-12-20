// ATX_BUILD_DIR=dist node bench/rioEleventh.mjs [output directory] [Low|Medium]
// Walk-height comparison from each end of every surrounding City street segment.
// Rio Grande to Nueces between West Eleventh and West Twelfth.
import { pathToFileURL } from 'node:url'
import { runViews } from './congress.mjs'

export function rioEleventhCameras() {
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
  for (const i of [213, 931, 992, 1053, 1054]) {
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
    ['southwest', -711, 233, -687, 210, 11, 71],
    ['west-garden', -687, 235, -687, 205, 9, 70],
    ['hatzfeld', -663, 229, -664, 204, 5, 69],
    ['middle', -648, 231, -649, 210, 8, 70],
    ['east-garden', -625, 231, -626, 212, 8, 71],
    ['southeast', -604, 230, -635, 209, 7, 73],
    ['nueces', -602, 190, -620, 185, 11, 75],
    ['east-lane', -603, 170, -695, 169, 5, 71],
    ['nueces-north', -602, 158, -639, 155, 14, 74],
    ['northeast', -604, 111, -641, 146, 8, 72],
    ['north-lot', -619, 107, -633, 151, 9, 67],
    ['north-east', -635, 106, -636, 128, 8, 65],
    ['north-west', -652, 106, -651, 127, 8, 73],
    ['north-drive', -670, 105, -670, 148, 7, 74],
    ['corner', -696, 105, -685, 134, 9, 69],
    ['northwest', -712, 107, -686, 132, 7, 73],
    ['rio-north', -711, 129, -683, 133, 8, 73],
    ['rio-lot', -713, 158, -675, 151, 6, 73],
    ['west-lane', -712, 169, -617, 170, 7, 69],
    ['rio-south', -713, 190, -683, 189, 7, 73],
    ['rio-villa', -713, 208, -688, 205, 11, 71],
  ])
    add(id, pos(u, v), pos(U, V), pitch, fov)
  return shots
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(rioEleventhCameras, 'rioEleventh', 4499)
