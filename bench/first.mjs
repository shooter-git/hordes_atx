// ATX_BUILD_DIR=dist node bench/first.mjs [output directory] [Low|Medium]
// Fixed pedestrian viewpoints on the lake approach from Second to the waterfront.
import { pathToFileURL } from 'node:url'
import { runViews } from './congress.mjs'

export function firstCameras() {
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

  aim('gateway', [-38, 1344], [-38, 1200], 27, undefined, 82)
  aim('office', [-36, 1327], [-89, 1262], 33, 622486, 80)
  aim('crown', [34, 1323], [-87, 1260], 43, 622486, 44)
  aim('office-north', [-38, 1220], [-86, 1262], 30, 622486, 83)
  aim('steps', [-36, 1276], [-85, 1275], 8, 622486)
  aim('100-door', [-53, 1273], [-81, 1264], 7, 622486)
  aim('office-south', [-89, 1325], [-89, 1284], 8, 622486)
  aim('service', [-108.2, 1324], [-108, 1240], 0)
  aim('ramp', [-117, 1324], [-117, 1281], -5)
  aim('west-return', [-107.8, 1220], [-108.5, 1310], 1)
  aim('ashton', [-178, 1219], [-141, 1267], 32, 653992, 87)
  aim('ashton-south', [-176, 1328], [-141, 1268], 35, 653992, 83)
  aim('ashton-river', [-54, 1329], [-141, 1263], 35, 653992, 77)
  aim('ashton-entry', [-145, 1220], [-145, 1242], 7, 653992)
  aim('ashton-drive', [-173, 1263], [-143, 1263], 8, 653992)
  aim('ashton-corner', [-172, 1220], [-153, 1236], 6, 653992)
  aim('bikes', [-160, 1221], [-142, 1228], -4)
  aim('100-west', [-38, 1260], [-49, 1306], -3)
  aim('100-east', [-38, 1282], [-26, 1240], -2)
  aim('benches', [-38, 1247], [-53, 1246], 0)
  aim('one-eleven', [-35, 1327], [44, 1281], 29, 527480, 78)
  aim('stepped', [96, 1219], [44, 1281], 33, 527480, 76)
  aim('one-eleven-east', [99, 1327], [55, 1298], 29, 527480, 85)
  aim('diagonal', [23, 1327], [48, 1287], 13, 527480)
  aim('pavilion', [-36, 1221], [-11, 1247], 7, 589044)
  aim('terrace', [-36, 1263], [-11, 1247], 3, 589044)
  aim('garden', [-12, 1273], [16, 1290], -7)
  aim('garden-stair', [-7, 1263], [8, 1276], -11)
  aim('garden-south', [6, 1320], [10, 1285], -6)
  aim('drive', [43, 1220], [43, 1255], -2)
  aim('brazos-turn', [96, 1255], [58, 1254], 2)
  aim('hotel', [-37, 1326], [37, 1370], 14, 462758)
  aim('hotel-front', [13, 1328], [12, 1371], 8, 462758)
  aim('hotel-corner', [96, 1328], [61, 1360], 13, 462758)
  aim('river-view', [-39, 1426], [6, 1369], 15, 462758)
  aim('deck', [-35, 1398], [22, 1390], 5, 507616)
  aim('west-cesar', [-38, 1327], [-173, 1325], 0)
  aim('east-cesar', [-38, 1327], [95, 1327], 0)
  aim('congress', [-38, 1221], [-38, 1328], -2)
  aim('bridge', [-38, 1288], [-39, 1380], 0)
  return shots
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(firstCameras, 'first', 4360)
