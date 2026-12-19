// ATX_BUILD_DIR=dist node bench/middle.mjs [output directory] [Low|Medium]
// Look along all 41 shared segments from both ends, plus close views from the street.
import { pathToFileURL } from 'node:url'
import { runViews } from './congress.mjs'
export function middleCameras() {
  const { sim } = atx,
    shots = []
  const add = (id, x, z, a, b, pitch, fov = 74) => {
    if (sim.blocked(x, z, 0.3)) throw Error('Obstructed camera ' + id)
    const y = sim.ground(x, z) + 1.62,
      range = Math.hypot(a - x, b - z)
    if (!Number.isFinite(y) || !range) throw Error(id)
    const along = Array.from({ length: 11 }, (_, j) =>
      sim.ground(x + ((a - x) * j) / 10, z + ((b - z) * j) / 10)
    )
    shots.push({
      id,
      x,
      z,
      y,
      range,
      along,
      yaw: Math.atan2(a - x, z - b),
      pitch: (pitch * Math.PI) / 180,
      fov,
    })
  }
  const c = Math.cos(0.306),
    s = Math.sin(0.306)
  const pos = (u, v) => [u * c - v * s, u * s + v * c]
  for (const i of [
    97, 107, 194, 239, 242, 282, 295, 336, 390, 391, 420, 470, 473, 479, 494, 515, 546, 603, 604, 609,
    610, 623, 632, 645, 649, 693, 706, 710, 762, 800, 811, 813, 833, 847, 915, 1040, 1055, 1191, 1203,
    1246, 1264,
  ]) {
    const road = sim.world.roads[i]
    if (road.p.length !== 2) throw Error(road.name)
    for (const j of [0, 1]) {
      const [x, z] = road.p[j],
        [a, b] = road.p[1 - j]
      const dx = a - x,
        dz = b - z
      const label = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'east' : 'west') : dz > 0 ? 'south' : 'north'
      // Identical positions for comparing pavement and roof changes between versions.
      add(i + '-' + label, x + 0.032 * dx, z + 0.032 * dz, a, b, 5, 79)
    }
  }
  for (const [id, u, v, U, V, pitch, fov] of [
    // Guadalupe and Lavaca, from the county offices to the City Hall plaza.
    ['county-north', -367, 235, -317, 270, 9],
    ['holt', -383, 341, -354, 316, 6],
    ['rusk', -268, 344, -301, 377, 7],
    ['ninth-west', -319, 400, -338, 410, 6],
    ['ninth-corner', -271, 455, -299, 417, 7],
    ['ninth-stone', -350, 452, -329, 484, 5],
    ['ninth-gallery', -270, 483, -311, 488, 8],
    ['carriage-houses', -341, 508, -318, 503, 3, 72],
    ['eighth-garage', -385, 570, -333, 532, 10],
    ['county-tower', -278, 668, -326, 614, 24, 81],
    ['seventh-house', -277, 667, -307, 695, 8],
    ['sixth-offices', -392, 779, -329, 723, 27, 83],
    ['sixth-lavaca', -288, 777, -311, 813, 9],
    ['west-sixth-tower', -398, 784, -345, 816, 39, 87],
    ['fifth-lofts', -395, 886, -352, 919, 12],
    ['fifth-lavaca', -270, 886, -325, 923, 25],
    ['hotel-entrance', -388, 999, -353, 970, 19],
    ['hobby', -388, 1106, -339, 1055, 19],
    ['republic-stop', -393, 985, -402, 967, 0],
    ['block-21', -391, 1216, -327, 1163, 36, 85],
    ['city-hall', -345, 1334, -326, 1262, 10],
    ['civic-docks', -278, 1268, -304, 1245, 5],
    // San Jacinto and Trinity, including Sixth and the convention work zone.
    ['veterans', 207, 231, 241, 273, 13],
    ['capital-studios', 307, 235, 269, 272, 12],
    ['tenth-row', 315, 344, 280, 316, 5],
    ['tenth-court', 230, 349, 253, 332, 3],
    ['trinity-ninth', 318, 472, 265, 431, 8],
    ['federal', 199, 572, 250, 543, 18],
    ['eighth-dock', 317, 625, 327, 602, 2],
    ['st-davids', 205, 676, 238, 632, 13],
    ['church-return', 316, 677, 269, 646, 9],
    ['sixth-marquee', 230, 790, 265, 765, 6],
    ['sixth-south', 312, 780, 260, 804, 6],
    ['westin', 199, 900, 243, 859, 25, 81],
    ['coppertank', 317, 895, 279, 866, 6],
    ['fifth-hotel', 206, 883, 264, 929, 15],
    ['fourth-hotel', 316, 1010, 269, 964, 15],
    ['railyard', 202, 998, 257, 1026, 6],
    ['fourth-lot', 316, 1057, 289, 1061, 4],
    ['third-shops', 211, 1117, 245, 1082, 7],
    ['third-trinity', 314, 1115, 285, 1081, 4],
    ['third-south', 214, 1108, 251, 1148, 7],
    ['second-north', 255, 1229, 255, 1191, 5],
    ['second-west', 200, 1211, 233, 1254, 4],
    ['marriott', 201, 1340, 259, 1299, 31, 83],
    // César Chávez, the hotel arrival and the lower river frontage.
    ['san-jacinto-center', 211, 1323, 145, 1386, 26, 79],
    ['residences', 317, 1322, 266, 1381, 33, 84],
    ['hotel-drive', 221, 1418, 239, 1427, 10],
    ['lake-pavilion', 157, 1461, 137, 1437, 9],
    ['hotel-terrace', 287.45, 1498.4, 257, 1481, 2],
  ])
    add(id, ...pos(u, v), ...pos(U, V), pitch, fov)
  return shots
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(middleCameras, 'middle', 4395)
