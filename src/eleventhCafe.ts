import type { Batch, V } from './mesh'
import type { Ground } from './lavacaDetails'
import { avenue } from './avenuePlan'

// Outdoor seating below the fixed window on West Eleventh. Estimate
// the loop backs and splayed legs from the diner's own exterior photo.
// https://phoebesdiner.com/downtown-austin-tx
const enamel = 0xebe9df,
  cool = 0xc1c6c5,
  rim = 0xf8f6ec,
  foot = 0x525758
export function eleventhCafe(g: Batch, ground: Ground) {
  const world = (x: number, z: number) => avenue(-430.35 + x, 225.8 + z)
  const floor = (x: number, z: number) => ground(...world(x, z)) + 0.054
  const at = (x: number, y: number, z: number): V => {
    const [X, Z] = world(x, z)
    return [X, y, Z]
  }
  function wire(a: V, b: V, r = 0.009, c = enamel) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2]
    const h = Math.hypot(dx, dy, dz)
    g.cyl(
      c,
      a[0] + dx / 2,
      a[1] + dy / 2,
      a[2] + dz / 2,
      r,
      h,
      Math.atan2(dz, dy),
      -Math.atan2(dx, Math.hypot(dy, dz)),
      4
    )
  }
  // Round the top over a thin darker flange. Each of four adjustable
  // feet follows the sloped paving, keeping the disk itself level.
  const h = floor(0, 0)
  g.cyl(enamel, ...at(0, h + 0.742, 0), 0.365, 0.027, 0, 0, 24)
  g.cyl(cool, ...at(0, h + 0.722, 0), 0.355, 0.014, 0, 0, 20)
  g.cyl(enamel, ...at(0, h + 0.401, 0), 0.035, 0.658, 0, 0, 10)
  g.cyl(cool, ...at(0, h + 0.704, 0), 0.127, 0.032, 0, 0, 12)
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const x = 0.174 * a,
        z = 0.174 * b,
        y = floor(x, z)
      g.cyl(foot, ...at(x, y + 0.009, z), 0.022, 0.026, 0, 0, 6)
      wire(at(0, h + 0.085, 0), at(x, y + 0.024, z), 0.022, cool)
    }
  for (const s of [-1, 1]) {
    const center = 0.63 * s,
      seat = floor(center, 0) + 0.456
    const local = (x: number, y: number, z: number) => at(center + s * x, seat + y, z)
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const x = center + s * a * 0.192,
          z = 0.181 * b,
          y = floor(x, z)
        g.cyl(foot, ...at(x, y + 0.011, z), 0.015, 0.029, 0, 0, 5)
        wire(at(x, y + 0.023, z), local(0.142 * a, -0.008, 0.13 * b), 0.012)
      }
    // Two closed loops share their section vertices at every bend.
    const hoop = (back: boolean, i: number, j: number) => {
      const theta = (i * Math.PI) / 8,
        radius = back ? 0.012 : 0.014
      const depth = Math.cos((j * Math.PI) / 2) * radius,
        r = Math.sin((j * Math.PI) / 2) * radius
      const z = (0.204 + r) * Math.sin(theta),
        x = (0.204 + r) * Math.cos(theta)
      return back
        ? local(0.227 + 0.042 * Math.cos(theta) + depth, 0.178 + (0.195 + r) * Math.cos(theta), z)
        : local(x, depth, z)
    }
    for (const back of [false, true])
      for (let i = 0; i < 16; i++)
        for (let j = 0; j < 4; j++) {
          g.quad(
            hoop(back, i, j),
            hoop(back, i + 1, j),
            hoop(back, i + 1, j + 1),
            hoop(back, i, j + 1),
            j === 1 ? rim : enamel
          )
        }
    for (let i = -3; i <= 3; i++) {
      const z = i * 0.047,
        length = Math.sqrt(0.201 ** 2 - z * z)
      wire(local(-length, 0, z), local(length, 0, z), 0.0068)
    }
    for (const a of [-1, 1]) {
      wire(local(-0.143, -0.009, a * 0.131), local(0.143, -0.009, a * 0.131), 0.009, cool)
      wire(local(0.141, -0.01, a * 0.132), local(0.213, 0.089, a * 0.181), 0.01)
    }
    for (let i = -2; i <= 2; i++) {
      const z = i * 0.065,
        c = Math.sqrt(1 - (z / 0.204) ** 2)
      wire(
        local(0.227 - 0.042 * c, 0.178 - 0.194 * c, z),
        local(0.227 + 0.042 * c, 0.178 + 0.194 * c, z),
        0.0068
      )
    }
  }
}
