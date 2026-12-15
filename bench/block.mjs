// ATX_BUILD_DIR=dist node bench/block.mjs [output directory] [Low|Medium]
// Complement the Congress storefront views with lanes, slopes and rear returns.
import { pathToFileURL } from 'node:url'
import { runViews } from './congress.mjs'

export function blockCameras() {
  const sim = atx.sim,
    c = Math.cos(0.306),
    s = Math.sin(0.306)
  // Avenue coordinates in metres east and south. Keep these survey anchors
  // independent of road widths so each build frames the same part of the curb.
  const point = ([u, v]) => [c * u - s * v, s * u + c * v]
  const shots = []
  function aim(id, from, to, pitch, building) {
    const [x, z] = point(from),
      [tx, tz] = point(to),
      range = Math.hypot(tx - x, tz - z),
      yaw = Math.atan2(tx - x, z - tz)
    const profile = {}
    if (building) {
      const ring = sim.world.buildings.find((b) => String(b.id) === String(building)).p
      function inside(px, pz) {
        let found = false
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
          const [a, b] = ring[i],
            [d, e] = ring[j]
          if (b > pz !== e > pz && px < a + ((d - a) * (pz - b)) / (e - b)) found = !found
        }
        return found
      }
      if (inside(x, z) || !inside(tx, tz)) throw new Error('Invalid rear target ' + id)
      profile.building = building
    } else {
      // Walking elevations along the sight line, plus the cross section
      // eight metres ahead, left to right at 2 m spacing.
      function ground(forward, right = 0) {
        const u = forward / range,
          v = right / range
        return sim.ground(x + (tx - x) * u - (tz - z) * v, z + (tz - z) * u + (tx - x) * v)
      }
      profile.along = [0, range / 2, range].map((d) => ground(d))
      profile.across = [-6, -4, -2, 0, 2, 4, 6].map((d) => ground(8, d))
      if (![...profile.along, ...profile.across].every(Number.isFinite))
        throw new Error('Non-finite street elevation ' + id)
    }
    shots.push({
      id,
      x,
      y: sim.ground(x, z) + 1.62,
      z,
      yaw,
      range,
      pitch: (pitch * Math.PI) / 180,
      fov: 70,
      ...profile,
    })
  }
  // One-way approaches and both directions past the Capitol gate.
  aim('ninth-downhill', [-82, 459], [-27, 459], -6)
  aim('tenth-downhill', [40, 348], [-42, 348], -5)
  aim('eleventh-eastbound', [-79, 242.5], [-19, 242.5], -6)
  aim('eleventh-westbound', [16, 236.5], [-51, 236.5], -5)
  // Tight enough to see racks, lights, posts and uneven corner landings.
  aim('northbound-cycle', [-25.6, 399], [-25.6, 345], -4)
  aim('tenth-curb', [-49.5, 336], [-49.7, 359], -7)
  // The service lanes are narrow. Stay clear of party walls and use the
  // opening on the north side of 1005 for the northeast return.
  aim('bakery-rear', [-112, 288], [-82, 312], 5, 593966)
  aim('ninth-west-rear', [-103, 410], [-87, 428], 9, 548575)
  aim('ninth-east-rear', [35.8, 355], [30, 385], 14, 505265)
  aim('tower-rear', [51, 293], [30, 298], 14, 734453)
  aim('opera-gallery', [39, 467], [49, 441], 12, 622577)
  aim('garage-screen', [77, 468], [75, 443], 13, 622577)
  aim('studio', [75, 341], [68, 370], 16, 720433)
  aim('greer', [59, 228], [63, 273], 20, 613025)
  aim('plaza', [-50, 334], [-60, 320], 1)
  aim('stop-506', [-53, 249], [-62, 254], -6)
  aim('colorado', [-128, 464], [-131, 439], 20, 698845)
  aim('east-return', [90, 351], [69, 326], 12, 626468)
  aim('lavaca-lawn', [-169, 290], [-218, 294], 8, 465443)
  aim('lavaca-row', [-279, 282], [-258, 269], 9, 466471)
  const local = (x, z) => [c * x + s * z, c * z - s * x]
  for (const [name, x, z, angle, tilt] of [
    ['downtown-bench', -335.02, 470.86, -0.6951, -11],
    ['capitol-seating', -49.55, 73.4, -0.5236, -10],
    ['campus-light', -181.6, -861, Math.PI, 3],
    ['bike-stand', -735.21, 715.86, -1.2638, -13],
    ['wood-bench', -759.13, 757.21, -1.8151, -13],
  ])
    aim(name, local(x, z), local(x + 6 * Math.sin(angle), z - 6 * Math.cos(angle)), tilt)
  return [...shots.slice(18), ...shots.slice(0, 18)]
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(blockCameras, 'block', 4314)
