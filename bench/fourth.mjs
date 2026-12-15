// ATX_BUILD_DIR=dist node bench/fourth.mjs [output directory] [Low|Medium]
// Fixed pedestrian viewpoints on the two blocks between Fourth and Fifth.
import { pathToFileURL } from 'node:url'
import { runViews } from './congress.mjs'

export function fourthCameras() {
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

  aim('frost', [-43, 1011], [17, 960], 34, 593735, 79)
  aim('frost-north', [-48, 884], [16, 959], 29, 593735, 79)
  aim('crown', [-32, 1143], [18, 961], 35, 593735, 35)
  aim('arcade', [-37, 955], [-8, 961], 14, 593735)
  aim('arcade-walk', [-22, 981], [-16, 943], 5)
  aim('frost-south', [5, 1009], [4, 979], 17, 593735)
  aim('frost-brazos', [103, 1004], [63, 966], 30, 593735)
  aim('covered', [34, 998], [34, 920], 0)
  aim('passage', [34, 910], [34, 994], 1)
  aim('museum', [-30, 890], [-8, 912], 8, 593735)
  aim('phillips', [40, 887], [51, 917], 11, 593735)
  aim('heierman', [66, 887], [66, 917], 11, 593735)
  aim('east-corner', [102, 887], [78, 917], 8, 593735)
  aim('five-shops', [-27, 928], [-62, 932], 9, 610792)
  aim('service', [-33, 900], [-67, 912], 8, 610792)
  aim('gables', [-33, 924], [-64, 924], 11, 610792)
  aim('middle', [-38, 941], [-68, 939], 8, 610792)
  aim('telephone', [-39, 951], [-65, 950], 9, 610792)
  aim('brick-shop', [-42, 962], [-69, 957], 6, 610792)
  aim('lot', [-47, 974], [-135, 971], 15, 554736)
  aim('colorado405', [-183, 1005], [-130, 972], 33, 554736, 81)
  aim('terrace', [-175.5, 972.7], [-129, 972.7], 66, 554736, 52)
  aim('colorado415', [-177, 889], [-131, 926], 44, 'osm-328631279', 84)
  aim('west-fifth', [-136, 885], [-136, 935], 15, 'osm-328631279')
  aim('west-alley', [-106, 894], [-106, 992], -1)
  aim('congress', [-37, 997], [-37, 889], 1)
  aim('colorado', [-171, 895], [-171, 997], -3)
  aim('brazos', [98, 997], [98, 889], 0)
  aim('fourth-east', [-36, 1001], [93, 1002], -2)
  aim('fourth-west', [-49, 1000], [-168, 1001], -2)
  aim('west-seat', [-46.46, 913.8], [-48.36, 909.12], -10)
  aim('kiosk', [-66, 995.9], [-74, 992.98], -6)
  aim('wayfinding', [-44, 981], [-49, 975], 1)
  aim('underpass', [34.4, 981], [34.35, 940], 4)
  return shots
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(fourthCameras, 'fourth', 4325)
