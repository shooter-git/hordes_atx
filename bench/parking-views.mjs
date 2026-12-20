// ATX_BUILD_DIR=dist node bench/parking-views.mjs [output directory] [Low|Medium]
import { runViews } from './congress.mjs'
function cameras() {
  const { sim } = atx
  const shots = []
  function frame(id, label, u, v, H, U, V, target = 0, fov = 78) {
    const p = sim.parking.active.find((s) => s.id === id)
    const point = (u, v) => [p.x + u * p.dz + p.dx * v, p.z - u * p.dx + p.dz * v]
    const [x, z] = point(u ?? p.gate, v)
    const [a, b] = point(U ?? p.gate, V)
    const y = H === null ? sim.ground(x, z) + 1.62 : p.base + H + 1.62
    const range = Math.hypot(a - x, b - z)
    const height = target === null ? sim.ground(a, b) + 1.19 : p.base + target + 1.27
    shots.push({
      id: id + '-' + label,
      x,
      y,
      z,
      yaw: Math.atan2(a - x, z - b),
      pitch: Math.atan2(height - y, range),
      fov,
      range,
    })
  }
  for (const id of ['503676', '735287', '734506', '548904', '216451', '626468', '593735']) {
    frame(id, 'drive', null, -6.9, null, null, 1, null)
    frame(id, 'gate', null, 2.35, id === '503676' ? 1.25 : id === '216451' ? 1.75 : 0, 0, 19)
    frame(id, 'exit', null, 8.54, 0, null, -2, null)
  }
  const b = sim.parking.active.find((s) => s.id === '735287')
  frame(b.id, 'ramp', 2.6 - b.width / 2, 3, 0, 2.6 - b.width / 2, b.length - 5, b.rise)
  frame(b.id, 'upper', 0, 7, 3 * b.rise, 0, b.length - 2, 3 * b.rise)
  frame('548904', 'level14', 0, 37, 13 * 3.08, 0, 63, 13 * 3.08)
  return shots
}
await runViews(cameras, 'parking', 4396, [['day', 14]])
