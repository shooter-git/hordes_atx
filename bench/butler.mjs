// The lower trail uses a prior height to select the footbridge under Congress.
import { runViews } from './congress.mjs'

function butlerCameras() {
  const c = Math.cos(0.306),
    s = Math.sin(0.306)
  const world = ([u, v]) => [u * c - v * s, u * s + v * c]
  return [
    ['apron', [-10.4, 1430.6], [-28.5, 1429], -6],
    ['approach', [-75.54, 1412.68], [-58, 1424], -7],
    ['overlook', [-18, 1434], [-38, 1432], 0],
    ['lamps', [-34, 1429.5], [-54, 1428.2], -7],
    ['lake', [-36, 1451], [-32, 1428], 9, 1.7],
    ['junction', [-106.31, 1394.3], [-114, 1387], -1],
    ['hairpin', [-145.67, 1378.4], [-136, 1376], -6],
    ['lip', [-57, 1359], [-47, 1362], -10],
  ].map(([id, q, p, pitch, h]) => {
    const [x, z] = world(q),
      [a, b] = world(p)
    const y = h ?? atx.sim.ground(x, z, 3.38) + 1.62
    return {
      id,
      x,
      z,
      y,
      yaw: Math.atan2(a - x, z - b),
      pitch: (pitch * Math.PI) / 180,
      range: Math.hypot(x - a, z - b),
      fov: 70,
    }
  })
}
await runViews(butlerCameras, 'butler', 4371)
