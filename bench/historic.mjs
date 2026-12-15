// ATX_BUILD_DIR=dist node bench/historic.mjs [output directory] [Low|Medium]
// Fixed pedestrian viewpoints on the two blocks between Seventh and Sixth.
import { pathToFileURL } from 'node:url'
import { runViews } from './congress.mjs'

export function historicCameras() {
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

  // Hotel and annex from each street, then from the pedestrian line.
  aim('sixth-corner', [105, 789], [79, 764], 16, 548940)
  aim('sixth-portico', [65, 793], [64, 767], 24, 548940, 82)
  aim('brazos-portico', [107, 741], [82, 744], 25, 548940, 82)
  aim('hotel-walk', [91.6, 758], [91.6, 713], 4)
  aim('hotel-steps', [76, 776.5], [62, 770], 7, 548940)
  aim('annex', [44, 664], [48, 704], 31, 548940, 82)
  aim('annex-east', [101, 674], [66, 700], 18, 548940)
  aim('service', [34, 672], [35, 775], -3)
  aim('store-row', [4, 790], [6, 759], 14, 569077)
  aim('clock', [-36, 784], [-10, 760], 14, 569077)
  aim('sampson', [-53, 671], [-69, 691], 9, 633923)
  aim('hall-west', [-179, 751], [-149, 750], 20, 528638, 79)
  aim('hall-south', [-149, 791], [-150, 762], 17, 528638)
  aim('hall-entry', [-168, 763], [-152, 753], 9, 528638)
  aim('colorado-hotel', [-180, 666], [-141, 705], 24, 594752)
  aim('colorado-base', [-169, 708], [-147, 695], 10, 594752)
  aim('boarding', [-143, 676], [-148, 683], 1)
  aim('sixth-west', [-68, 783], [-155, 783], -2)
  aim('sixth-east', [-40, 784], [86, 784], -3)
  aim('seventh-east', [-10, 675], [97, 675], -4)
  aim('brazos', [98, 779], [99, 682], -2)
  aim('colorado', [-169, 681], [-169, 776], -5)
  aim('congress', [-36, 777], [-36, 662], 1)
  return shots
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(historicCameras, 'historic', 4320)
