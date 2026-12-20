// ATX_BUILD_DIR=dist node bench/nuecesEleventh.mjs [output directory] [Low|Medium]
// Walk-height comparison from each end of every surrounding City street segment.
// Nueces to San Antonio between West Eleventh and West Twelfth.
import { pathToFileURL } from 'node:url'
import { runViews } from './congress.mjs'

export function nuecesEleventhCameras() {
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
  for (const i of [49, 55, 56, 67, 1054]) {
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
    ['south-end', -600, 234, -579, 211, 6, 72],
    ['1101', -600.2, 216, -581, 216, 7, 79],
    ['1103', -602, 196, -579, 198, 6, 70],
    ['1105', -599.5, 181, -580, 182, 13, 68],
    ['1107', -600.5, 159, -583, 159, 11, 71],
    ['north-end', -601, 119, -580, 135, 11, 77],
    ['509', -600.2, 130, -582, 130, 13, 77],
    ['twelfth', -579, 105, -551, 139, 14, 72],
    ['midblock', -549, 106, -553, 140, 14, 72],
    ['northeast', -497, 107, -515, 130, 14, 72],
    ['san-antonio', -493, 126, -518, 131, 13, 68],
    ['office', -493, 160, -511, 163, 12, 68],
    ['east-alley', -497, 171, -569, 171, 5, 68],
    ['west-alley', -597, 171, -511, 171, 5, 70],
    ['southeast', -499, 229, -521, 203, 14, 80],
    ['eleventh', -522, 237, -521, 205, 14, 85],
    ['south-lot', -541, 233, -552, 179, 6, 79],
    ['north-lot', -537, 118, -542, 164, 6, 80],
  ])
    add(id, pos(u, v), pos(U, V), pitch, fov)
  return shots
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(nuecesEleventhCameras, 'nuecesEleventh', 4479)
