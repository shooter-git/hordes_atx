// ATX_BUILD_DIR=dist node bench/earle.mjs [output directory] [Low|Medium]
// Walk-height comparison from each end of every surrounding City street segment.
// San Antonio to Guadalupe between West Eleventh and West Twelfth.
import { pathToFileURL } from 'node:url'
import { runViews } from './congress.mjs'

export function earleCameras() {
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
  for (const i of [55, 57, 58, 933, 946]) {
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
    ['cafe', -431.5, 231, -430.5, 225.4, 4, 69],
    ['church', -386, 132, -408, 132, 20, 75],
    ['twelfth-west', -387, 103, -353, 130, 15, 69],
    ['joint-north', -366, 113, -372, 121, 36, 69],
    ['joint-west', -378, 132, -372, 121, 30, 69],
    ['earle-west', -496, 230, -466, 212, 19, 73],
    ['earle-drive', -493, 185.5, -467, 185.5, 7, 78],
    ['earle-south', -461, 242, -461, 213, 21, 85],
    ['earle-east', -426, 234, -453, 199, 17, 76],
    ['eleventh', -417, 241, -420, 208, 15, 83],
    ['corner', -391, 228, -409, 210, 12, 69],
    ['guadalupe', -385, 186, -447, 185, 4, 66],
    ['twelfth-east', -388, 110, -422, 134, 16, 70],
    ['twelfth-north', -425, 104, -418, 128, 16, 81],
    ['parking', -490, 140, -431, 164, 7, 71],
    ['san-antonio', -489, 123, -475, 203, 9, 68],
    ['alley', -435, 181, -460, 139, 5, 75],
  ])
    add(id, pos(u, v), pos(U, V), pitch, fov)
  return shots
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(earleCameras, 'earle', 4463)
