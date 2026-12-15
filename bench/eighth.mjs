// ATX_BUILD_DIR=dist node bench/eighth.mjs [output directory] [Low|Medium]
// Fixed pedestrian viewpoints on the four blocks around Eighth and Congress.
import { pathToFileURL } from 'node:url'
import { runViews } from './congress.mjs'

export function eighthCameras() {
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

  // Facing east is a view against traffic. Both halves carry westbound traffic.
  aim('eighth-east', [-83, 568], [46, 568.8], -4)
  aim('eighth-west', [45, 568.8], [-83, 568], -4)
  aim('congress-north', [-33.5, 610], [-32.5, 495], -2)
  aim('congress-south', [-35.5, 510], [-36.8, 646], -3)

  // Avenue storefronts and the taller 823 office above them.
  aim('portal', [-32, 505], [-56, 514], 12, 733229)
  aim('bus-stop', [-10, 565], [-3.8, 559], 0)
  aim('stop-5937', [-17, 567], [-11.44, 560.6], 1)
  aim('stop-6314', [-140, 674.3], [-146, 682.25], -1)
  aim('seventh-curb', [-127, 675], [-148, 682], -4)
  aim('facade-811', [-37, 519], [-13, 516], 12, 655370)
  aim('address-823', [-31, 490], [-14, 491], 18, 655370)
  aim('blade-823', [-24.1, 481], [-15, 494.4], 27, 655370)
  aim('arch-816', [-42, 514], [-57, 514], 14, 733229)
  aim('northwest', [-32, 561], [-57, 547], 10, 733229)
  aim('northeast', [-42, 550], [-15, 534], 10, 655370)
  aim('office-823', [-41, 500], [-14, 496], 29, 655370, 80)
  aim('west-shops', [-27, 581], [-58, 600], 8, 697547)
  aim('paramount', [-41, 598], [-14, 617], 14, 651841)

  // Outer corners and the Seventh Street tower crown from the south sidewalk.
  aim('municipal', [-168, 572], [-135, 546], 13, 733229)
  aim('norwood', [-126, 684], [-123, 654], 31, 588848, 80)
  aim('brazos-north', [105, 573], [78, 545], 18, 508060)
  aim('brazos-south', [105, 563], [75, 589], 23, 613259, 76)

  // Narrow service lanes and curbside details at the southwest corner.
  aim('north-passage', [-104.6, 524], [-103.1, 467], -1)
  aim('west-alley', [-105.3, 559], [-105.7, 644], -3)
  aim('east-alley', [34.8, 575], [35.2, 505], -3)
  aim('street-blades', [-45.2, 572.4], [-49.79, 577], 14)
  aim('corner-bin', [-51, 584], [-48.67, 579.9], -10)
  return shots
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(eighthCameras, 'eighth', 4318)
