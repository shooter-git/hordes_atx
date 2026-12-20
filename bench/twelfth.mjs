// ATX_BUILD_DIR=dist node bench/twelfth.mjs [output directory] [Low|Medium]
// Walk-height comparison from each end of every surrounding City street segment.
// Guadalupe to Lavaca between West Eleventh and West Twelfth.
import { pathToFileURL } from 'node:url'
import { runViews } from './congress.mjs'

export function twelfthCameras() {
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
  for (const i of [57, 60, 61, 833]) {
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
    ['lavaca-north', -266, 99, -312, 132, 24, 73],
    ['lavaca-drive', -275, 160, -288, 160, 5, 73],
    ['twelfth-drive', -329, 109, -330, 125, 7, 74],
    ['twelfth-west', -387, 103, -353, 130, 15, 69],
    ['carriage', -386, 166, -362, 167, 6, 65],
    ['annex', -356, 173, -347, 167, 17, 84],
    ['county-west', -391, 235, -345, 196, 12, 71],
    ['county-south', -341, 240, -343, 215, 15, 82],
    ['county-east', -276, 208, -340, 200, 8, 64],
    ['office-south', -288, 206, -306, 154, 18, 73],
    ['research-drive', -684, 1002, -684, 1014, 6, 75],
  ])
    add(id, pos(u, v), pos(U, V), pitch, fov)
  return shots
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(twelfthCameras, 'twelfth', 4443)
