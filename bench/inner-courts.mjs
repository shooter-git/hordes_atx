// ATX_BUILD_DIR=dist node bench/inner-courts.mjs [output directory] [Low|Medium]
// Street and court shots use player eye height. Elevated detail views
// are pinned in world space so roof changes do not move the camera.
import { pathToFileURL } from 'node:url'
import { runViews } from './congress.mjs'

export function courtCameras() {
  const { sim } = atx
  const c = Math.cos(0.306),
    s = Math.sin(0.306)
  const point = (u, v) => [c * u - s * v, s * u + c * v]
  const shots = []
  function frame(id, u, v, elevation, U, V, height, fov) {
    const [x, z] = point(u, v)
    const [a, b] = point(U, V)
    if (elevation == null && (sim.blocked(x, z, 0.34) || sim.wet(x, z)))
      throw Error('Blocked street camera ' + id)
    const y = elevation ?? sim.ground(x, z) + 1.62
    const range = Math.hypot(a - x, b - z)
    if (!(range > 0 && Number.isFinite(y))) throw Error('Invalid court view ' + id)
    shots.push({
      id,
      x,
      y,
      z,
      yaw: Math.atan2(a - x, z - b),
      pitch: Math.atan2(height - y, range),
      fov,
      range,
    })
  }
  frame('posada-seventh', -582, 671, null, -537, 684, 21.2, 60)
  frame('posada-portal', -538, 674, null, -538.1, 683, 21.85, 78)
  frame('posada-east', -493, 701, null, -509, 700, 20.1, 72)
  frame('posada-west', -574, 721, null, -566, 700, 20.2, 69)
  frame('posada-court-north', -545, 721, null, -538, 700, 20.4, 69)
  frame('posada-court-south', -532, 704, null, -539, 724, 19.4, 71)
  frame('posada-roof', -524, 752, 51, -538, 704, 22, 62)
  frame('posada-court-plan', -538, 716, 49, -538, 713, 17, 60)
  frame('seven-seventh', -663, 674, null, -689, 686, 22.4, 69)
  frame('seven-portal', -670, 674, null, -671, 687, 20.42, 59)
  frame('seven-rio', -711, 718, null, -697, 699, 23.5, 74)
  frame('seven-corner', -631, 676, null, -650, 686, 25, 70)
  frame('seven-alley', -661, 723, null, -675, 718, 21.2, 78)
  frame('seven-diagonal', -619, 768, 57, -675, 701, 55, 65)
  frame('seven-pool', -644, 724, 43, -657, 713, 36, 69)
  frame('seven-terrace', -651, 716, 37.6, -674, 709, 43, 74)
  frame('seven-crown', -638, 731, 112, -672, 701, 90, 57)
  frame('seven-roof', -675, 707, 135, -673, 701, 92, 59)
  return shots
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(courtCameras, 'inner-courts', 4382, [['day', 14]])
