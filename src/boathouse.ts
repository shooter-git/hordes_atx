import type { Batch, V } from './mesh'

// On the lakeside the lower rowing bays are exposed. The upper meeting
// level opens to the uphill approach and the long southwest terrace.
export function boathouse(g: Batch, light: Batch, near: boolean) {
  const angle = 0.7755,
    c = Math.cos(angle),
    s = Math.sin(angle)
  const at = (u: number, y: number, v: number): V => [-185.97 + c * u - s * v, y, 1561.36 + s * u + c * v]
  const box = (col: number, u: number, y: number, v: number, w: number, h: number, d: number, to = g) =>
    to.box(col, ...at(u, y, v), w, h, d, -angle)
  const metal = 0x424c4d,
    cedar = 0x986342,
    concrete = 0xb9af9a
  const ridge = (v: number) =>
    v < -15.3 ? 11.19 - 0.235 * (v + 15.3) : 13.75 + 0.079 * v - 0.00575 * v * v
  const roof = (u: number, U: number, v: number, V: number, n: number) => {
    for (let j = 0; j < n; j++) {
      const a = v + ((V - v) * j) / n,
        b = v + ((V - v) * (j + 1)) / n
      const p = (x: number, z: number, h = 0) => at(x, ridge(z) + h, z)
      g.quad(p(u, a), p(U, a), p(U, b), p(u, b), j % 2 ? 0x9b9e99 : 0x929792)
      g.quad(p(u, a, -0.23), p(U, a, -0.23), p(U, b, -0.23), p(u, b, -0.23), 0xb37d53)
      for (const x of [u, U]) g.quad(p(x, a), p(x, b), p(x, b, -0.23), p(x, a, -0.23), metal)
      if (near)
        for (let x = u + 0.32; x < U; x += 0.64)
          g.quad(p(x, a, 0.015), p(x, b, 0.015), p(x + 0.029, b, 0.015), p(x + 0.029, a, 0.015), 0xb9bcb5)
    }
    for (const z of [v, V]) box(metal, (u + U) / 2, ridge(z) - 0.125, z, U - u + 0.09, 0.25, 0.105)
  }
  roof(-0.42, 32.39, -15.3, 0, near ? 13 : 5)
  roof(-0.42, 32.39, -17.1, -15.3, 2)
  roof(17.59, 26.2, -22.67, -17.1, 2)
  box(concrete, 16, 3.7, -8.05, 32, 6.8, 16.1)
  box(0x424644, 16, 7.11, -8.04, 32.15, 0.39, 16.26)
  box(0x677779, 21.9, 9.14, -19, 8, 4.04, 6.68)
  // A recessed upper glass wall leaves the eaves and balcony clear.
  box(0x517279, 16, 9.12, -9.76, 31.9, 3.82, 12.45)
  box(0x3c5052, 16, 11.16, -7.85, 31.8, 0.72, 8.48)
  for (const x of [0.04, 31.96]) {
    for (let i = 0; i < 7; i++) {
      const a = -15.98 + 1.77 * i,
        b = a + 1.77
      g.quad(
        at(x, 7.26, a),
        at(x, 7.26, b),
        at(x, ridge(b) - 0.17, b),
        at(x, ridge(a) - 0.17, a),
        i % 2 ? 0x637c81 : 0x536b70
      )
      box(metal, x, 9.25, a, 0.12, 4.12, 0.108)
    }
  }
  box(0x805737, 16, 7.31, -1.83, 32.03, 0.13, 3.72)
  for (let i = 0; i < 8; i++) {
    const x = 2 + 4 * i
    box(0x464944, x, 4.32, 0.016, 3.62, 4.83, 0.084)
    box(i === 6 ? 0x59635e : 0x7d8882, x, 4.32, 0.067, 3.34, 4.52, 0.045)
    box(0x344747, x, 5.86, 0.098, 3.24, 0.46, 0.044)
    box(0x36565b, x, 9.95, -3.46, 3.97, 5.19, 0.092)
    box(0x55727a, x, 10.53, -3.389, 3.87, 1.91, 0.04)
    box(cedar, x, 11.08, -0.39, 0.167, 4.55, 0.193)
    box(metal, x, 8.96, -0.39, 0.208, 3.21, 0.212)
    if (!near) continue
    box(0xffdda4, x, 6.77, 0.156, 0.93, 0.068, 0.109, light)
    for (let k = 0; k < 16; k++) box(0x606c68, x, 2.21 + k * 0.265, 0.104, 3.34, 0.019, 0.024)
    for (let k = 0; k < 4; k++) {
      box(metal, x - 1.93 + k, 10, -3.33, 0.065, 5.29, 0.112)
      box(0x314247, x - 1.23 + k * 0.81, 5.86, 0.133, 0.046, 0.48, 0.052)
      box(0x836045, x - 1.77 + k, 12.84, -1.9, 0.109, 0.154, 3.83)
    }
    for (const y of [7.47, 8.23, 10.02, 12.39]) box(metal, x, y, -3.33, 4, 0.091, 0.092)
    box(0xc39764, x, 12.43, -3.12, 3.7, 0.073, 0.083, light)
  }
  for (const z of [-0.045, -0.19]) box(0x665040, 16, 8.44, z, 32.12, 0.094, 0.094)
  for (let i = 0; i <= 20; i++) box(metal, i * 1.6, 7.91, -0.1, 0.061, 1.04, 0.065)
  if (near) {
    for (let i = 0; i < 6; i++) box(0x7b7770, 16, 7.51 + i * 0.145, -0.1, 32, 0.017, 0.024)
    for (let j = 0; j < 18; j++) box(0xae8766, 16, 7.38, -0.12 - 0.194 * j, 31.98, 0.021, 0.173)
    for (let j = 0; j <= 16; j++) box(0xc5b399, j * 2, 9.19, -16.06, 0.18, 3.98, 0.21)
    for (let j = 0; j < 8; j++) box(metal, 18.4 + j, 9.01, -22.37, 0.068, 3.59, 0.06)
  }
}
