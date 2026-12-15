// ATX_BUILD_DIR=dist node bench/sides.mjs [output directory] [Low|Medium]
// Look along all 26 shared edges from both ends, plus close views from the street.
import { pathToFileURL } from 'node:url'
import { runViews } from './congress.mjs'
export function sideCameras() {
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
    493, 727, 1245, 666, 431, 615, 919, 670, 731, 817, 751, 542, 278, 888, 408, 531, 427, 616, 920, 671,
    684, 279, 425, 409, 532, 794,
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
    ['brick-marker', -187.72, 1011.07, -186.85, 1007.93, -9, 57],
    ['west-stops', -277, 1014, -272, 1029, 2],
    ['rapid', -279, 1076, -272, 1069, 3],
    ['court-steps', -223, 996, -223, 975, -4],
    ['works', -286, 883, -251, 916, 3],
    ['west-fifth', -164, 894, -200, 927, 29],
    ['west-row', -186, 1004, -223, 975, 6],
    ['south-row', -268, 1001, -220, 1025, 8],
    ['third-tower', -160, 1121, -214, 1079, 35, 83],
    ['dining', -281, 1109, -255, 1078, 8],
    ['apartments', -288, 1224, -231, 1170, 12],
    ['enclosure', -278, 1209, -273, 1199, 0],
    ['office-court', -231, 1324, -224, 1284, 13],
    ['coffee', -190, 1221, -236, 1211, 3],
    ['warehouse', 93, 890, 145, 922, 8],
    ['hall', 97, 1002, 142, 971, 8],
    ['yards', 208, 1002, 143, 1028, 6],
    ['covered-parking', 205, 1053, 152, 1049, -1],
    ['third-stores', 96, 1114, 149, 1082, 19],
    ['east-recess', 205, 1068, 187, 1070, 5],
    ['balconies', 85, 1091, 127, 1139, 36, 82],
    ['hotel-east', 212, 1103, 171, 1145, 25],
    ['pub', 98, 1157, 125, 1176, 7],
    ['hotel-south', 207, 1228, 168, 1184, 24],
    ['second-garage', 96, 1223, 144, 1250, 16],
    ['lake-garage', 200, 1331, 149, 1292, 14],
    ['alley', 96, 1273, 199, 1275, 1],
    ['bus', 204, 911, 195, 923, 2],
  ])
    add(id, ...pos(u, v), ...pos(U, V), pitch, fov)
  return shots
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(sideCameras, 'sides', 4381)
