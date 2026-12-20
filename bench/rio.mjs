// ATX_BUILD_DIR=dist node bench/rio.mjs [output directory] [Low|Medium]
// Walk-height comparison from each end of every surrounding City street segment.
// Review Rio Grande to Nueces between Sixth and Ninth, then east to Guadalupe on Sixth.
import { pathToFileURL } from 'node:url'
import { runViews } from './congress.mjs'

export function rioCameras() {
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
  for (const i of [962, 273, 51, 52, 243, 147, 419, 474, 482, 483, 353, 330, 871, 1213, 1214, 390, 802]) {
    for (const reverse of [false, true]) {
      const path = split[i]?.map(([u, v]) => pos(u, v)) ?? sim.world.roads[i].p.slice()
      if (reverse) path.reverse()
      // Follow the full centreline for the elevation profile, including the
      // split at San Antonio Street. The lens faces the far end.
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
    // 0255. Ninth Street row, the midblock crossing and both Eighth corners.
    ['ninth-row', -691, 452, -653, 472, 6, 61],
    ['ninth-return', -621, 451, -663, 475, 5, 57],
    ['rio-ninth', -711, 492, -685, 484, 6, 66],
    ['nueces-ninth', -605, 483, -624, 482, 7, 69],
    ['rio-eighth', -713, 524, -686, 526, 8, 73],
    ['eighth-north', -655, 565, -681, 534, 8, 63],
    ['nueces-eighth', -601, 552, -627, 528, 10, 66],
    // 0271. Both sides of the cross-block grade change.
    ['eighth-south', -660, 562, -679, 583, 10, 61],
    ['eighth-east', -614, 563, -640, 592, 11, 60],
    ['rio-midblock', -715, 592, -680, 597, 7, 61],
    ['rio-seventh', -713, 668, -685, 633, 12, 69],
    ['nueces-seventh', -604, 648, -630, 639, 8, 64],
    ['seventh-north', -651, 673, -681, 652, 14, 66],
    // 0287. Tall north volume, stepped Sixth frontage and both side streets.
    ['seventh-tower', -605, 668, -670, 699, 26, 76],
    ['rio-tower', -714, 735, -676, 702, 34, 86],
    ['seventh-corner', -602, 665, -628, 693, 8, 58],
    ['sixth-rio', -716, 780, -693, 751, 8, 68],
    ['sixth-west', -646, 784, -662, 761, 15, 78],
    ['nueces-west', -603, 740, -644, 739, 11, 66],
    // 0294. Opposing views of Sixth and Seventh and the San Antonio frontage.
    ['seventh-nueces', -605, 672, -582, 694, 9, 60],
    ['seventh-south', -561, 670, -529, 695, 11, 69],
    ['san-antonio-west', -493, 729, -516, 699, 11, 64],
    ['sixth-nueces', -603, 782, -565, 761, 6, 60],
    ['sixth-middle', -550, 783, -517, 755, 10, 64],
    // 0303. Look up the tower, then review the pedestrian scale on all four sides.
    ['guadalupe-tower', -382, 808, -444, 720, 35, 79],
    ['sixth-lower', -483, 785, -442, 761, 13, 65],
    ['guadalupe-lower', -381, 754, -401, 714, 13, 65],
    ['seventh-guadalupe', -387, 675, -413, 694, 8, 54],
    ['seventh-podium', -431, 677, -465, 698, 16, 66],
    ['san-antonio-east', -498, 705, -474, 744, 15, 64],
  ])
    add(id, pos(u, v), pos(U, V), pitch, fov)
  return shots
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(rioCameras, 'rio', 4379)
