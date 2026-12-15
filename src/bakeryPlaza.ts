import { apronRise } from './congressWalk'
import { avenue } from './avenuePlan'
import type { Batch } from './mesh'

// Public seating on the west walk and movable furniture at Pat Crow Plaza.
// Coordinates use the same local frame as the bakery and the Capitol slope.
export function bakeryPlaza(g: Batch, ground: (x: number, z: number) => number) {
  const green = 0x284340,
    dark = 0x243132,
    bright = 0xda382b,
    red = 0xaa2821
  function frame(u: number, v: number, r = 0, offset = apronRise(u, v)) {
    const [x, z] = avenue(u, v),
      y = ground(x, z) + offset
    const angle = -0.306 + r,
      c = Math.cos(angle),
      s = Math.sin(angle)
    function box(
      color: number,
      dx: number,
      h: number,
      dz: number,
      w: number,
      H: number,
      d: number,
      tilt = 0
    ) {
      g.box(color, x + dx * c + dz * s, y + h, z + dz * c - dx * s, w, H, d, angle, tilt)
    }
    const pole = (color: number, h: number, R: number, length: number, n = 10) =>
      g.cyl(color, x, y + h, z, R, length, 0, 0, n)
    return { box, pole }
  }
  // The bench faces the bus stop on W Eleventh. The platform has no roof.
  const seat = frame(-60.52, 253.54)
  for (const dx of [-0.76, 0.76]) {
    seat.box(dark, dx, 0.16, 0.04, 0.092, 0.56, 0.11)
    seat.box(dark, dx, 0.012, 0.04, 0.175, 0.127, 0.4)
    seat.box(dark, dx, 0.405, 0, 0.073, 0.1, 0.53)
    seat.box(green, dx, 0.625, 0.214, 0.066, 0.62, 0.055, 0.135)
    seat.box(green, dx, 0.656, 0, 0.057, 0.045, 0.45)
    seat.box(green, dx, 0.553, -0.196, 0.055, 0.228, 0.05)
  }
  for (let j = 0; j < 6; j++) {
    seat.box(green, 0, 0.467, -0.207 + j * 0.08, 1.94, 0.039, 0.069)
    if (j < 5) seat.box(green, 0, 0.545 + j * 0.078, 0.195 + j * 0.012, 1.94, 0.063, 0.033, 0.135)
  }
  const bin = frame(-62.75, 253.53)
  bin.pole(dark, 0.389, 0.29, 0.922, 16)
  for (const h of [0.09, 0.78, 0.87]) bin.pole(green, h, 0.321, 0.063, 16)
  bin.pole(0x111818, 0.908, 0.247, 0.014, 16)
  const stop = frame(-58.17, 251.42, 0, 0.08)
  stop.pole(0x7d8a87, 1.47, 0.039, 3)
  stop.box(0xe5e5dd, 0, 2.65, 0, 0.422, 0.762, 0.094)
  stop.box(0x165872, 0, 2.8, -0.05, 0.399, 0.415, 0.015)
  stop.box(0xe9ebe1, 0, 2.8, -0.061, 0.26, 0.21, 0.019)
  stop.box(0x165872, 0, 2.815, -0.075, 0.204, 0.095, 0.012)
  for (const i of [-1, 1]) stop.box(0xe9ebe1, i * 0.087, 2.68, -0.062, 0.04, 0.055, 0.01)
  for (let i = 0; i < 4; i++) stop.box(0x416378, 0, 2.537 - 0.061 * i, -0.053, 0.32, 0.023, 0.01)
  // Small diameter bent-steel cycle stands. Align the paired hoops so a
  // bicycle can be parked against either face, clear of the porch posts.
  for (const [u, v] of [
    [-46.98, 316.62],
    [-19.5, 262.7],
  ]) {
    const rack = frame(u, v, Math.PI / 2, 0.053)
    for (const side of [-1, 1]) {
      rack.box(0x525c5d, 0.373 * side, 0.24, 0, 0.044, 0.904, 0.044)
      rack.box(0x778887, 0.335 * side, 0.724, 0, 0.122, 0.054, 0.045)
    }
    rack.box(0x777f80, 0, 0.761, 0, 0.605, 0.043, 0.044)
  }
  for (const [u, v, r] of [
    [-54.8, 322.4, 0.45],
    [-59, 323.9, 1.25],
    [-63.1, 325.69, 0.92],
    [-55.25, 329.04, 1.47],
    [-59.85, 331.41, 0.23],
  ]) {
    const table = frame(u, v)
    table.pole(red, 0.012, 0.319, 0.146)
    table.pole(red, 0.374, 0.06, 0.7, 7)
    table.pole(bright, 0.745, 0.442, 0.046, 18)
    for (const side of [-1, 1]) {
      const theta = r + side * 1.57
      const chair = frame(u + 0.75 * Math.sin(theta), v + 0.75 * Math.cos(theta), theta)
      for (const dx of [-0.193, 0.193]) {
        chair.box(red, dx, 0.19, -0.158, 0.028, 0.511, 0.029, 0.105)
        chair.box(red, dx, 0.39, 0.183, 0.029, 0.921, 0.029, 0.1)
      }
      chair.box(bright, 0, 0.45, 0, 0.43, 0.041, 0.428)
      for (let j = 0; j < 3; j++)
        chair.box(bright, 0, 0.643 + j * 0.083, 0.21 + j * 0.008, 0.427, 0.068, 0.03, 0.1)
    }
  }
}
