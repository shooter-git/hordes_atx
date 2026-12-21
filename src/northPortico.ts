import type { Batch, V } from './mesh'
import { datum, northAxis } from './capitolPlan'
const stone = 0xc28f78,
  light = 0xdca98b,
  shade = 0x805847,
  glass = 0x303536
// Two decks. Columns support the upper deck, with three independent
// vaulted openings through the base. All heights use the lake datum.
export function northPortico(g: Batch, near: boolean) {
  const pt = (u: number, y: number, d: number): V => [northAxis + u, y - datum, -d]
  const box = (c: number, x: number, y: number, d: number, w: number, h: number, r: number, a = 0) =>
    g.box(c, ...pt(x, y, d), w, h, r, 0, 0, a)
  const disk = (c: number, x: number, y: number, d: number, r: number) =>
    g.cyl(c, ...pt(x, y, d), r, 0.133, Math.PI / 2, 0, near ? 24 : 12)
  // Over the coarse terrain, join the three passages to the measured
  // toe of the steps. Sampled at the west, middle and east paving lines.
  const apron = (i: number, j: number): V => {
    const t = j / 6,
      u = i * 1.012
    const base = 36.902 + 0.066 * Math.max(0, -i / 9) + 0.009 * Math.max(0, i / 9)
    return pt(u, base + (37.15 - base) * t - 0.119 * t * (1 - t) + 0.026, 57 - 4.64 * t)
  }
  for (let i = -9; i < 9; i++)
    for (let j = 0; j < 6; j++)
      g.quad(
        apron(i, j),
        apron(i + 1, j),
        apron(i + 1, j + 1),
        apron(i, j + 1),
        (i + j) % 2 ? 0xbcb4a6 : 0xb8b0a2
      )
  for (const sign of [-1, 1]) {
    const a = apron(9 * sign, 0),
      b = apron(9 * sign, 6)
    g.quad(a, b, [b[0], -0.76, b[2]], [a[0], -0.76, a[2]], shade)
  }
  box(stone, 0, 36.01, 48.3, 18.2, 3.94, 4.75)
  box(shade, 0, 46.52, 45.91, 20.38, 18.7, 0.934)
  for (let j = 0; j < 5; j++) {
    const y = 37.15 + 0.166 * (j + 1)
    box(j % 2 ? 0xa99b8c : 0xc1b3a4, 0, (35 + y) / 2, 52.189 - 0.342 * j, 18.2, y - 35, 0.347)
  }
  for (const sign of [-1, 1]) {
    const x = sign * 8.86
    box(stone, x, 36.99, 51.14, 0.54, 3.27, 2.51)
    box(light, x, 38.65, 51.14, 0.64, 0.13, 2.72, 0.0)
  }
  for (const u of [-7.77, -2.59, 2.59, 7.77]) {
    box(stone, u, 41.21, 50.22, 2.07, 6.54, 1.71)
    if (near)
      for (let j = 0; j < 10; j++)
        box(j % 2 ? stone : 0xb7826d, u, 38.293 + 0.571 * j, 50.37, 2.126, 0.539, 1.73)
    box(light, u, 41.46, 50.38, 2.28, 0.27, 1.93)
    box(stone, u, 46.08, 50.12, 1.61, 1.56, 1.61)
    g.cyl(light, ...pt(u, 51.66, 50.12), 0.569, 10.19, 0, 0, near ? 20 : 10)
    if (near)
      for (const [y, r, h] of [
        [46.74, 0.85, 0.185],
        [46.94, 0.68, 0.21],
        [49.41, 0.632, 0.164],
        [56.12, 0.652, 0.167],
        [56.44, 0.821, 0.479],
      ])
        g.cyl(light, ...pt(u, y, 50.12), r, h, 0, 0, 16)
    box(light, u, 56.84, 50.12, 1.87, 0.37, 1.9)
  }
  for (const u of [-5.18, 0, 5.18]) {
    const point = (i: number, r: number, d: number) =>
      pt(u + r * Math.cos((i * Math.PI) / 16), 41.38 + r * Math.sin((i * Math.PI) / 16), d)
    for (let j = 0; j < 16; j++) {
      const a = point(j, 1.54, 51.141),
        b = point(j + 1, 1.54, 51.141)
      g.quad(a, b, point(j + 1, 1.54, 49.4), point(j, 1.54, 49.4), shade)
      g.quad(a, b, [b[0], 44.49 - datum, b[2]], [a[0], 44.49 - datum, a[2]], stone)
      if (near)
        g.quad(
          point(j, 1.54, 51.212),
          point(j + 1, 1.54, 51.212),
          point(j + 1, 2.09, 51.212),
          point(j, 2.09, 51.212),
          j % 2 ? light : 0xc69681
        )
    }
    box(0x653b29, u, 40.65, 46.5, 3.44, 5.29, 0.3)
    for (const s of [-1, 1]) {
      box(glass, u + s * 0.799, 41.22, 46.69, 1.334, 2.74, 0.114)
      box(stone, u + s * 0.24, 39.56, 46.77, 0.075, 0.63, 0.102)
    }
    box(light, u, 43.23, 51.22, 0.426, 0.793, 0.287)
  }
  // Recessed paired sashes across all seven bays.
  box(stone, 0, 55.29, 45.86, 20.11, 20.24, 1.07)
  for (let j = -3; j <= 3; j++) {
    const u = j * 5.18
    if (Math.abs(j) > 1) {
      for (const s of [-1, 1]) {
        const x = u + s * 1.016
        box(shade, x, 40.64, 46.57, 1.828, 3.52, 0.219)
        box(glass, x, 40.64, 46.73, 1.48, 3.19, 0.139)
        if (near) box(0x8a6651, x, 40.96, 46.85, 1.56, 0.13, 0.164)
      }
      box(light, u, 43.64, 46.71, 5.21, 0.537, 0.88)
    }
    for (const mid of [47.81, 53.32, 60.36]) {
      box(shade, u, mid, 46.56, 4.21, 4.83, 0.42)
      for (const s of [-1, 1]) {
        const x = u + s * 0.927
        box(glass, x, mid, 46.803, 1.566, 3.86, 0.15)
        if (near) {
          box(0x82634c, x, mid + 0.63, 46.94, 1.61, 0.125, 0.12)
          box(0x82634c, x, mid, 46.94, 0.076, 3.89, 0.134)
          box(0x434144, x, mid + 1.29, 46.886, 1.452, 1.13, 0.025)
        }
      }
      box(light, u, mid - 2.19, 46.78, 4.32, 0.324, 0.8)
    }
    for (const s of [-1, 1]) {
      const x = u + s * 2.53
      box(stone, x, 50.54, 46.68, 0.995, 12.84, 0.731)
      box(light, x, 56.8, 46.82, 1.21, 0.53, 0.96)
      box(light, x, 44.66, 46.84, 1.21, 0.56, 1.01)
    }
  }
  for (const [y, d, w, h, r, c] of [
    [44.02, 48.6, 18.52, 0.57, 5.41, shade],
    [44.56, 48.68, 18.78, 0.54, 5.68, light],
    [45.08, 48.48, 18.2, 0.51, 5.32, stone],
    [57.16, 48.6, 18.2, 0.52, 5.26, light],
    [57.84, 48.6, 18.43, 0.92, 5.53, stone],
    [58.42, 48.66, 18.77, 0.264, 5.84, shade],
    [58.71, 48.77, 18.5, 0.363, 5.71, light],
    [63.37, 46.14, 39.39, 0.636, 2.84, shade],
    [63.89, 46.14, 39.61, 0.42, 2.95, light],
    [65.1, 45.94, 38.44, 1.98, 1.64, stone],
    [66.18, 46.05, 38.54, 0.277, 1.91, light],
  ]) {
    box(c, 0, y, d, w, h, r)
  }
  if (near) for (let j = -16; j <= 16; j++) box(light, j * 0.53, 58.184, 51.4, 0.21, 0.34, 0.384)
  for (const j of [-1, 0, 1]) {
    box(light, j * 5.18, 59.73, 50.14, 5.18, 0.215, 0.449)
    for (let k = -4; k <= 4; k++) box(stone, j * 5.18 + 0.53 * k, 59.28, 50.14, 0.221, 0.832, 0.339)
  }
  for (const u of [-7.77, -2.59, 2.59, 7.77]) box(stone, u, 59.387, 50.14, 0.73, 1.01, 0.671)
  box(stone, 0, 67.67, 45.19, 16.24, 4.78, 1.87)
  const colors = [0x804135, 0x42565f, 0x3c5557, 0x4f655e, 0x446272, 0x744842]
  for (let i = 0; i < 6; i++) {
    const u = (Math.floor(i / 2) - 1) * 5.18 + (i % 2 ? 0.993 : -0.993)
    disk(light, u, 67.73, 46.19, 0.889)
    disk(colors[i], u, 67.73, 46.27, 0.692)
    if (near) disk(0xc3ae8c, u, 67.73, 46.35, 0.307)
  }
  box(light, 0, 70.053, 45.11, 19.44, 0.495, 2.75)
  for (const sign of [-1, 1]) {
    g.quad(
      pt(0, 70.17, 46.13),
      pt(sign * 9.52, 70.17, 46.13),
      pt(sign * 9.52, 70.29, 46.13),
      pt(0, 74.06, 46.13),
      stone
    )
    for (const [y, c] of [
      [71.83, shade],
      [72.22, light],
    ])
      box(c, sign * 4.73, y, 45.04, 10.32, 0.339, 2.942, -sign * 0.383)
  }
  disk(light, 0, 71.72, 46.28, 0.98)
  disk(0x483b36, 0, 71.72, 46.37, 0.636)
}
