// ATX_BUILD_DIR=dist node bench/westEighth.mjs [output directory] [Low|Medium]
// Walk-height comparison from each end of every surrounding City street segment.
// West Avenue to Rio Grande between West Eighth and West Ninth.
import { pathToFileURL } from 'node:url'
import { runViews } from './congress.mjs'

export function westEighthCameras() {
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
  for (const i of [289, 273, 466, 274]) {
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
          (i === 273 && direction === 'north') || (i === 274 && direction === 'west')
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
    ['blue', -818, 467, -801, 468, 11, 76],
    ['yellow', -818, 480, -799, 484, 10, 75],
    ['craftsman', -819, 499, -797, 500, 11, 74],
    ['court-west', -815, 488.3, -781, 488, 6, 78],
    ['slope', -783, 453, -789, 475, 7, 78],
    ['bungalow', -762, 452, -764, 468, 9, 72],
    ['high-lot', -752, 459, -750, 490, 2, 83],
    ['screen', -715, 461, -732, 479, 6, 78],
    ['office', -711, 478, -728, 478, 7, 78],
    ['duplex', -714, 502, -735, 502, 13, 76],
    ['upper', -719, 493, -751, 493, 9, 78],
    ['bank', -763, 495, -777, 488, -3, 85],
    ['oak', -714, 517, -735, 517, 12, 75],
    ['gate', -716, 530, -742, 528, 8, 79],
    ['portico', -714, 541, -734, 538, 11, 75],
    ['kuehne', -724, 556, -734, 536, 11, 80],
    ['hill', -751, 557, -766, 528, 11, 82],
    ['stair', -776, 555, -773, 541, 11, 75],
    ['apron', -798, 557, -795, 537, 7, 74],
    ['office-west', -820, 550, -796, 539, 8, 75],
    ['gable', -820, 529, -798, 527, 12, 78],
    ['hip', -818, 518, -798, 516, 11, 77],
    ['west-drive', -816, 510.45, -777, 510, 6, 74],
    ['circle', -707, 549, -720, 568, 0, 84],
  ])
    add(id, pos(u, v), pos(U, V), pitch, fov)
  return shots
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(westEighthCameras, 'westEighth', 4534)
