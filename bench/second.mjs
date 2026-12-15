// ATX_BUILD_DIR=dist node bench/second.mjs [output directory] [Low|Medium]
// Fixed pedestrian viewpoints on the two blocks between Second and Third.
import { pathToFileURL } from 'node:url'
import { runViews } from './congress.mjs'

export function secondCameras() {
  const sim = atx.sim,
    c = Math.cos(0.306),
    s = Math.sin(0.306)
  // Metres east and south in the same avenue frame as the Ninth Street shots.
  const point = ([u, v]) => [c * u - s * v, s * u + c * v]
  const shots = []
  function aim(id, from, to, degrees, building, fov = 70) {
    const [x, z] = point(from),
      [tx, tz] = point(to),
      range = Math.hypot(tx - x, tz - z),
      yaw = Math.atan2(tx - x, z - tz),
      pitch = (degrees * Math.PI) / 180
    // Check the anchor against the original City outline so render-only
    // changes to overhangs, recesses and party walls do not shift the view.
    if (building) {
      const ring = sim.world.buildings.find((b) => b.id === String(building)).p
      function inside(px, pz) {
        let result = false
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
          const [a, b] = ring[i],
            [d, e] = ring[j]
          if (b > pz !== e > pz && px < a + ((d - a) * (pz - b)) / (e - b)) result = !result
        }
        return result
      }
      if (inside(x, z) || !inside(tx, tz)) throw new Error('Invalid facade anchor ' + id)
    }
    if (sim.blocked(x, z, 0.3)) throw new Error('Obstructed viewpoint ' + id)
    const y = sim.ground(x, z) + 1.62
    if (!Number.isFinite(y)) throw new Error('Invalid walking height ' + id)
    const shot = { id, x, y, z, yaw, pitch, range, fov, building }
    if (!building && range >= 20) {
      const sample = (d, side) =>
        sim.ground(
          x + d * Math.sin(yaw) + side * Math.cos(yaw),
          z - d * Math.cos(yaw) + side * Math.sin(yaw)
        )
      shot.along = Array.from({ length: 11 }, (_, i) => sample((range * i) / 10, 0))
      shot.across = [-8, -6, -4, -2, 0, 2, 4, 6, 8].map((d) => sample(8, d))
      if (![...shot.along, ...shot.across].every(Number.isFinite))
        throw new Error('Invalid road grade ' + id)
    }
    shots.push(shot)
  }

  aim('austonian', [-38, 1220], [-89.35, 1179.3], 34, 504193, 83)
  aim('austonian-north', [-72, 1110], [-89.35, 1179.3], 34, 504193, 82)
  aim('terraces', [-32, 1167], [-89, 1179], 57, 504193, 51)
  aim('screen', [-153, 1219], [-89.35, 1179.3], 63, 504193, 37)
  aim('austonian-front', [-36, 1174], [-75, 1175], 19, 504193)
  aim('austonian-door', [-82, 1224], [-83, 1200], 10, 504193)
  aim('brown', [-99, 1220], [-98, 1201], 10, 504193)
  aim('corner', [-45, 1219], [-69, 1199], 14, 504193)
  aim('promenade', [-58, 1210], [-143, 1210], 0)
  aim('alley', [-107.8, 1218.4], [-107.8, 1142], 2)
  aim('warehouse', [-137, 1220], [-138, 1196], 8, 549930)
  aim('warehouse-west', [-177, 1197], [-140, 1173], 7, 549930)
  aim('warehouse-north', [-150, 1112], [-143, 1165], 7, 549930)
  aim('lot', [-172, 1144], [-64, 1145], 0)
  aim('third-planting', [-101, 1108], [-129, 1117], 1)
  aim('depot', [-63, 1110], [-65, 1116.5], 0)
  aim('dropoff', [-30, 1171.5], [-52, 1171.5], -3)
  aim('crossing', [-36, 1110], [-39, 1219], 0)
  aim('gallery', [-33, 1111], [-7, 1127], 12, 677863)
  aim('gallery-north', [-3, 1106], [-3, 1127], 10, 677863)
  aim('217', [-36, 1137], [-5, 1138], 10, 715379)
  aim('rear', [31, 1113], [10, 1141], 4)
  aim('hotel-third', [52, 1105], [55, 1138], 31, 655110, 82)
  aim('hotel-east', [101, 1109], [73, 1168], 30, 655110, 81)
  aim('brazos-portal', [100, 1150], [76, 1152], 10, 655110)
  aim('hotel-second', [94, 1223], [42, 1190], 29, 655110, 80)
  aim('arrival', [25, 1224], [25, 1197], 7, 655110)
  aim('arrival-east', [60, 1222], [6, 1208], 2, 655110)
  aim('dock', [18, 1222], [24, 1227], -7)
  aim('hotel-west', [-53, 1219], [31, 1161], 24, 655110, 75)
  aim('restaurant', [-38, 1190], [-12, 1189], 7, 655110)
  aim('walk', [-26, 1209], [-26, 1141], 0)
  aim('colorado', [-172, 1220], [-171, 1111], 0)
  aim('brazos', [97, 1220], [97, 1110], 0)
  aim('second-west', [-38, 1220], [-172, 1219], -1)
  aim('second-east', [-38, 1220], [97, 1220], -1)
  return shots
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(secondCameras, 'second', 4359)
