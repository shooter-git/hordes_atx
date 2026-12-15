// ATX_BUILD_DIR=dist node bench/fifth.mjs [output directory] [Low|Medium]
// Fixed pedestrian viewpoints on the two blocks between Fifth and Sixth.
import { pathToFileURL } from 'node:url'
import { runViews } from './congress.mjs'

export function fifthCameras() {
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

  aim('scarbrough', [-25, 778], [-68, 801], 21, 569132)
  aim('arcade', [-39, 813], [-60, 800], 8, 569132)
  aim('cornice', [-87, 776], [-83, 799], 31, 569132, 82)
  aim('row', [-23, 847], [-59, 855], 7, 569132)
  aim('pharmacy', [-42, 894], [-64, 871], 8, 569132)
  aim('west-walk', [-47, 877], [-51, 797], 3)
  aim('bank', [-178, 777], [-145, 810], 14, 699591)
  aim('buttrey', [-119, 776], [-119, 810], 17, 699591)
  aim('garage', [-180, 849], [-148, 849], 25, 699591, 82)
  aim('brick', [-174, 894], [-143, 875], 7, 699591)
  aim('rooftop', [-109, 900], [-118, 868], 8, 699591)
  aim('west-alley', [-106, 888], [-107, 789], 1)
  aim('fins', [-48, 773], [-5, 811], 36, 505100, 82)
  aim('entrance', [-31, 816], [-9, 819], 9, 505100)
  aim('east-walk', [-22, 846], [-22, 796], 2)
  aim('atrium', [-43, 896], [-8, 862], 14, 505100)
  aim('soffit', [-26, 862], [-4, 859], 7, 505100)
  aim('east-alley', [33, 893], [34, 789], 0)
  aim('lofts', [109, 777], [77, 808], 16, 503010)
  aim('balconies', [105, 821], [81, 815], 27, 503010, 82)
  aim('deck', [69, 901], [57, 869], 27, 503010, 82)
  aim('fifth-west', [-44, 892], [-169, 892], -3)
  aim('fifth-east', [-34, 892], [98, 892], -3)
  aim('brazos', [98, 887], [98, 784], 0)
  aim('colorado', [-170, 787], [-170, 893], -3)
  aim('congress', [-36, 889], [-36, 760], 2)
  aim('seats', [-50, 815], [-47.14, 820.5], -8)
  aim('patio', [-20.6, 814], [-23.65, 806.4], -4)
  aim('blades', [88.6, 789.1], [83.99, 793.98], 15, undefined, 54)
  aim('stands', [-92, 791.8], [-87.18, 790.17], -8)
  return shots
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(fifthCameras, 'fifth', 4321)
