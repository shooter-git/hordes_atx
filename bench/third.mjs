// ATX_BUILD_DIR=dist node bench/third.mjs [output directory] [Low|Medium]
// Fixed pedestrian viewpoints on the two blocks between Third and Fourth.
import { pathToFileURL } from 'node:url'
import { runViews } from './congress.mjs'

export function thirdCameras() {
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

  aim('portal', [-43, 1080], [14, 1080], 13, 570352)
  aim('atrium', [-29, 1088], [-8, 1078], 14, 570352)
  aim('301-west', [-53, 1114], [24, 1081], 29, 570352, 79)
  aim('301-east', [101, 1112], [41, 1080], 37, 570352, 84)
  aim('ridge', [12, 1112], [40, 1080], 62, 570352, 55)
  aim('clock', [-44, 1000], [-6, 1022], 20, 570352)
  aim('row', [-44, 1042], [-1, 1043], 11, 570352)
  aim('323', [-36, 1034], [-8, 1035], 18, 570352)
  aim('319', [-33, 1049], [-9, 1050], 13, 570352)
  aim('315', [-32, 1061], [-9, 1061], 11, 570352)
  aim('east-lane', [34, 1004], [34, 1061], 2)
  aim('garage', [62, 993], [62, 1034], 19, 570352)
  aim('brazos-garage', [102, 1041], [67, 1040], 17, 570352)
  aim('320', [-32.6, 1002.45], [-65, 1021], 17, 624367)
  aim('arches', [-79, 994.46], [-79, 1022], 12, 624367)
  aim('316', [-30, 1035], [-70, 1035], 9, 624367)
  aim('314', [-35, 1056], [-65, 1055], 7, 624367)
  aim('parking', [-53.5, 1080], [-97, 1080], 0)
  aim('cafe', [-92.7, 1100.45], [-96.35, 1094], 1)
  aim('west-lane', [-107, 1006], [-107, 1099], -1)
  aim('117', [-141, 996.5], [-137, 1030], 9, 548286)
  aim('319-colorado', [-180, 1010], [-135, 1031], 10, 548286)
  aim('303', [-181, 1112], [-134, 1075], 38, 548286, 82)
  aim('canopy', [-171, 1105], [-143, 1084], 13, 548286)
  aim('shoulder', [-181, 1057], [-128, 1075], 61, 548286, 57)
  aim('drive', [-174, 1047], [-135, 1047], 4, 548286)
  aim('patio', [-167, 1076], [-149, 1063], 7, 548286)
  aim('congress', [-37, 1112], [-37, 1003], 1)
  aim('colorado', [-171, 1110], [-171, 1000], 0)
  aim('brazos', [98, 1111], [98, 1002], 0)
  aim('third-east', [-36, 1109], [93, 1109], -2)
  aim('third-west', [-49, 1108], [-168, 1108], -2)
  aim('bench', [-29.45, 1087], [-25.9, 1085.05], -13)
  aim('fourth-east', [-36, 1001], [93, 1002], -2)
  aim('fourth-brazos', [98, 997], [98, 889], 0)
  aim('island', [-69, 1115.07], [-49.72, 1112.77], -8)
  return shots
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(thirdCameras, 'third', 4358)
