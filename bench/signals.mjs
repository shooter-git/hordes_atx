// ATX_BUILD_DIR=dist node bench/signals.mjs [directory] [Low|Medium]
// The same saved game at different phases from a fixed spot south of Second.
// Red lenses must affect actual pixels while powered. No part of the scene
// should vary with blink phase once the grid is down.
import { runViews } from './congress.mjs'

function intersection() {
  const c = Math.cos(0.306),
    s = Math.sin(0.306)
  const x = -280 * c - 1237 * s,
    z = -280 * s + 1237 * c
  return [
    { id: 'lavaca', x, y: atx.sim.ground(x, z) + 1.63, z, range: 26, yaw: 0.306, pitch: 0.155, fov: 46 },
  ]
}

await runViews(intersection, 'signals', 4397, [
  ['day', 10, 0],
  ['off', 10, 30],
  ['day2', 34, 60],
  ['night', 22, 0],
  ['night-off', 22, 30],
  ['night2', 46, 60],
  ['night3', 46, 90, true],
])
