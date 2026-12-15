// ATX_BUILD_DIR=dist node bench/upper.mjs [output directory] [Low|Medium]
// Look along all 41 shared segments from both ends, plus close views from the street.
import { pathToFileURL } from 'node:url'
import { runViews } from './congress.mjs'
export function upperCameras() {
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
    39, 101, 108, 161, 164, 320, 321, 329, 350, 480, 487, 527, 538, 550, 551, 599, 601, 648, 658, 659, 667,
    677, 683, 684, 692, 694, 696, 697, 698, 761, 794, 868, 869, 870, 890, 891, 900, 927, 1039, 1042, 1045,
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
    ['skybridge', -277, 864, -276, 824, 14],
    ['tower-west', -168, 889, -218, 860, 37],
    ['west-ramp', -274, 834, -242, 834, -6],
    ['west-corner', -276, 778, -192, 807, 22],
    ['sixth-station', -271, 771, -286, 762, 0],
    ['post-office', -234, 784, -234, 750, 9],
    ['park-front', -277, 728, -224, 710, 1],
    ['sixth-crown', -164, 665, -232, 707, 43, 86],
    ['campus-office', -268, 669, -231, 603, 31],
    ['brown', -162, 648, -201, 613, 26],
    ['brown-garage', -165, 580, -193, 596, 8],
    ['eighth-station', -260, 570, -248, 556, 0],
    ['lavaca-bus', -276, 601, -268, 583, 0],
    ['court', -200, 570, -213, 521, 12],
    ['court-east', -161, 446, -199, 509, 12],
    ['travis', -279, 455, -231, 479, 21],
    ['tenth-shelter', -279, 489, -267, 474, 0],
    ['news', -162, 347, -197, 381, 18],
    ['headquarters', -265, 342, -241, 376, 22],
    ['ninth-deck', -251, 453, -227, 427, 22],
    ['mansion-west', -278, 335, -221, 296, 6],
    ['mansion-north', -145, 235, -194, 278, 4],
    ['brazos-pool', 100, 895, 143, 852, 33, 82],
    ['sixth-south', 124, 775, 164, 811, 11],
    ['sixth-north', 186, 791, 141, 753, 10],
    ['sixth-gallery', 209, 787, 163, 773, 6],
    ['firehouse', 95, 726, 123, 702, 7],
    ['seventh-tower', 117, 669, 149, 707, 29],
    ['atrium', 95, 680, 144, 629, 28],
    ['atrium-north', 208, 567, 150, 608, 31],
    ['jacinto-dock', 206, 602, 196, 588, 1],
    ['sanctuary', 95, 567, 139, 527, 12],
    ['vaughn', 93, 446, 143, 471, 19],
    ['connector', 204, 510, 150, 512, 7],
    ['eighth-deck', 197, 566, 172, 530, 10],
    ['cathedral', 114, 339, 125, 387, 27, 85],
    ['parish', 206, 353, 181, 385, 11],
    ['terrace', 96, 455, 136, 416, 35, 90],
    ['rusk', 205, 241, 161, 288, 16],
    ['rudder', 95, 244, 129, 294, 18],
    ['annex', 184, 227, 162, 266, 19],
  ])
    add(id, ...pos(u, v), ...pos(U, V), pitch, fov)
  return shots
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(upperCameras, 'upper', 4393)
