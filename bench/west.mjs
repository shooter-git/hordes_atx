// ATX_BUILD_DIR=dist node bench/west.mjs [output directory] [Low|Medium]
// Walk-height comparison from each end of every surrounding City street segment.
// Include both arms of Seventh and the historic buildings either side of Eighth.
import { pathToFileURL } from 'node:url'
import { runViews } from './congress.mjs'

export function westCameras() {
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
  // Pin the survey midpoint of each Seventh Street arm across releases.
  // The original 1213 road line passes through the centre of the bank.
  const split = {
    1213: [
      [-386, 675.975],
      [-397.75, 676.17],
      [-399.0, 675.975],
      [-417.75, 675.905],
      [-422.25, 675.89],
      [-422.5, 676.085],
      [-423.25, 676.37],
      [-426.5, 676.745],
      [-431.0, 676.92],
      [-439.75, 677.365],
      [-445.25, 677.49],
      [-454.5, 677.79],
      [-478.5, 677.51],
      [-483.25, 677.6],
      [-487.5, 677.455],
      [-487.75, 677.475],
      [-491, 677.89],
      [-495, 677.67],
    ],
    1214: [
      [-386, 667.105],
      [-397.75, 666.96],
      [-399.0, 667.105],
      [-417.75, 667.26],
      [-422.25, 667.18],
      [-422.5, 666.98],
      [-423.5, 666.54],
      [-427.75, 666.13],
      [-431.25, 665.975],
      [-443.5, 665.54],
      [-464.5, 664.97],
      [-476.75, 664.83],
      [-482.5, 664.69],
      [-484.25, 664.42],
      [-485.0, 664.26],
      [-486.75, 663.58],
      [-488.25, 662.81],
      [-488.75, 662.44],
      [-489.25, 661.895],
      [-489.75, 661.255],
      [-490.0, 660.865],
      [-490.25, 660.365],
      [-491, 660.78],
      [-493.24, 659.395],
    ],
  }
  for (const i of [734, 109, 238, 647, 353, 1213, 1214, 51, 147, 41, 352, 242, 473]) {
    for (const reverse of [false, true]) {
      const path = split[i]?.map(([u, v]) => pos(u, v)) ?? sim.world.roads[i].p.slice()
      if (reverse) path.reverse()
      // Follow the full centreline for the elevation profile, including the
      // bend at the end of San Antonio Street. The lens faces the far end.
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
    ['square-ninth', -395, 455, -447, 405, 3],
    ['ninth-west', -499, 454, -537, 473, 26, 82],
    ['nueces-row', -603, 465, -583, 490, 7],
    ['eighth-west', -598, 561, -558, 531, 29, 88],
    ['eighth-north', -497, 566, -538, 549, 16],
    ['library', -395, 456, -438, 484, 5],
    ['eighth-east', -494, 564, -447, 532, 15],
    ['eighth-guadalupe', -390, 568, -438, 541, 15],
    ['san-antonio-south', -494, 567, -513, 606, 17],
    ['nueces-south', -601, 567, -560, 590, 11],
    ['seventh-west', -552, 670, -543, 631, 7],
    ['seventh-rise', -494, 649, -516, 641, 14],
    ['eighth-south', -463, 563, -477, 586, 10],
    ['san-antonio-east', -496, 586, -471, 618, 8],
    ['guadalupe-south', -386, 601, -426, 591, 10],
    ['guadalupe-seventh', -389, 671, -423, 635, 13],
    ['seventh-upper', -489, 660, -448, 640, 10],
    ['seventh-lower', -511, 671, -468, 675, 3],
    ['split-west', -409, 676, -480, 666, 3],
  ])
    add(id, pos(u, v), pos(U, V), pitch, fov)
  return shots
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(westCameras, 'west', 4378)
